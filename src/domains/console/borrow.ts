import type { PoolClient } from "pg";
import { AccessError, audit, type Principal } from "../access/service";
import { notice } from "../notifications/notice";
import { securityEvent } from "../security/events";
import { keySession, may, presidencyOf, type Operator } from "./service";

/**
 * Hub, step 5 (09/12/2026): the support access, hardened (docs/HUB-PLATEFORME.md §4).
 *
 * An operator opens an organisation as its president for 5 to 120 minutes, to
 * look and to fix. Since this step:
 * 1. it is read only, unless the operator ticks « modifier » and gives a second
 *    reason: two lines in both journals, and the server refuses every change
 *    of a read-only access (src/lib/http.ts);
 * 2. the code of the double authentication must be younger than 15 minutes;
 * 3. the application shows a red banner with the end time and « Terminer »;
 * 4. it is always the organisation's presidency, never a person's account;
 * 5. health data and medical documents stay masked (supportRights);
 * 6. owners and support only, one open access at a time per operator;
 * 7. the presidency is told at the start and at the end, with what was done.
 */
export const RECENT_FACTOR_MINUTES = 15;

export type BorrowInput = { organizationId: string; reason: string; minutes: number; write: boolean; writeReason: string };
type Open = { id: string; operator_id: string; organization_id: string; mandate_id: string; started_at: Date };

/** Kinds of action done during an access, with their count; the access's own lines and the entry into the organisation left out. */
async function summaryOf(c: PoolClient, b: Open) {
  const rows = (
    await c.query(
      "SELECT action,count(*)::int AS n FROM audit_log WHERE organization_id=$1 AND actor_id=$2 AND created_at>=$3 AND action NOT LIKE 'platform.%' AND action<>'context.changed' GROUP BY action ORDER BY count(*) DESC,action",
      [b.organization_id, b.operator_id, b.started_at],
    )
  ).rows as { action: string; n: number }[];
  return { total: rows.reduce((t, r) => t + r.n, 0), actions: rows };
}

/** Closes an access: mandate revoked, membership inactive, context dropped, presidency told with the summary. */
export async function closeBorrow(c: PoolClient, b: Open, how: "ended" | "expired" | "revoked", actorId: string) {
  const summary = await summaryOf(c, b);
  await c.query(`UPDATE platform_borrow SET ended_at=${how === "expired" ? "LEAST(expires_at,now())" : "now()"},summary=$2 WHERE id=$1`, [b.id, JSON.stringify(summary)]);
  await c.query("UPDATE role_assignment SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL", [b.mandate_id]);
  await c.query(
    "UPDATE organization_membership SET active=false WHERE organization_id=$1 AND user_id=$2 AND NOT EXISTS(SELECT 1 FROM role_assignment r WHERE r.organization_id=$1 AND r.user_id=$2 AND r.revoked_at IS NULL AND (r.valid_until IS NULL OR r.valid_until>now()))",
    [b.organization_id, b.operator_id],
  );
  await c.query("DELETE FROM active_context WHERE user_id=$1 AND organization_id=$2", [b.operator_id, b.organization_id]);
  await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,payload) VALUES($1,$2,'borrow.end',$3)", [actorId, b.organization_id, JSON.stringify({ id: b.id, how, actions: summary.total })]);
  await audit(c, b.organization_id, actorId, "platform.borrow.end", b.organization_id, { how, actions: summary.total });
  const who = ((await c.query('SELECT name FROM "user" WHERE id=$1', [b.operator_id])).rows[0]?.name as string) ?? "";
  const list = summary.actions.map((a) => `${a.action} (${a.n})`).join(", ");
  await notice(
    c,
    b.organization_id,
    await presidencyOf(c, b.organization_id),
    {
      fr: {
        title: "Accès de support terminé",
        message: summary.total ? `L'accès de support de ${who} est terminé. ${summary.total} action(s) faite(s) : ${list}. Le détail est dans votre journal.` : `L'accès de support de ${who} est terminé. Aucune modification n'a été faite.`,
      },
      nl: {
        title: "Supporttoegang beëindigd",
        message: summary.total ? `De supporttoegang van ${who} is beëindigd. ${summary.total} actie(s) uitgevoerd: ${list}. Het detail staat in uw logboek.` : `De supporttoegang van ${who} is beëindigd. Er werd niets gewijzigd.`,
      },
      en: {
        title: "Support access ended",
        message: summary.total ? `The support access of ${who} has ended. ${summary.total} action(s) done: ${list}. The detail is in your journal.` : `The support access of ${who} has ended. Nothing was changed.`,
      },
    },
    "/audit",
    `borrow-end:${b.id}`,
    "administrative",
  );
  return summary;
}

