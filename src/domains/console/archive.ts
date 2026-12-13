import type { Pool, PoolClient } from "pg";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import { AccessError, audit, type Principal } from "../access/service";
import { publish } from "../notifications/queue";
import { closeClub } from "../legal/service";
import { brusselsToday } from "../people/service";
import { addDays } from "./home-rules";
import { may, operatorScope, presidencyOf, requireAccess } from "./service";

/**
 * Hub, step 10 (11/12/2026): archive a club (docs/HUB-PLATEFORME.md §4,
 * « Actions destructrices »). Owners only.
 *
 * 1. The hub prepares the club's full export (the job builds it).
 * 2. Archiving asks a reason and the club's name typed again, and needs that
 *    export ready. The club turns read only for 90 days, through the
 *    suspension the platform already enforces everywhere; the presidency
 *    receives the reason, the date and the link to its export.
 * 3. Cancelling, during those 90 days, gives the club back as it was.
 * 4. After 90 days, « À faire » proposes the erasure; an owner confirms it by
 *    typing the name again. It is the closure of a club: everything goes but
 *    the accounting the law keeps, the people it names are anonymised.
 */
export const ARCHIVE_DAYS = 90;
/** The export link sent to the presidency stays open this long. */
const EXPORT_DAYS = 30;
export const FRESH_MS = 7 * 86400000;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const sameName = (a: string, b: string) => a.trim().toLocaleLowerCase("fr") === b.trim().toLocaleLowerCase("fr");
/** dd/mm/yyyy, as the presidency reads it in its banner. */
const shown = (iso: string) => iso.split("-").reverse().join("/");

export const archiveCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("prepareExport"), organizationId: z.uuid() }),
  z.object({ action: z.literal("archive"), organizationId: z.uuid(), reason: z.string().trim().min(5).max(400), confirmName: z.string().trim().min(2).max(120) }),
  z.object({ action: z.literal("cancel"), id: z.uuid(), reason: z.string().trim().min(5).max(500) }),
  z.object({ action: z.literal("erase"), id: z.uuid(), confirmName: z.string().trim().min(2).max(120) }),
]);
export type ArchiveCommand = z.infer<typeof archiveCommand>;

export type Org = { id: string; name: string; kind: string; is_demo: boolean; archived_at: string | null; closed_at: string | null; suspended_at: string | null; suspended_reason: string };
export async function orgOf(c: PoolClient, id: string, lock = false) {
  const org = (await c.query(`SELECT id,name,kind,is_demo,archived_at,closed_at,suspended_at,suspended_reason FROM organization WHERE id=$1${lock ? " FOR UPDATE" : ""}`, [id])).rows[0] as Org | undefined;
  if (!org) throw new AccessError("NOT_FOUND", 404);
  return org;
}
/** Only a real, living club: a federation carries its clubs and needs its own way (later). */
export function archivable(org: Org) {
  if (org.kind !== "club") throw new AccessError("ARCHIVE_CLUB_ONLY", 409);
  if (org.is_demo) throw new AccessError("ARCHIVE_DEMO", 409);
  if (org.closed_at) throw new AccessError("NOT_FOUND", 404);
}
/** The export the hub prepared, ready these last 7 days, or a refusal. */
export async function readyExport(c: PoolClient, org: string) {
  const x = await exportOf(c, org);
  if (!x || x.status !== "ready" || !x.ready_at || Date.now() - new Date(x.ready_at).getTime() > FRESH_MS) throw new AccessError("EXPORT_NOT_READY", 409);
  return x;
}
export async function exportOf(c: PoolClient, org: string) {
  return (
    (await c.query("SELECT id,status,ready_at,size_bytes FROM club_export WHERE organization_id=$1 AND for_archive ORDER BY requested_at DESC LIMIT 1", [org])).rows[0] as
      | { id: string; status: "pending" | "ready" | "failed" | "expired"; ready_at: string | null; size_bytes: number | null }
      | undefined
  );
}
const texts = {
  archived: {
    fr: (until: string, reason: string) => ({ title: "Votre club est archivé", message: `La plateforme a archivé votre club. Il reste lisible, sans modification possible, jusqu'au ${until}.\nRaison : ${reason}\nL'export complet de vos données vous attend ici pendant 30 jours :` }),
    nl: (until: string, reason: string) => ({ title: "Uw club is gearchiveerd", message: `Het platform heeft uw club gearchiveerd. Hij blijft leesbaar, zonder wijzigingen, tot ${until}.\nReden: ${reason}\nDe volledige export van uw gegevens wacht hier 30 dagen op u:` }),
    en: (until: string, reason: string) => ({ title: "Your club is archived", message: `The platform archived your club. It stays readable, without changes, until ${until}.\nReason: ${reason}\nThe full export of your data waits for you here for 30 days:` }),
  },
  // Hub, step 10b: the absorbed club of a merge, with the name of the club it joined.
  merged: {
    fr: (into: string) => ({ title: "Votre club a rejoint un autre club", message: `Votre club a rejoint ${into}. Vos membres y ont été repris. Votre ancien club reste lisible 90 jours, sans modification possible ; son export complet vous attend ici pendant 30 jours :` }),
    nl: (into: string) => ({ title: "Uw club is opgegaan in een andere club", message: `Uw club is opgegaan in ${into}. Uw leden werden er overgenomen. Uw vroegere club blijft 90 dagen leesbaar, zonder wijzigingen; de volledige export wacht hier 30 dagen op u:` }),
    en: (into: string) => ({ title: "Your club joined another club", message: `Your club joined ${into}. Your members were carried over. Your former club stays readable for 90 days, without changes; its full export waits for you here for 30 days:` }),
  },
  cancelled: {
    fr: () => ({ title: "Votre club n'est plus archivé", message: "La plateforme a annulé l'archivage de votre club. Vous pouvez de nouveau le modifier." }),
    nl: () => ({ title: "Uw club is niet meer gearchiveerd", message: "Het platform heeft de archivering van uw club geannuleerd. U kunt hem opnieuw wijzigen." }),
    en: () => ({ title: "Your club is no longer archived", message: "The platform cancelled the archiving of your club. You can change it again." }),
  },
};
async function tellPresidency(c: PoolClient, org: string, archiveId: string, step: "archived" | "cancelled" | "merged", url: string, args: string[] = []) {
  for (const p of await presidencyOf(c, org)) {
    const l = p.locale === "nl" || p.locale === "en" ? p.locale : "fr";
    const t = (texts[step][l] as (...a: string[]) => { title: string; message: string })(...args);
    // « security »: this notice reaches the presidency whatever its settings, like the deactivation of an account.
    await publish(c, {
      organizationId: org,
      userId: p.user_id,
      email: p.email,
      kind: "platform_announcement",
      category: "security",
      eventKey: `archive:${archiveId}:${step}`,
      resourceType: "organization",
      resourceId: archiveId,
      locale: l,
      variables: { name: p.name, organization: "", url, title: t.title, message: t.message },
    });
  }
}

