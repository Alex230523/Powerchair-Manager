import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { escapeLike } from "../../lib/sql";
import { AccessError, type Principal } from "../access/service";
import { emailHash, MAX_FAILURES, WINDOW_MINUTES } from "../access/lockout";
import { publish } from "../notifications/queue";
import { securityEvent } from "../security/events";
import { envOperators, may, operatorScope, type Operator } from "./service";

/**
 * Hub, step 5 (09/12/2026): « Support › Comptes » (docs/HUB-PLATEFORME.md §3).
 *
 * Find a person by e-mail address, see the state of the account (active,
 * locked, last sign-in, organisations), and act: send a link to choose a new
 * password, lift a sign-in lock, deactivate or reactivate with a reason. The
 * hub never sees nor chooses a password: the link goes to the person's own
 * mailbox. A platform manager's account is never handled here (it lives in
 * « Gestionnaires »), and every action is journaled.
 */
export const accountCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reset"), userId: z.string().min(1).max(100) }),
  z.object({ action: z.literal("unlock"), userId: z.string().min(1).max(100) }),
  z.object({ action: z.literal("deactivate"), userId: z.string().min(1).max(100), reason: z.string().trim().min(5).max(500) }),
  z.object({ action: z.literal("reactivate"), userId: z.string().min(1).max(100), reason: z.string().trim().min(5).max(500) }),
]);
export type AccountCommand = z.infer<typeof accountCommand>;

/** a…@club.be: enough to recognise an address without reading it whole. */
export const maskEmail = (email: string) => {
  const [local, domain] = email.split("@");
  return domain ? `${local.slice(0, 1)}…@${domain}` : "…";
};

type Row = { id: string; name: string; email: string; active: boolean };
async function operatorAccount(c: PoolClient, u: Row) {
  return (
    !!(await c.query("SELECT 1 FROM platform_operator WHERE user_id=$1 AND revoked_at IS NULL", [u.id])).rowCount || envOperators().includes(u.email.toLowerCase())
  );
}
async function lockOf(c: PoolClient, email: string) {
  const r = (
    await c.query("SELECT count(*)::int AS n,min(at) AS first FROM auth_failure WHERE email_hash=$1 AND at>now()-make_interval(mins => $2)", [emailHash(email), WINDOW_MINUTES])
  ).rows[0] as { n: number; first: Date | null };
  return { locked: r.n >= MAX_FAILURES, failures: r.n, until: r.n >= MAX_FAILURES && r.first ? new Date(new Date(r.first).getTime() + WINDOW_MINUTES * 60000).toISOString() : null };
}

/** At least three characters; an address or a name. */
export async function accountsSearch(db: Pool, p: Principal, q: string) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const term = q.trim().toLowerCase();
      if (term.length < 3) return { rows: [], canWrite: may(o, "accounts", "write") };
      const full = may(o, "accounts", "write");
      const rows = (
        await c.query(
          `SELECT u.id,u.name,u.email,u.active,(SELECT max("createdAt") FROM session s WHERE s."userId"=u.id) AS last_session
             FROM "user" u WHERE lower(u.email) LIKE $1 ESCAPE '\\' OR lower(u.name) LIKE $1 ESCAPE '\\'
            ORDER BY lower(u.email)=$2 DESC,u.name LIMIT 20`,
          ["%" + escapeLike(term) + "%", term],
        )
      ).rows as (Row & { last_session: Date | null })[];
      return { rows: rows.map((r) => ({ id: r.id, name: r.name, email: full ? r.email : maskEmail(r.email), active: r.active, lastSession: r.last_session })), canWrite: full };
    },
    "accounts",
  );
}

export async function accountCard(db: Pool, p: Principal, id: string) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const u = (await c.query('SELECT id,name,email,active,"createdAt" AS created_at,"emailVerified" AS verified FROM "user" WHERE id=$1', [id])).rows[0] as (Row & { created_at: Date; verified: boolean }) | undefined;
      if (!u) throw new AccessError("NOT_FOUND", 404);
      const full = may(o, "accounts", "write");
      const last = (await c.query('SELECT max("createdAt") AS at FROM session WHERE "userId"=$1', [u.id])).rows[0].at as Date | null;
      const sessions = (await c.query('SELECT count(*)::int AS n FROM session WHERE "userId"=$1 AND "expiresAt">now()', [u.id])).rows[0].n as number;
      const organizations = (
        await c.query(
          `SELECT o.id,o.name,o.kind,array_agg(DISTINCT r.role ORDER BY r.role) AS roles,bool_or(m.active) AS active
             FROM organization_membership m JOIN organization o ON o.id=m.organization_id
             LEFT JOIN role_assignment r ON r.organization_id=m.organization_id AND r.user_id=m.user_id AND r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())
            WHERE m.user_id=$1 GROUP BY o.id,o.name,o.kind ORDER BY o.name`,
          [u.id],
        )
      ).rows as { id: string; name: string; kind: string; roles: (string | null)[]; active: boolean }[];
      const history = (
        await c.query(
          `SELECT a.kind,a.reason,a.created_at,ou.name AS operator FROM platform_action a JOIN "user" ou ON ou.id=a.operator_id
            WHERE a.kind LIKE 'account.%' AND a.payload->>'userId'=$1 ORDER BY a.created_at DESC LIMIT 20`,
          [u.id],
        )
      ).rows as { kind: string; reason: string; created_at: Date; operator: string }[];
      return {
        account: { id: u.id, name: u.name, email: full ? u.email : maskEmail(u.email), active: u.active, verified: u.verified, createdAt: u.created_at, lastSession: last, openSessions: sessions },
        lock: await lockOf(c, u.email),
        operator: await operatorAccount(c, u),
        organizations: organizations.map((x) => ({ ...x, roles: x.roles.filter((r): r is string => !!r) })),
        history,
        canWrite: full,
      };
    },
    "accounts",
  );
}

