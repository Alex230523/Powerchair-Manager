import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
} from "node:crypto";

/**
 * Chiffrement des données sensibles (santé, documents, mails en file, secrets).
 *
 * docs/CHIFFREMENT-SANTE.md. La clé ne vient plus du secret des sessions :
 * `BETTER_AUTH_SECRET` doit pouvoir changer après une fuite sans rendre
 * illisibles toute la santé et tous les documents. La donnée a sa propre clé,
 * `PFM_DATA_KEY` (32 octets en base64), et chaque valeur dit avec quelle clé
 * elle a été écrite (son empreinte), ce qui rend la rotation possible.
 *
 * Un seul format s'écrit et se lit : `pfm2.<empreinte>.<iv>.<signature>.<données>`.
 *
 * Étape 6 : l'ancien format (`<iv>.<signature>.<données>`, clé dérivée de
 * `BETTER_AUTH_SECRET`) ne se lit plus dans l'application. Seul
 * `npm run key:rekey` (lancé à chaque build) sait encore le convertir, pour une
 * base ou une sauvegarde d'avant l'étape 2 ; `key:check` le compte `legacy`.
 * Sans `PFM_DATA_KEY`, rien ne s'écrit ; les tests unitaires, qui n'ont ni base
 * ni clé, chiffrent avec une clé jetable propre au processus.
 */

const FORMAT = "pfm2";
const FINGERPRINT_LABEL = "pfm-data-key-fingerprint-v1";

export type DataKey = { key: Buffer; fingerprint: string };

/** Empreinte d'une clé : 12 caractères hexadécimaux, sans risque à afficher ou noter. */
export function dataKeyFingerprint(key: Buffer) {
  return createHmac("sha256", key)
    .update(FINGERPRINT_LABEL)
    .digest("hex")
    .slice(0, 12);
}

/** Une clé écrite en base64 dans l'environnement ; lève si elle n'a pas 32 octets. */
export function parseDataKey(raw: string, name = "PFM_DATA_KEY"): DataKey {
  // Buffer.from ignore les caractères hors base64 sans lever : seule la longueur trahit une clé mal copiée.
  const key = Buffer.from(raw.trim(), "base64");
  if (key.length !== 32) throw new Error(`${name}_INVALID`);
  return { key, fingerprint: dataKeyFingerprint(key) };
}

/** La clé d'écriture et, pendant une rotation, l'ancienne (lecture seule). */
export function dataKeys(
  env: Record<string, string | undefined> = process.env,
) {
  const current = env.PFM_DATA_KEY?.trim()
    ? parseDataKey(env.PFM_DATA_KEY)
    : null;
  const previous = env.PFM_DATA_KEY_PREVIOUS?.trim()
    ? parseDataKey(env.PFM_DATA_KEY_PREVIOUS, "PFM_DATA_KEY_PREVIOUS")
    : null;
  return { current, previous };
}

/** La clé d'écriture ; lève `DATA_KEY_MISSING` si elle n'est pas posée. */
export function requireDataKey(
  env: Record<string, string | undefined> = process.env,
) {
  const { current } = dataKeys(env);
  if (!current) throw new Error("DATA_KEY_MISSING");
  return current;
}

/** Ancien format : seulement pour `key:rekey` (étape 6), jamais pour une lecture de l'application. */
function legacyKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("MAIL_KEY_MISSING");
  return createHash("sha256")
    .update("pfm-mail-v1:" + secret)
    .digest();
}

let ephemeral: DataKey | null = null;
/** La clé jetable des tests unitaires : tirée une fois par processus, jamais écrite nulle part. */
function testKey() {
  if (!ephemeral) {
    const key = randomBytes(32);
    ephemeral = { key, fingerprint: dataKeyFingerprint(key) };
  }
  return ephemeral;
}

function encryptBytes(key: Buffer, plain: Buffer, aad: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const content = Buffer.concat([cipher.update(plain), cipher.final()]);
  return [iv, cipher.getAuthTag(), content]
    .map((b) => b.toString("base64url"))
    .join(".");
}

function decryptBytes(key: Buffer, parts: string[], aad: string) {
  const [iv, tag, content] = parts.map((v) => Buffer.from(v, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(content), decipher.final()]);
}