/**
 * The archive itself, shared with the merge (step 10b): the export link for the
 * presidency, the 90 days of read only through the suspension, the audit, the mail.
 * The caller has checked the club, the name and the export, and writes its journal.
 */
export async function startArchive(c: PoolClient, operator: string, org: Org, exportId: string, reason: string, base: string, notice: ["merged", string] | null = null) {
  const token = randomBytes(32).toString("hex");
  await c.query(`UPDATE club_export SET token_hash=$2,expires_at=now()+make_interval(days=>$3) WHERE id=$1`, [exportId, sha(token), EXPORT_DAYS]);
  const until = addDays(brusselsToday(), ARCHIVE_DAYS);
  const id = (
    await c.query(
      "INSERT INTO hub_archive(organization_id,reason,export_id,archived_by,read_only_until,previous_suspended_at,previous_suspended_reason) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
      [org.id, reason, exportId, operator, until, org.suspended_at, org.suspended_reason],
    )
  ).rows[0].id as string;
  // Read only through the suspension: the banner gives the presidency the date and the reason.
  await c.query("UPDATE organization SET archived_at=now(),suspended_at=now(),suspended_reason=$2 WHERE id=$1", [org.id, `Archivé jusqu'au ${shown(until)} : ${reason}`.slice(0, 500)]);
  await audit(c, org.id, operator, "platform.archive", org.id, { until });
  await tellPresidency(c, org.id, id, notice ? notice[0] : "archived", `${base}/api/club/export/${token}`, notice ? [notice[1]] : [shown(until), reason]);
  return { id, until };
}

