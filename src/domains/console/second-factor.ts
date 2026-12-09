import { scryptSync, timingSafeEqual } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { AccessError, type Principal } from "../access/service";
import { seal, unseal } from "../notifications/crypto";
import { securityEvent } from "../security/events";
import {
  backupCodeCount,
  newBackupCode,
  newTotpSecret,
  normalizeBackupCode,
  totpUri,
  verifyTotp,
} from "../../lib/totp";
import {
  accessLevels,
  accessOf,
  allowedLevels,
  defaultAccess,
  editable,
  hubPages,
  limitedRoles,
  type HubAccess,
  type LimitedRole,
} from "./hub-access";
import {
  keySession,
  operatorIdentity,
  operatorScope,
  requireAccess,
} from "./service";

/**
 * Hub, step 4 (07/12/2026): the double authentication of the operators, and
 * the rights of each role page by page (docs/HUB-PLATEFORME.md §5).
 *
 * The hub opens only in a session where the code was given: a password alone,
 * phished or reused elsewhere, no longer opens the console that bills every
 * organisation. The code is asked once per session of the application, which
 * the console already keeps under twelve hours; signing out closes the hub.
 *
 * The first time, the operator sets the application up from the hub itself,
 * with the password session: the platform has no other way to reach them
 * that would be safer. An owner can remove another operator's second factor
 * (lost phone), never their own; the last owner who lost everything uses
 * `npm run hub:reset-factor` on the server.
 */
export const issuer = "Powerchair Manager";
export const maxFailures = 5;
export const lockMinutes = 15;

export const factorCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), restart: z.boolean().default(false) }),
  z.object({
    action: z.literal("confirm"),
    code: z.string().trim().min(6).max(20),
  }),
  z.object({
    action: z.literal("verify"),
    code: z.string().trim().min(6).max(20),
  }),
  z.object({ action: z.literal("backupCodes") }),
  z.object({ action: z.literal("reset"), userId: z.string().min(1).max(100) }),
  z.object({
    action: z.literal("rights"),
    role: z.enum(limitedRoles),
    page: z.enum(hubPages),
    level: z.enum(accessLevels),
  }),
]);
export type FactorCommand = z.infer<typeof factorCommand>;

const aad = (userId: string) => `operator_second_factor:${userId}`;
/** scrypt with the account as salt: the codes carry about 50 bits, too few for a plain hash if the base leaks. */
const backupHash = (userId: string, code: string) =>
  scryptSync(normalizeBackupCode(code), `pfm-backup:${userId}`, 32).toString(
    "base64",
  );
const sameHash = (a: string, b: string) => {
  const x = Buffer.from(a),
    y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
type Row = {
  secret_sealed: string;
  confirmed_at: Date | null;
  last_step: string | null;
  backup_hashes: string[];
  failures: number;
  locked_until: Date | null;
};
const rowOf = async (c: PoolClient, userId: string, lock = false) =>
  (
    await c.query(
      `SELECT secret_sealed,confirmed_at,last_step,backup_hashes,failures,locked_until FROM operator_second_factor WHERE user_id=$1${lock ? " FOR UPDATE" : ""}`,
      [userId],
    )
  ).rows[0] as Row | undefined;

async function unlock(
  c: PoolClient,
  p: Principal,
  method: "code" | "backup" | "setup",
) {
  await c.query(
    "INSERT INTO operator_hub_unlock(session_id,user_id,method) VALUES($1,$2,$3) ON CONFLICT (session_id) DO UPDATE SET unlocked_at=now(),method=EXCLUDED.method",
    [p.sessionId, p.userId, method],
  );
  await c.query(
    "INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'hub.unlock',$2)",
    [p.userId, JSON.stringify({ method })],
  );
}
async function newBackupCodes(c: PoolClient, userId: string) {
  const codes = Array.from({ length: backupCodeCount }, newBackupCode);
  await c.query(
    "UPDATE operator_second_factor SET backup_hashes=$2,updated_at=now() WHERE user_id=$1",
    [userId, codes.map((k) => backupHash(userId, k))],
  );
  return codes;
}

/** Where the operator stands before the hub opens: no operator, to set up, code to give, or open. */
export async function hubGate(db: Pool, p: Principal) {
  const c = await db.connect();
  try {
    let o;
    try {
      o = await operatorIdentity(c, p);
    } catch (e) {
      if (e instanceof AccessError && e.code === "FORBIDDEN")
        return { operator: false as const };
      throw e;
    }
    const f = await rowOf(c, o.userId);
    const open =
      keySession(p) ||
      !!(
        await c.query(
          "SELECT 1 FROM operator_hub_unlock WHERE session_id=$1 AND user_id=$2",
          [p.sessionId, o.userId],
        )
      ).rowCount;
    const state = open
      ? ("open" as const)
      : f?.confirmed_at
        ? ("code" as const)
        : ("setup" as const);
    const locked =
      f?.locked_until && new Date(f.locked_until) > new Date()
        ? new Date(f.locked_until).toISOString()
        : null;
    return {
      operator: true as const,
      state,
      role: o.role,
      access: o.access,
      lockedUntil: locked,
      backupLeft: open && f ? f.backup_hashes.length : null,
    };
  } finally {
    c.release();
  }
}

async function identityTx<T>(
  db: Pool,
  p: Principal,
  fn: (
    c: PoolClient,
    o: Awaited<ReturnType<typeof operatorIdentity>>,
  ) => Promise<T>,
) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const o = await operatorIdentity(c, p);
    const out = await fn(c, o);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}

