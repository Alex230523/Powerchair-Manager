import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Hub, step 4 (07/12/2026): the time-based one-time codes of RFC 6238, on
 * node:crypto and without a dependency. The algorithm is a HMAC-SHA1 over a
 * thirty-second counter, cut to six digits: short enough to be read whole,
 * and it is what guards the hub. Pure: the time is always a parameter, so the
 * tolerance window and the refusal of a reused code are tested without
 * waiting.
 */
export const totpStepSeconds = 30;
export const totpDigits = 6;
/** One step before and after: a phone clock a little off, and the time to copy six digits. */
export const totpWindow = 1;

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Base32 (RFC 4648) without padding: what the authenticator applications read. */
export function base32Encode(bytes: Buffer) {
  let bits = 0,
    value = 0,
    out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += alphabet[(value << (5 - bits)) & 31];
  return out;
}
/** Tolerant of a secret copied by hand (spaces, lower case, padding); throws on a letter outside the alphabet. */
export function base32Decode(secret: string) {
  const clean = secret.replace(/[\s=]/g, "").toUpperCase();
  if (!clean) throw new Error("TOTP_SECRET_EMPTY");
  let bits = 0,
    value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const i = alphabet.indexOf(ch);
    if (i === -1) throw new Error("TOTP_SECRET_INVALID");
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}
/** Twenty bytes: the size RFC 4226 recommends for HMAC-SHA1. */
export const newTotpSecret = () => base32Encode(randomBytes(20));
export const totpStep = (now: Date) =>
  Math.floor(now.getTime() / 1000 / totpStepSeconds);

export function totpCodeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  // Eight bytes big-endian, as the RFC says: a 32-bit write would give wrong codes no local test shows.
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offset = mac[mac.length - 1] & 0x0f;
  const binary =
    ((mac[offset] & 0x7f) << 24) |
    (mac[offset + 1] << 16) |
    (mac[offset + 2] << 8) |
    mac[offset + 3];
  return String(binary % 10 ** totpDigits).padStart(totpDigits, "0");
}
/** The current code: for the tests only, the platform never makes a person's code. */
export const totpCode = (secret: string, now: Date) =>
  totpCodeAt(secret, totpStep(now));

const same = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
/**
 * The step that answered, or null. The step is returned so the caller keeps it
 * and refuses any step lower or equal next time (RFC 6238 §5.2): without that,
 * a code read over a shoulder stays good for a minute and a half.
 */
export function verifyTotp(
  secret: string,
  code: string,
  now: Date,
  window = totpWindow,
) {
  const typed = code.replace(/\s/g, "");
  if (!/^\d{6}$/.test(typed)) return null;
  const current = totpStep(now);
  for (let d = -window; d <= window; d++)
    if (current + d >= 0 && same(totpCodeAt(secret, current + d), typed))
      return current + d;
  return null;
}
/** The address the application reads from the QR code; the issuer twice, as not every application reads the same one. */
export function totpUri(secret: string, account: string, issuer: string) {
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(totpDigits),
    period: String(totpStepSeconds),
  });
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?${params.toString()}`;
}

export const backupCodeCount = 8;
/** Without I, L, O, 0 and 1: a backup code is copied from paper, months later. 31 signs on ten places: about 50 bits. */
const backupAlphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newBackupCode() {
  const raw = Array.from(
    randomBytes(10),
    (b) => backupAlphabet[b % backupAlphabet.length],
  ).join("");
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}
export const normalizeBackupCode = (code: string) =>
  code.replace(/[\s-]/g, "").toUpperCase();
