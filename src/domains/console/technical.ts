import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { AccessError, type Principal } from "../access/service";
import { optionalModules } from "../access/rights";
import { csvRows } from "../people/csv";
import { allKinds, builtin, renderTemplate, type Kind } from "../notifications/templates";
import { may, operatorScope, requireAccess } from "./service";

/**
 * Hub, step 7 (09/12/2026): « Technique et sécurité » (docs/HUB-PLATEFORME.md §3).
 *
 * - the journal: the managers' actions and the organisations' sensitive events,
 *   filtered by person, action, organisation and dates, exported as a table;
 * - errors and mails: the application's errors grouped (never a personal datum),
 *   the mails that failed, a mail sent again, each template as the person reads it;
 * - the backups: when the last copy and the last restore check ran;
 * - the switches: cut a module for one organisation, a federation's clubs, or
 *   everyone. The club's own choice stays apart and cannot switch it back on.
 */

/* The journal. */
export const journalFilters = z.object({
  person: z.string().trim().max(100).default(""),
  action: z.string().trim().max(60).default(""),
  organization: z.string().trim().max(120).default(""),
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  source: z.enum(["all", "hub", "security"]).default("all"),
});
export type JournalFilters = z.infer<typeof journalFilters>;
export type JournalLine = { source: "hub" | "security"; at: string; person: string | null; action: string; organization: string | null; organizationId: string | null; severity: string | null; reason: string };

const like = (s: string) => "%" + s.replace(/[\\%_]/g, (m) => "\\" + m) + "%";
async function journalLines(c: PoolClient, f: JournalFilters, limit: number): Promise<JournalLine[]> {
  const params: unknown[] = [];
  const p = (v: unknown) => {
    params.push(v);
    return `$${params.length}`;
  };
  const where = (at: string, person: string, action: string, org: string) => {
    const w: string[] = [];
    if (f.person) w.push(`${person} ILIKE ${p(like(f.person))}`);
    if (f.action) w.push(`${action} ILIKE ${p(like(f.action))}`);
    if (f.organization) w.push(`${org} ILIKE ${p(like(f.organization))}`);
    if (f.from) w.push(`${at}>=${p(f.from)}::date`);
    if (f.to) w.push(`${at}<${p(f.to)}::date+1`);
    return w.length ? "WHERE " + w.join(" AND ") : "";
  };
  const parts: string[] = [];
  if (f.source !== "security")
    parts.push(
      `SELECT 'hub' AS source,a.created_at AS at,u.name AS person,a.kind AS action,o.name AS organization,o.id AS organization_id,NULL::text AS severity,a.reason
         FROM platform_action a JOIN "user" u ON u.id=a.operator_id LEFT JOIN organization o ON o.id=a.organization_id ${where("a.created_at", "u.name", "a.kind", "COALESCE(o.name,'')")}`,
    );
  // The security journal keeps its kind, severity and place, never its details (they may hold an address).
  if (f.source !== "hub")
    parts.push(
      `SELECT 'security',e.created_at,u.name,e.kind,o.name,o.id,e.severity,''
         FROM security_event e LEFT JOIN "user" u ON u.id=e.actor_id LEFT JOIN organization o ON o.id=e.organization_id ${where("e.created_at", "COALESCE(u.name,'')", "e.kind", "COALESCE(o.name,'')")}`,
    );
  const rows = (await c.query(`SELECT * FROM (${parts.join(" UNION ALL ")}) x ORDER BY at DESC LIMIT ${limit}`, params)).rows as {
    source: "hub" | "security";
    at: Date;
    person: string | null;
    action: string;
    organization: string | null;
    organization_id: string | null;
    severity: string | null;
    reason: string | null;
  }[];
  return rows.map((r) => ({ source: r.source, at: new Date(r.at).toISOString(), person: r.person, action: r.action, organization: r.organization, organizationId: r.organization_id, severity: r.severity, reason: r.reason ?? "" }));
}

export async function consoleJournal(db: Pool, p: Principal, f: JournalFilters) {
  return operatorScope(
    db,
    p,
    async (c) => {
      const lines = await journalLines(c, f, 301);
      return { lines: lines.slice(0, 300), more: lines.length > 300 };
    },
    "journal",
  );
}
/** The same lines as a table (5 000 at most), the export itself written to the journal. */
export async function consoleJournalCsv(db: Pool, p: Principal, f: JournalFilters, head: string[]) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const lines = await journalLines(c, f, 5000);
      await c.query("INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'journal.export',$2)", [o.userId, JSON.stringify({ ...f, lines: lines.length })]);
      return csvRows([head, ...lines.map((l) => [l.at, l.source, l.person ?? "", l.action, l.organization ?? "", l.severity ?? "", l.reason])]);
    },
    "journal",
  );
}