export async function openBorrow(c: PoolClient, p: Principal, o: Operator, command: BorrowInput) {
  if (!may(o, "organizations", "write") || (o.role !== "owner" && o.role !== "support")) throw new AccessError("FORBIDDEN");
  // A key of the MCP server or the assistant never opens an organisation: a person types the code.
  if (keySession(p)) throw new AccessError("FORBIDDEN");
  if (command.write && command.writeReason.trim().length < 5) throw new AccessError("WRITE_REASON_REQUIRED", 400);
  const recent = (
    await c.query("SELECT 1 FROM operator_hub_unlock WHERE session_id=$1 AND user_id=$2 AND unlocked_at>now()-make_interval(mins => $3)", [p.sessionId, o.userId, RECENT_FACTOR_MINUTES])
  ).rowCount;
  if (!recent) throw new AccessError("SECOND_FACTOR_RECENT", 403);
  const org = (await c.query("SELECT id,name,kind FROM organization WHERE id=$1", [command.organizationId])).rows[0] as { id: string; name: string; kind: "club" | "federation" } | undefined;
  if (!org) throw new AccessError("NOT_FOUND", 404);
  // One open access at a time per operator: two tabs opening at once wait for each other here.
  await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["platform_borrow:" + o.userId]);
  const mine = (await c.query("SELECT id,operator_id,organization_id,mandate_id,started_at,expires_at<=now() AS past FROM platform_borrow WHERE operator_id=$1 AND ended_at IS NULL FOR UPDATE", [o.userId])).rows as (Open & { past: boolean })[];
  for (const b of mine.filter((b) => b.past)) await closeBorrow(c, b, "expired", b.operator_id);
  if (mine.some((b) => !b.past)) throw new AccessError("BORROW_OPEN", 409);
  await c.query("INSERT INTO organization_membership(organization_id,user_id,active) VALUES($1,$2,true) ON CONFLICT (organization_id,user_id) DO UPDATE SET active=true", [org.id, o.userId]);
  const role = org.kind === "club" ? "club_president" : "federation_president";
  const mandate = (
    await c.query("INSERT INTO role_assignment(organization_id,user_id,role,valid_until,created_by) VALUES($1,$2,$3,now()+make_interval(mins => $4),$2) RETURNING id", [org.id, o.userId, role, command.minutes])
  ).rows[0].id as string;
  const writeReason = command.write ? command.writeReason.trim() : "";
  const id = (
    await c.query(
      "INSERT INTO platform_borrow(operator_id,organization_id,mandate_id,reason,expires_at,write,write_reason) VALUES($1,$2,$3,$4,now()+make_interval(mins => $5),$6,$7) RETURNING id,expires_at",
      [o.userId, org.id, mandate, command.reason, command.minutes, command.write, writeReason],
    )
  ).rows[0] as { id: string; expires_at: string };
  // Reading and writing are two lines, in the operators' journal and in the organisation's.
  await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,'borrow',$3,$4)", [o.userId, org.id, command.reason, JSON.stringify({ id: id.id, minutes: command.minutes })]);
  await audit(c, org.id, o.userId, "platform.borrow", org.id, { reason: command.reason, minutes: command.minutes, write: command.write });
  await securityEvent(c, "support.borrow", { actorId: o.userId, organizationId: org.id, details: { minutes: command.minutes, write: command.write } });
  if (command.write) {
    await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,'borrow.write',$3,$4)", [o.userId, org.id, writeReason, JSON.stringify({ id: id.id })]);
    await audit(c, org.id, o.userId, "platform.borrow.write", org.id, { reason: writeReason });
    await securityEvent(c, "support.borrow_write", { actorId: o.userId, organizationId: org.id, details: { minutes: command.minutes } });
  }
  const until = new Intl.DateTimeFormat("fr-BE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).format(new Date(id.expires_at));
  const notified = await notice(
    c,
    org.id,
    await presidencyOf(c, org.id),
    {
      fr: {
        title: "Accès de support ouvert sur votre organisation",
        message: `${o.name}, de la plateforme, ouvre ${org.name} comme président jusqu'à ${until}, ${command.write ? `avec le droit de modifier (raison : ${writeReason})` : "en lecture seule"}. Raison : ${command.reason}. Les données de santé restent masquées. Tout ce qui est fait est dans votre journal, et vous recevrez un résumé à la fin.`,
      },
      nl: {
        title: "Supporttoegang geopend op uw organisatie",
        message: `${o.name}, van het platform, opent ${org.name} als voorzitter tot ${until}, ${command.write ? `met het recht om te wijzigen (reden: ${writeReason})` : "alleen lezen"}. Reden: ${command.reason}. Gezondheidsgegevens blijven verborgen. Alles staat in uw logboek, en u krijgt op het einde een samenvatting.`,
      },
      en: {
        title: "Support access opened on your organisation",
        message: `${o.name}, from the platform, opens ${org.name} as president until ${until}, ${command.write ? `with the right to change (reason: ${writeReason})` : "read only"}. Reason: ${command.reason}. Health data stays masked. Everything done is in your journal, and you will receive a summary at the end.`,
      },
    },
    "/audit",
    `borrow:${id.id}`,
    "administrative",
  );
  await c.query("UPDATE platform_borrow SET notified=$2 WHERE id=$1", [id.id, notified]);
  return { ok: true as const, id: id.id, mandateId: mandate, expiresAt: new Date(id.expires_at).toISOString(), write: command.write };
}

