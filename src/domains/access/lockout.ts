import type { Pool } from "pg";
import { createHash } from "node:crypto";
import { securityEvent } from "../security/events";

/**
 * Security (06/11/2026), broken authentication: the auth library limits the
 * sign-ins per network address; this limits them per account. After ten
 * failed passwords for one address within fifteen minutes, from wherever, the
 * address is refused until the oldest of them is fifteen minutes old. A good
 * password clears the count. The answer never says whether the account exists.
 */
export const MAX_FAILURES = 10;
export const WINDOW_MINUTES = 15;
export const emailHash = (email: string) => createHash("sha256").update("pfm-auth-v1:" + email.trim().toLowerCase()).digest("hex");

export async function signInBlocked(db: Pool, email: unknown) {
  if (typeof email !== "string" || !email.trim()) return false;
  const n = (await db.query(`SELECT count(*)::int AS n FROM auth_failure WHERE email_hash=$1 AND at>now()-make_interval(mins => $2)`, [emailHash(email), WINDOW_MINUTES])).rows[0].n as number;
  return n >= MAX_FAILURES;
}
export async function recordSignIn(db: Pool, email: unknown, ok: boolean) {
  if (typeof email !== "string" || !email.trim()) return;
  if (ok) {
    await db.query("DELETE FROM auth_failure WHERE email_hash=$1", [emailHash(email)]);
    return;
  }
  const n = (
    await db.query(
      `WITH added AS (INSERT INTO auth_failure(email_hash) VALUES($1) RETURNING 1)
       SELECT 1+(SELECT count(*)::int FROM auth_failure WHERE email_hash=$1 AND at>now()-make_interval(mins => $2)) AS n FROM added`,
      [emailHash(email), WINDOW_MINUTES],
    )
  ).rows[0].n as number;
  // Security (07/11/2026): the failure that locks the address is journaled (its hash, never the address).
  if (n === MAX_FAILURES) await securityEvent(db, "auth.lockout", { source: emailHash(email).slice(0, 32), details: { failures: n, minutes: WINDOW_MINUTES } });
  if (Math.random() < 0.02) await db.query("DELETE FROM auth_failure WHERE at<now()-interval '1 day'");
}