/* Errors and mails. */
export async function consoleErrors(db: Pool, p: Principal) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const errors = (
        await c.query("SELECT fingerprint,place,name,message,count,first_seen,last_seen,resolved_at FROM app_error ORDER BY resolved_at IS NOT NULL,last_seen DESC LIMIT 100")
      ).rows as { fingerprint: string; place: string; name: string; message: string; count: number; first_seen: string; last_seen: string; resolved_at: string | null }[];
      const mails = (await c.query("SELECT state,count(*)::int AS n FROM mail_job WHERE created_at>now()-interval '7 days' GROUP BY state ORDER BY state")).rows as { state: string; n: number }[];
      // A failed mail shows its kind, its error and its organisation: never its recipient nor its text.
      const failed = (
        await c.query(
          `SELECT m.id,m.kind,m.state,m.error_code,m.attempts,m.created_at,o.name AS organization FROM mail_job m LEFT JOIN organization o ON o.id=m.organization_id
             WHERE m.state IN ('failed','uncertain') AND m.created_at>now()-interval '30 days' ORDER BY m.created_at DESC LIMIT 50`,
        )
      ).rows as { id: string; kind: string; state: string; error_code: string | null; attempts: number; created_at: string; organization: string | null }[];
      return { errors, mails, failed, kinds: [...allKinds], canWrite: may(o, "errors", "write") };
    },
    "errors",
  );
}

/** A template as the person reads it, filled with example values. */
export function mailPreview(kind: Kind, locale: "fr" | "nl" | "en") {
  const sample = {
    fr: { name: "Camille Exemple", organization: "Club exemple", role: "Joueuse", team: "Équipe A", person: "Noa Exemple", amount: "45,00 €", due: "15/01", details: "Certificat médical", course: "Formation coach", status: "Acceptée", match: "Club exemple contre Club voisin", title: "Titre exemple", message: "Texte du club.", iban: "BE00 0000 0000 0000", reference: "+++000/0000/00000+++" },
    nl: { name: "Camille Voorbeeld", organization: "Voorbeeldclub", role: "Speelster", team: "Ploeg A", person: "Noa Voorbeeld", amount: "45,00 €", due: "15/01", details: "Medisch attest", course: "Coachopleiding", status: "Aanvaard", match: "Voorbeeldclub tegen Buurclub", title: "Voorbeeldtitel", message: "Tekst van de club.", iban: "BE00 0000 0000 0000", reference: "+++000/0000/00000+++" },
    en: { name: "Camille Example", organization: "Example club", role: "Player", team: "Team A", person: "Noa Example", amount: "€45.00", due: "15/01", details: "Medical certificate", course: "Coach course", status: "Accepted", match: "Example club against Next club", title: "Example title", message: "The club's text.", iban: "BE00 0000 0000 0000", reference: "+++000/0000/00000+++" },
  }[locale];
  const out = renderTemplate(builtin[kind][locale], { ...sample, url: "https://example.test/" + locale + "/access" });
  return { subject: out.subject, text: out.text };
}

export const technicalCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("resolveError"), fingerprint: z.string().regex(/^[0-9a-f]{64}$/) }),
  z.object({ action: z.literal("retryMail"), id: z.uuid() }),
  z.object({ action: z.literal("switchAll"), module: z.enum(optionalModules), off: z.boolean(), reason: z.string().trim().min(5).max(500) }),
  z.object({ action: z.literal("switchOrganization"), organizationId: z.uuid(), module: z.enum(optionalModules), off: z.boolean(), reason: z.string().trim().min(5).max(500) }),
]);
export type TechnicalCommand = z.infer<typeof technicalCommand>;