export async function endBorrow(c: PoolClient, o: Operator, id: string) {
  const b = (await c.query("SELECT id,operator_id,organization_id,mandate_id,started_at FROM platform_borrow WHERE id=$1 AND operator_id=$2 AND ended_at IS NULL FOR UPDATE", [id, o.userId])).rows[0] as Open | undefined;
  if (!b) throw new AccessError("NOT_FOUND", 404);
  const summary = await closeBorrow(c, b, "ended", o.userId);
  return { ok: true as const, actions: summary.total };
}

/** The open accesses of an operator whose role is withdrawn. */
export async function revokeBorrows(c: PoolClient, operatorId: string, actorId: string) {
  const rows = (await c.query("SELECT id,operator_id,organization_id,mandate_id,started_at FROM platform_borrow WHERE operator_id=$1 AND ended_at IS NULL FOR UPDATE", [operatorId])).rows as Open[];
  for (const b of rows) await closeBorrow(c, b, "revoked", actorId);
  return rows.length;
}

/** Hourly: the accesses past their end are closed, the presidency told. */
export async function expireBorrows(c: PoolClient) {
  const rows = (await c.query("SELECT id,operator_id,organization_id,mandate_id,started_at FROM platform_borrow WHERE ended_at IS NULL AND expires_at<now() FOR UPDATE SKIP LOCKED LIMIT 100")).rows as Open[];
  for (const b of rows) await closeBorrow(c, b, "expired", b.operator_id);
  return rows.length;
}