const statusText = {
  deactivate: {
    fr: (r: string) => `Votre compte Powerchair Manager a été désactivé par l'équipe de la plateforme. Raison : ${r}. Si c'est une erreur, répondez à ce message.`,
    nl: (r: string) => `Uw Powerchair Manager-account werd gedeactiveerd door het platformteam. Reden: ${r}. Is dit een vergissing, antwoord dan op dit bericht.`,
    en: (r: string) => `Your Powerchair Manager account was deactivated by the platform team. Reason: ${r}. If this is a mistake, reply to this message.`,
  },
  reactivate: {
    fr: (r: string) => `Votre compte Powerchair Manager est de nouveau actif. Raison : ${r}. Vous pouvez vous reconnecter.`,
    nl: (r: string) => `Uw Powerchair Manager-account is opnieuw actief. Reden: ${r}. U kunt zich opnieuw aanmelden.`,
    en: (r: string) => `Your Powerchair Manager account is active again. Reason: ${r}. You can sign in again.`,
  },
};

/** The reset link itself is sent by the route, through the auth library: the answer gives the address. */
export async function accountExecute(db: Pool, p: Principal, command: AccountCommand) {
  return operatorScope(
    db,
    p,
    async (c, o: Operator) => {
      const u = (await c.query('SELECT id,name,email,active FROM "user" WHERE id=$1 FOR UPDATE', [command.userId])).rows[0] as Row | undefined;
      if (!u) throw new AccessError("NOT_FOUND", 404);
      if (u.id === o.userId) throw new AccessError("ACCOUNT_SELF", 409);
      if (await operatorAccount(c, u)) throw new AccessError("ACCOUNT_OPERATOR", 409);
      const journal = async (kind: string, reason = "") =>
        (await c.query("INSERT INTO platform_action(operator_id,kind,reason,payload) VALUES($1,$2,$3,$4) RETURNING id", [o.userId, kind, reason, JSON.stringify({ userId: u.id })])).rows[0].id as string;
      if (command.action === "reset") {
        if (!u.active) throw new AccessError("ACCOUNT_INACTIVE", 409);
        await journal("account.reset");
        await securityEvent(c, "account.reset_sent", { actorId: o.userId, details: { userId: u.id } });
        return { ok: true as const, resetEmail: u.email };
      }
      if (command.action === "unlock") {
        const lock = await lockOf(c, u.email);
        if (!lock.failures) throw new AccessError("NOT_LOCKED", 409);
        await c.query("DELETE FROM auth_failure WHERE email_hash=$1", [emailHash(u.email)]);
        await journal("account.unlock");
        await securityEvent(c, "account.unlocked", { actorId: o.userId, details: { userId: u.id, failures: lock.failures } });
        return { ok: true as const };
      }
      const off = command.action === "deactivate";
      if (off && !u.active) throw new AccessError("ALREADY_INACTIVE", 409);
      if (!off && u.active) throw new AccessError("ALREADY_ACTIVE", 409);
      await c.query('UPDATE "user" SET active=$2,"updatedAt"=now() WHERE id=$1', [u.id, !off]);
      // Deactivated: every open session ends now, not at its expiry.
      if (off) await c.query('DELETE FROM session WHERE "userId"=$1', [u.id]);
      const actionId = await journal(off ? "account.deactivate" : "account.reactivate", command.reason);
      await securityEvent(c, off ? "account.deactivated" : "account.reactivated", { actorId: o.userId, details: { userId: u.id } });
      const locale = ((await c.query("SELECT locale FROM person WHERE user_id=$1", [u.id])).rows[0]?.locale ?? "fr") as "fr" | "nl" | "en";
      const lang = locale === "nl" || locale === "en" ? locale : "fr";
      await publish(c, {
        organizationId: null,
        userId: u.id,
        email: u.email,
        kind: "account_status",
        category: "security",
        eventKey: `account:${actionId}`,
        resourceType: "account",
        resourceId: actionId,
        locale: lang,
        inApp: false,
        variables: { name: u.name, organization: "", url: `${process.env.BETTER_AUTH_URL ?? ""}/${lang}/access`, message: statusText[command.action][lang](command.reason) },
      });
      return { ok: true as const };
    },
    "accounts",
    "write",
  );
}
