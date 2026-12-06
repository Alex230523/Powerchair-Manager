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
 * Étape 1 de docs/CHIFFREMENT-SANTE.md (06/12/2026) : la clé ne vient plus du
 * secret des sessions. `BETTER_AUTH_SECRET` doit pouvoir changer après une fuite
 * sans rendre illisibles toute la santé et tous les documents ; la donnée a donc
 * sa propre clé, `PFM_DATA_KEY` (32 octets en base64), et chaque valeur dit avec
 * quelle clé elle a été écrite (son empreinte), ce qui rend la rotation possible.
 *
 * Deux formats se lisent :
 * - `pfm2.<empreinte>.<iv>.<signature>.<données>` : le format actuel ;
 * - `<iv>.<signature>.<données>` : l'ancien, avec la clé dérivée de
 *   `BETTER_AUTH_SECRET`. Il reste lisible jusqu'à ce que l'étape 2 ait
 *   rechiffré l'existant ; ensuite cette dérivation disparaît.
 *
 * Tant que `PFM_DATA_KEY` n'est pas posée, l'écriture garde l'ancien format :
 * un aperçu ou un poste qui n'a pas encore la variable continue de marcher.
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

function legacyKey() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("MAIL_KEY_MISSING");
  return createHash("sha256")
    .update("pfm-mail-v1:" + secret)
    .digest();
}

function encrypt(key: Buffer, value: unknown, aad: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const content = Buffer.concat([
    cipher.update(JSON.stringify(value), "utf8"),
    cipher.final(),
  ]);
  return [iv, cipher.getAuthTag(), content]
    .map((b) => b.toString("base64url"))
    .join(".");
}

function decrypt<T>(key: Buffer, parts: string[], aad: string): T {
  const [iv, tag, content] = parts.map((v) => Buffer.from(v, "base64url"));
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(tag);
  return JSON.parse(
    Buffer.concat([decipher.update(content), decipher.final()]).toString(
      "utf8",
    ),
  ) as T;
}

/** Chiffre une valeur, liée à `aad` (souvent le type et l'identifiant de sa ligne). */
export function seal(value: unknown, aad: string) {
  const { current } = dataKeys();
  if (!current) return encrypt(legacyKey(), value, aad);
  return (
    FORMAT + "." + current.fingerprint + "." + encrypt(current.key, value, aad)
  );
}

/** Déchiffre une valeur écrite par `seal`, dans l'un ou l'autre format. */
export function unseal<T>(value: string, aad: string): T {
  const parts = value.split(".");
  if (parts.length === 3) return decrypt<T>(legacyKey(), parts, aad);
  if (parts.length !== 5 || parts[0] !== FORMAT)
    throw new Error("SEALED_FORMAT_UNKNOWN");
  const { current, previous } = dataKeys();
  const key = [current, previous].find((k) => k?.fingerprint === parts[1]);
  // Une valeur écrite avec une clé qu'on n'a pas : on le dit, plutôt qu'un échec de signature anonyme.
  if (!key) throw new Error("DATA_KEY_UNKNOWN");
  return decrypt<T>(key.key, parts.slice(2), aad);
}

/** Empreinte d'une valeur chiffrée au format actuel, `legacy` pour l'ancien. */
export function sealedFingerprint(value: string) {
  const parts = value.split(".");
  if (parts.length === 3) return "legacy";
  return parts.length === 5 && parts[0] === FORMAT ? parts[1] : null;
}