/**
 * Le contenu en clair d'une valeur. L'ancien format est refusé
 * (`SEALED_LEGACY_RETIRED`), sauf pour le rechiffrement (`legacy`).
 */
function open(value: string, aad: string, legacy = false) {
  const parts = value.split(".");
  if (parts.length === 3) {
    if (!legacy) throw new Error("SEALED_LEGACY_RETIRED");
    return decryptBytes(legacyKey(), parts, aad);
  }
  if (parts.length !== 5 || parts[0] !== FORMAT)
    throw new Error("SEALED_FORMAT_UNKNOWN");
  const { current, previous } = dataKeys();
  const test = process.env.NODE_ENV === "test" && ephemeral ? ephemeral : null;
  const key = [current, previous, test].find((k) => k?.fingerprint === parts[1]);
  // Une valeur écrite avec une clé qu'on n'a pas : on le dit, plutôt qu'un échec de signature anonyme.
  if (!key) throw new Error("DATA_KEY_UNKNOWN");
  return decryptBytes(key.key, parts.slice(2), aad);
}

function close(key: DataKey, plain: Buffer, aad: string) {
  return (
    FORMAT + "." + key.fingerprint + "." + encryptBytes(key.key, plain, aad)
  );
}

/** Chiffre une valeur, liée à `aad` (souvent le type et l'identifiant de sa ligne). */
export function seal(value: unknown, aad: string) {
  const plain = Buffer.from(JSON.stringify(value), "utf8");
  const { current } = dataKeys();
  if (current) return close(current, plain, aad);
  // Les tests unitaires n'ont ni base ni clé ; partout ailleurs la clé est obligatoire.
  if (process.env.NODE_ENV === "test") return close(testKey(), plain, aad);
  throw new Error("DATA_KEY_MISSING");
}

/** Déchiffre une valeur écrite par `seal`. */
export function unseal<T>(value: string, aad: string): T {
  return JSON.parse(open(value, aad).toString("utf8")) as T;
}

/**
 * La même valeur, rechiffrée avec la clé d'écriture ; `null` si elle l'est
 * déjà. Le contenu passe octet pour octet, sans être relu comme JSON.
 */
export function reseal(
  value: string,
  aad: string,
  key: DataKey = requireDataKey(),
) {
  if (sealedFingerprint(value) === key.fingerprint) return null;
  // Le seul chemin qui lit encore l'ancien format : c'est lui qui l'efface.
  return close(key, open(value, aad, true), aad);
}

/** Empreinte d'une valeur chiffrée au format actuel, `legacy` pour l'ancien. */
export function sealedFingerprint(value: string) {
  const parts = value.split(".");
  if (parts.length === 3) return "legacy";
  return parts.length === 5 && parts[0] === FORMAT ? parts[1] : null;
}

/**
 * Empreinte d'une valeur pour la retrouver sans la stocker en clair (doublons
 * de donateurs par numéro national). Liée à la clé des données, comme le
 * chiffrement, et plus au secret des sessions ; `npm run key:rekey` recalcule
 * celles d'avant.
 */
export function keyedHash(
  label: string,
  input: string,
  key: DataKey = requireDataKey(),
) {
  return createHmac("sha256", key.key)
    .update("pfm-hash-v1:" + label + ":" + input)
    .digest("hex");
}

/**
 * Étape 3 : un texte libre de santé chiffré dans sa propre colonne. Le vide
 * reste vide (un écran teste encore « y a-t-il une note ? » sans déchiffrer),
 * et tout le reste s'écrit au format `pfm2`, jamais à l'ancien : c'est ce qui
 * permet à `openText` de reconnaître une valeur chiffrée d'un texte d'avant.
 */
export function sealText(value: string, aad: string, key: DataKey = requireDataKey()) {
  if (!value) return "";
  return close(key, Buffer.from(JSON.stringify(value), "utf8"), aad);
}

/** Lit un texte écrit par `sealText`, ou un texte resté en clair d'avant l'étape 3 (que `key:rekey` chiffrera). */
export function openText(value: string | null | undefined, aad: string) {
  if (!value) return "";
  if (!value.startsWith(FORMAT + ".")) return value;
  return unseal<string>(value, aad);
}