export async function technicalExecute(db: Pool, p: Principal, input: TechnicalCommand) {
  return operatorScope(db, p, async (c, o) => {
    if (input.action === "resolveError") {
      requireAccess(o, "errors", "write");
      const r = await c.query("UPDATE app_error SET resolved_at=now(),resolved_by=$2 WHERE fingerprint=$1 AND resolved_at IS NULL", [input.fingerprint, o.userId]);
      if (!r.rowCount) throw new AccessError("NOT_FOUND", 404);
      return { ok: true };
    }
    if (input.action === "retryMail") {
      requireAccess(o, "errors", "write");
      // Only a mail that certainly did not leave: « uncertain » may have reached the person already.
      const r = await c.query("UPDATE mail_job SET state='pending',available_at=now(),claim_token=NULL,locked_until=NULL WHERE id=$1 AND state='failed' RETURNING organization_id,kind", [input.id]);
      if (!r.rowCount) throw new AccessError("MAIL_NOT_FAILED", 409);
      await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,payload) VALUES($1,$2,'mail.retry',$3)", [o.userId, r.rows[0].organization_id, JSON.stringify({ mailId: input.id, kind: r.rows[0].kind })]);
      return { ok: true };
    }
    requireAccess(o, "switches", "write");
    if (input.action === "switchAll") {
      if (input.off) await c.query("INSERT INTO hub_switch(module,reason,updated_by) VALUES($1,$2,$3) ON CONFLICT (module) DO UPDATE SET reason=EXCLUDED.reason,updated_by=EXCLUDED.updated_by,updated_at=now()", [input.module, input.reason, o.userId]);
      else await c.query("DELETE FROM hub_switch WHERE module=$1", [input.module]);
      await c.query("INSERT INTO platform_action(operator_id,kind,reason,payload) VALUES($1,$2,$3,$4)", [o.userId, input.off ? "switch.off" : "switch.on", input.reason, JSON.stringify({ module: input.module, scope: "all" })]);
      return { ok: true };
    }
    const org = (await c.query("SELECT id,kind FROM organization WHERE id=$1 FOR UPDATE", [input.organizationId])).rows[0] as { id: string; kind: string } | undefined;
    if (!org) throw new AccessError("NOT_FOUND", 404);
    await c.query(
      input.off
        ? "UPDATE organization SET platform_disabled_modules=ARRAY(SELECT DISTINCT unnest(platform_disabled_modules||ARRAY[$2]::text[]) ORDER BY 1) WHERE id=$1"
        : "UPDATE organization SET platform_disabled_modules=array_remove(platform_disabled_modules,$2) WHERE id=$1",
      [org.id, input.module],
    );
    if (input.off)
      await c.query(
        "INSERT INTO hub_switch_reason(organization_id,module,reason,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT (organization_id,module) DO UPDATE SET reason=EXCLUDED.reason,updated_by=EXCLUDED.updated_by,updated_at=now()",
        [org.id, input.module, input.reason, o.userId],
      );
    else await c.query("DELETE FROM hub_switch_reason WHERE organization_id=$1 AND module=$2", [org.id, input.module]);
    await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,$3,$4,$5)", [o.userId, org.id, input.off ? "switch.off" : "switch.on", input.reason, JSON.stringify({ module: input.module, scope: org.kind })]);
    return { ok: true };
  });
}

/* The switches. */
export async function consoleSwitches(db: Pool, p: Principal) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const all = (await c.query('SELECT s.module,s.reason,s.updated_at,u.name AS operator FROM hub_switch s JOIN "user" u ON u.id=s.updated_by ORDER BY s.module')).rows as { module: string; reason: string; updated_at: string; operator: string }[];
      const organizations = (
        await c.query(
          `SELECT o.id,o.name,o.kind,o.platform_disabled_modules AS modules,
                  COALESCE((SELECT json_agg(json_build_object('module',r.module,'reason',r.reason) ORDER BY r.module) FROM hub_switch_reason r WHERE r.organization_id=o.id),'[]') AS reasons
             FROM organization o WHERE o.platform_disabled_modules<>'{}' ORDER BY o.kind DESC,o.name`,
        )
      ).rows as { id: string; name: string; kind: string; modules: string[]; reasons: { module: string; reason: string }[] }[];
      const choices = (await c.query("SELECT id,name,kind FROM organization ORDER BY kind DESC,name LIMIT 500")).rows as { id: string; name: string; kind: string }[];
      return { modules: [...optionalModules], all, organizations, choices, canWrite: may(o, "switches", "write") };
    },
    "switches",
  );
}

/* The backups, for « Santé ». */
export async function backupState(c: PoolClient) {
  const last = async (kind: string) =>
    ((await c.query("SELECT ok,size_bytes,finished_at FROM backup_run WHERE kind=$1 ORDER BY finished_at DESC LIMIT 1", [kind])).rows[0] as { ok: boolean; size_bytes: string | null; finished_at: string } | undefined) ?? null;
  const lastOk = async (kind: string, days: number) => Number((await c.query("SELECT count(*)::int AS n FROM backup_run WHERE kind=$1 AND ok AND finished_at>now()-$2::int*interval '1 day'", [kind, days])).rows[0].n) > 0;
  const backup = await last("backup"),
    restore = await last("restore_check");
  return {
    backup: backup && { ok: backup.ok, sizeBytes: backup.size_bytes === null ? null : Number(backup.size_bytes), finishedAt: new Date(backup.finished_at).toISOString() },
    restore: restore && { ok: restore.ok, finishedAt: new Date(restore.finished_at).toISOString() },
    // A copy a day, a restore check a month (docs/PRODUCTION.md): past that, « Santé » says so.
    backupLate: !(await lastOk("backup", 2)),
    restoreLate: !(await lastOk("restore_check", 35)),
  };
}