export async function factorExecute(
  db: Pool,
  p: Principal,
  command: FactorCommand,
) {
  if (
    command.action === "start" ||
    command.action === "confirm" ||
    command.action === "verify"
  )
    return identityTx(db, p, async (c, o) => {
      const f = await rowOf(c, o.userId, true);
      if (command.action === "start") {
        if (f?.confirmed_at) throw new AccessError("FACTOR_ALREADY_SET", 409);
        // The same secret again on a reload or a double click: the one the phone scanned stays good.
        let secret =
          f && !command.restart
            ? unseal<string>(f.secret_sealed, aad(o.userId))
            : null;
        if (!secret) {
          secret = newTotpSecret();
          await c.query(
            "INSERT INTO operator_second_factor(user_id,secret_sealed) VALUES($1,$2) ON CONFLICT (user_id) DO UPDATE SET secret_sealed=EXCLUDED.secret_sealed,last_step=NULL,failures=0,locked_until=NULL,updated_at=now()",
            [o.userId, seal(secret, aad(o.userId))],
          );
        }
        return {
          ok: true as const,
          secret,
          uri: totpUri(secret, o.email, issuer),
        };
      }
      if (!f) throw new AccessError("FACTOR_NOT_SET", 409);
      if (f.locked_until && new Date(f.locked_until) > new Date())
        throw new AccessError("FACTOR_LOCKED", 429);
      const secret = unseal<string>(f.secret_sealed, aad(o.userId));
      if (command.action === "confirm") {
        if (f.confirmed_at) throw new AccessError("FACTOR_ALREADY_SET", 409);
        const step = verifyTotp(secret, command.code, new Date());
        if (step === null)
          return { ok: false as const, reason: "CODE_WRONG" as const };
        await c.query(
          "UPDATE operator_second_factor SET confirmed_at=now(),last_step=$2,failures=0,updated_at=now() WHERE user_id=$1",
          [o.userId, step],
        );
        const codes = await newBackupCodes(c, o.userId);
        await unlock(c, p, "setup");
        return { ok: true as const, backupCodes: codes };
      }
      if (!f.confirmed_at) throw new AccessError("FACTOR_NOT_SET", 409);
      const step = verifyTotp(secret, command.code, new Date());
      if (
        step !== null &&
        (f.last_step === null || step > Number(f.last_step))
      ) {
        await c.query(
          "UPDATE operator_second_factor SET last_step=$2,failures=0,locked_until=NULL,updated_at=now() WHERE user_id=$1",
          [o.userId, step],
        );
        await unlock(c, p, "code");
        return { ok: true as const };
      }
      const typed = backupHash(o.userId, command.code);
      const at =
        step === null
          ? f.backup_hashes.findIndex((h) => sameHash(h, typed))
          : -1;
      if (at >= 0) {
        const left = f.backup_hashes.filter((_, i) => i !== at);
        await c.query(
          "UPDATE operator_second_factor SET backup_hashes=$2,failures=0,locked_until=NULL,updated_at=now() WHERE user_id=$1",
          [o.userId, left],
        );
        await unlock(c, p, "backup");
        return { ok: true as const, backupLeft: left.length };
      }
      // A wrong code (or one already used) counts; the fifth closes the hub for a quarter of an hour.
      const failures = f.failures + 1;
      const lock = failures >= maxFailures;
      await c.query(
        `UPDATE operator_second_factor SET failures=$2,locked_until=${lock ? `now()+interval '${lockMinutes} minutes'` : "locked_until"},updated_at=now() WHERE user_id=$1`,
        [o.userId, lock ? 0 : failures],
      );
      if (lock)
        await securityEvent(c, "operator.factor_locked", { actorId: o.userId });
      return {
        ok: false as const,
        reason: lock
          ? ("FACTOR_LOCKED" as const)
          : step !== null
            ? ("CODE_USED" as const)
            : ("CODE_WRONG" as const),
      };
    });
  return operatorScope(db, p, async (c, o) => {
    if (command.action === "backupCodes") {
      if (!(await rowOf(c, o.userId))?.confirmed_at)
        throw new AccessError("FACTOR_NOT_SET", 409);
      const codes = await newBackupCodes(c, o.userId);
      await c.query(
        "INSERT INTO platform_action(operator_id,kind) VALUES($1,'hub.backup_codes')",
        [o.userId],
      );
      return { ok: true as const, backupCodes: codes };
    }
    if (o.role !== "owner") throw new AccessError("FORBIDDEN");
    if (command.action === "reset") {
      // Never one's own: that would turn a stolen password into a new second factor.
      if (command.userId === o.userId)
        throw new AccessError("FACTOR_RESET_SELF", 409);
      const gone = (
        await c.query("DELETE FROM operator_second_factor WHERE user_id=$1", [
          command.userId,
        ])
      ).rowCount;
      if (!gone) throw new AccessError("NOT_FOUND", 404);
      await c.query("DELETE FROM operator_hub_unlock WHERE user_id=$1", [
        command.userId,
      ]);
      await c.query(
        "INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'hub.factor_reset',$2)",
        [o.userId, JSON.stringify({ userId: command.userId })],
      );
      await securityEvent(c, "operator.factor_reset", {
        actorId: o.userId,
        details: { target: command.userId },
      });
      return { ok: true as const };
    }
    if (
      !editable(command.page) ||
      !allowedLevels(command.page).includes(command.level)
    )
      throw new AccessError("RIGHT_NOT_ALLOWED", 409);
    const before = defaultAccess[command.role][command.page];
    if (command.level === before)
      await c.query("DELETE FROM hub_role_access WHERE role=$1 AND page=$2", [
        command.role,
        command.page,
      ]);
    else
      await c.query(
        "INSERT INTO hub_role_access(role,page,level,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT (role,page) DO UPDATE SET level=EXCLUDED.level,updated_by=EXCLUDED.updated_by,updated_at=now()",
        [command.role, command.page, command.level, o.userId],
      );
    await c.query(
      "INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'hub.rights',$2)",
      [
        o.userId,
        JSON.stringify({
          role: command.role,
          page: command.page,
          level: command.level,
        }),
      ],
    );
    await securityEvent(c, "operator.rights_changed", {
      actorId: o.userId,
      details: { role: command.role, page: command.page, level: command.level },
    });
    return { ok: true as const };
  });
}
/** « Droits et sécurité »: one's own second factor, the operators' factors and the rights of each role. */
export async function securityView(db: Pool, p: Principal) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "security");
    const mine = await rowOf(c, o.userId);
    const overrides = (
      await c.query("SELECT role,page,level FROM hub_role_access")
    ).rows as { role: LimitedRole; page: string; level: string }[];
    const rights = Object.fromEntries(
      limitedRoles.map((r) => [r, accessOf(r, overrides)]),
    ) as Record<LimitedRole, HubAccess>;
    const operators =
      o.role === "owner"
        ? ((
            await c.query(
              `SELECT u.id,u.name,o.role,(f.confirmed_at IS NOT NULL) AS enrolled,COALESCE(array_length(f.backup_hashes,1),0) AS backup_left FROM platform_operator o JOIN "user" u ON u.id=o.user_id LEFT JOIN operator_second_factor f ON f.user_id=o.user_id WHERE o.revoked_at IS NULL ORDER BY u.name`,
            )
          ).rows as {
            id: string;
            name: string;
            role: string;
            enrolled: boolean;
            backup_left: number;
          }[])
        : [];
    return {
      me: o.userId,
      role: o.role,
      backupLeft: mine?.backup_hashes.length ?? 0,
      rights,
      operators,
      canEdit: o.role === "owner",
    };
  });
}