export async function archiveExecute(db: Pool, p: Principal, input: ArchiveCommand) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "organizations", "write");
    if (o.role !== "owner") throw new AccessError("FORBIDDEN");
    const journal = (org: string, kind: string, reason = "", payload: Record<string, unknown> = {}) =>
      c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,$3,$4,$5)", [o.userId, org, kind, reason, JSON.stringify(payload)]);
    const base = process.env.BETTER_AUTH_URL ?? "";
    if (input.action === "prepareExport") {
      const org = await orgOf(c, input.organizationId);
      archivable(org);
      if (org.archived_at) throw new AccessError("ALREADY_ARCHIVED", 409);
      if ((await exportOf(c, org.id))?.status === "pending") return { ok: true as const };
      const id = (await c.query("INSERT INTO club_export(organization_id,requested_by,for_archive) VALUES($1,$2,true) RETURNING id", [org.id, o.userId])).rows[0].id as string;
      await journal(org.id, "archive.export", "", { exportId: id });
      return { ok: true as const, id };
    }
    if (input.action === "archive") {
      const org = await orgOf(c, input.organizationId, true);
      archivable(org);
      if (org.archived_at) throw new AccessError("ALREADY_ARCHIVED", 409);
      if (!sameName(input.confirmName, org.name)) throw new AccessError("NAME_MISMATCH", 400);
      // The export must be ready and fresh: the club's data leaves before the club turns read only.
      const x = await readyExport(c, org.id);
      const { id, until } = await startArchive(c, o.userId, org, x.id, input.reason, base);
      await journal(org.id, "archive", input.reason, { archiveId: id, until });
      return { ok: true as const, id, until };
    }
    const a = (await c.query("SELECT id,organization_id,read_only_until::text AS until,previous_suspended_at,previous_suspended_reason FROM hub_archive WHERE id=$1 AND cancelled_at IS NULL AND erased_at IS NULL FOR UPDATE", [input.id])).rows[0] as
      | { id: string; organization_id: string; until: string; previous_suspended_at: string | null; previous_suspended_reason: string }
      | undefined;
    if (!a) throw new AccessError("NOT_FOUND", 404);
    const org = await orgOf(c, a.organization_id, true);
    if (input.action === "cancel") {
      // A merged club's people already live in the other club: giving it back would make two of each.
      if ((await c.query("SELECT 1 FROM hub_merge WHERE archive_id=$1", [a.id])).rowCount) throw new AccessError("ARCHIVE_FROM_MERGE", 409);
      await c.query("UPDATE hub_archive SET cancelled_at=now(),cancelled_by=$2,cancel_reason=$3 WHERE id=$1", [a.id, o.userId, input.reason]);
      // The club comes back as it was, suspended or not.
      await c.query("UPDATE organization SET archived_at=NULL,suspended_at=$2,suspended_reason=$3 WHERE id=$1", [org.id, a.previous_suspended_at, a.previous_suspended_reason]);
      await c.query("UPDATE club_export SET token_hash=NULL WHERE id=(SELECT export_id FROM hub_archive WHERE id=$1)", [a.id]);
      await journal(org.id, "archive.cancel", input.reason, { archiveId: a.id });
      await audit(c, org.id, o.userId, "platform.archive_cancelled", org.id);
      await tellPresidency(c, org.id, a.id, "cancelled", `${base}/fr`);
      return { ok: true as const };
    }
    // The erasure: only once the 90 days are over, the name typed again.
    if (a.until > brusselsToday()) throw new AccessError("ARCHIVE_RUNNING", 409);
    if (!sameName(input.confirmName, org.name)) throw new AccessError("NAME_MISMATCH", 400);
    // The export goes too: it holds everything the erasure removes.
    await c.query("UPDATE club_export SET content=NULL,token_hash=NULL,status='expired' WHERE organization_id=$1", [org.id]);
    const certificate = { archive_id: a.id, organization_id: org.id, erased_at: new Date().toISOString(), ...(await closeClub(c, org.id)) };
    await c.query("UPDATE hub_archive SET erased_at=now(),erased_by=$2,certificate=$3 WHERE id=$1", [a.id, o.userId, JSON.stringify(certificate)]);
    await journal(org.id, "archive.erase", "", { archiveId: a.id });
    return { ok: true as const, certificate };
  });
}

/** The card of an organisation's page: its archive, its export, what may be done now. */
export async function archiveView(db: Pool, p: Principal, organizationId: string) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const org = await orgOf(c, organizationId);
      const archive = (
        await c.query(
          `SELECT a.id,a.reason,a.archived_at,a.read_only_until::text AS until,a.cancelled_at,a.cancel_reason,a.erased_at,u.name AS archived_by
             FROM hub_archive a JOIN "user" u ON u.id=a.archived_by WHERE a.organization_id=$1 ORDER BY a.archived_at DESC LIMIT 1`,
          [org.id],
        )
      ).rows[0] as { id: string; reason: string; archived_at: string; until: string; cancelled_at: string | null; cancel_reason: string; erased_at: string | null; archived_by: string } | undefined;
      const running = archive && !archive.cancelled_at && !archive.erased_at ? archive : null;
      const x = (await exportOf(c, org.id)) ?? null;
      return {
        name: org.name,
        kind: org.kind,
        demo: org.is_demo,
        archive: archive ?? null,
        export: x,
        /** Archiving needs an export ready these last 7 days: decided here, where the clock is. */
        exportFresh: !!x && x.status === "ready" && !!x.ready_at && Date.now() - new Date(x.ready_at).getTime() <= FRESH_MS,
        canAct: may(o, "organizations", "write") && o.role === "owner",
        erasable: !!running && running.until <= brusselsToday(),
        /** Archived by a merge (step 10b): no way back, its people live in the other club. */
        merged: !!running && !!(await c.query("SELECT 1 FROM hub_merge WHERE archive_id=$1", [running.id])).rowCount,
      };
    },
    "organizations",
  );
}
