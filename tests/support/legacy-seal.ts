import { createCipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Chiffrement, étape 6 : l'application n'écrit plus jamais l'ancien format
 * (clé dérivée de BETTER_AUTH_SECRET). Les tests qui vérifient que
 * `key:rekey` le convertit encore le fabriquent ici, comme avant l'étape 2.
 */
export function legacySeal(value: unknown, aad: string, secret = process.env.BETTER_AUTH_SECRET ?? "") {
  if (secret.length < 32) throw new Error("BETTER_AUTH_SECRET de test trop court");
  const key = createHash("sha256").update("pfm-mail-v1:" + secret).digest();
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad));
  const content = Buffer.concat([cipher.update(Buffer.from(JSON.stringify(value), "utf8")), cipher.final()]);
  return [iv, cipher.getAuthTag(), content].map((b) => b.toString("base64url")).join(".");
}
