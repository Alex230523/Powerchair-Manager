import type { Pool, PoolClient } from "pg";
import { createHash, randomBytes } from "node:crypto";
import { AccessError, type Principal } from "../access/service";
import { envOperators, operatorScope } from "../console/service";
import { keyReview } from "../console/schema";
import { securityEvent } from "../security/events";
import { API_KEY_PATTERN, CONTRACT_VERSION, infoSchema, metricsSchema, requestPageSchema, taskPageSchema, type Info, type Metric } from "./contrat";
import { encodeCursor, QueryError, taskId, taskRuleKeys, taskRules, taskTitle, ticketStatus, ticketSummary, withheldSubject, type PageQuery, type SylasKeyCommand, type TaskRule } from "./schema";
export { sylasKeyCommand } from "./schema";

/**
 * 02/12/2026, SYLAS contract v1.0 (the « méga hub » of the platform's
 * owner, docs/evolutions/2026-12-02-contrat-sylas.md). SYLAS reads, every
 * five minutes, with a key « sylas_app_… » an owner made in the console:
 * the console's « À faire » as tasks, the support tickets as requests, and
 * platform figures. Read only: no capability to close anything. What goes
 * out is what any operator already reads in the console, minus a ticket's
 * words and the e-mail addresses.
 */
export const RATE_PER_MINUTE = 60;
export const SYLAS_APP_ID = "powerchair-manager";
const keyHash = (key: string) => createHash("sha256").update(key, "utf8").digest("hex");
type Env = Record<string, string | undefined>;
const base = (env: Env) => (env.BETTER_AUTH_URL ?? "").replace(/\/+$/, "");
/** The console in French: SYLAS's « ouvrir dans l'app ». */
const consoleUrl = (env: Env) => `${base(env)}/fr/console`;

export type SylasKeyRow = { id: string; name: string; calls: number; created_at: string; last_used_at: string | null; revoked_at: string | null; made_by: string };
/** The keys of SYLAS, for the owners: they open every organisation's « À faire » and the support desk. */
export async function sylasKeys(db: Pool, p: Principal) {
  return operatorScope(db, p, async (c, o) => {
    if (o.role !== "owner") throw new AccessError("FORBIDDEN");
    const keys = (
      await c.query('SELECT k.id,k.name,k.calls,k.created_at,k.last_used_at,k.revoked_at,u.name AS made_by FROM sylas_key k JOIN "user" u ON u.id=k.operator_id ORDER BY k.revoked_at NULLS FIRST,k.created_at DESC')
    ).rows as SylasKeyRow[];
    return { keys: keys.map((k) => ({ ...k, review: k.revoked_at ? null : keyReview(k) })), endpoint: "/api/sylas/v1" };
  });
}
export async function sylasKeysExecute(db: Pool, p: Principal, command: SylasKeyCommand) {
  return operatorScope(db, p, async (c, o) => {
    if (o.role !== "owner") throw new AccessError("FORBIDDEN");
    if (command.action === "createKey") {
      const key = `sylas_app_${randomBytes(32).toString("base64url")}`;
      const id = (await c.query("INSERT INTO sylas_key(operator_id,name,key_hash) VALUES($1,$2,$3) RETURNING id", [o.userId, command.name, keyHash(key)])).rows[0].id as string;
      await c.query("INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'sylas.key.create',$2)", [o.userId, JSON.stringify({ id })]);
      await securityEvent(c, "operator.key_created", { actorId: o.userId, details: { id, kind: "sylas" } });
      // The secret is shown once; only its hash stays.
      return { ok: true as const, id, key };
    }
    const r = await c.query("UPDATE sylas_key SET revoked_at=now() WHERE id=$1 AND revoked_at IS NULL RETURNING id", [command.id]);
    if (!r.rowCount) throw new AccessError("NOT_FOUND", 404);
    await c.query("INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'sylas.key.revoke',$2)", [o.userId, JSON.stringify({ id: command.id })]);
    return { ok: true as const };
  });
}

export class SylasAuthError extends Error {
  constructor(
    public status: 401 | 429,
    public code: "unauthorized" | "rate_limited",
    public retryAfter = 0,
  ) {
    super(code);
    this.name = "SylasAuthError";
  }
}
/**
 * The key of a request: known, not revoked, and made by someone who is
 * still an operator (the same test as the console's door, the owners of
 * PFM_OPERATOR_EMAILS included). 60 calls a minute.
 */
export async function sylasAuth(db: Pool, header: string | null) {
  const m = /^Bearer (\S+)$/.exec(header ?? "");
  if (!m || !API_KEY_PATTERN.test(m[1])) throw new SylasAuthError(401, "unauthorized");
  const k = (
    await db.query(
      `SELECT k.id,k.operator_id,u.active,lower(u.email) AS email,o.role FROM sylas_key k JOIN "user" u ON u.id=k.operator_id
         LEFT JOIN platform_operator o ON o.user_id=k.operator_id AND o.revoked_at IS NULL
        WHERE k.key_hash=$1 AND k.revoked_at IS NULL`,
      [keyHash(m[1])],
    )
  ).rows[0] as { id: string; operator_id: string; active: boolean; email: string; role: string | null } | undefined;
  if (!k || !k.active || !(k.role || envOperators().includes(k.email))) throw new SylasAuthError(401, "unauthorized");
  const count = (
    await db.query(
      "INSERT INTO sylas_key_rate(key_id,window_start,count) VALUES($1,date_trunc('minute',now()),1) ON CONFLICT (key_id,window_start) DO UPDATE SET count=sylas_key_rate.count+1 RETURNING count",
      [k.id],
    )
  ).rows[0].count as number;
  if (count > RATE_PER_MINUTE) throw new SylasAuthError(429, "rate_limited", 60 - new Date().getUTCSeconds());
  await db.query("UPDATE sylas_key SET last_used_at=now(),calls=calls+1 WHERE id=$1", [k.id]);
  if (Math.random() < 0.02) await db.query("DELETE FROM sylas_key_rate WHERE window_start<now()-interval '1 hour'");
  return { keyId: k.id, operatorId: k.operator_id };
}

/** GET /info: who answers, and what it can do (read only). */
export function sylasInfo(env: Env = process.env): Info {
  return infoSchema.parse({ contract: CONTRACT_VERSION, app: { id: SYLAS_APP_ID, name: "Powerchair Manager", version: null, url: base(env) }, capabilities: ["tasks", "requests", "metrics"] });
}

const presidentRole = "r.role IN ('club_president','federation_president') AND r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())";
/**
 * The rules of the console's « À faire » (console/service.ts, todos), one row
 * per organisation, with the date that makes it pressing when there is one.
 * Same conditions as the console's: tests/integration/sylas.integration.ts
 * compares the two.
 */
const ruleSql: Record<TaskRule, string> = {
  dataRequestsLate: `SELECT o.id,o.name,min(d.due_on)::text AS due_on FROM data_request d JOIN organization o ON o.id=d.organization_id
    WHERE d.status IN ('received','in_progress') AND d.due_on<CURRENT_DATE GROUP BY o.id,o.name`,
  noPresident: `SELECT o.id,o.name,NULL::text AS due_on FROM organization o WHERE NOT EXISTS(SELECT 1 FROM role_assignment r WHERE r.organization_id=o.id AND ${presidentRole})`,
  noDpa: "SELECT o.id,o.name,NULL::text AS due_on FROM organization o WHERE o.kind='club' AND NOT EXISTS(SELECT 1 FROM club_dpa_acceptance d WHERE d.organization_id=o.id)",
  invoicesLate: `SELECT o.id,o.name,min(i.due_on)::text AS due_on FROM billing_invoice i JOIN organization o ON o.id=i.organization_id
    WHERE i.state='sent' AND i.due_on<CURRENT_DATE GROUP BY o.id,o.name`,
  terminations: `SELECT o.id,o.name,min(t.effective_on)::text AS due_on FROM club_termination t JOIN organization o ON o.id=t.organization_id
    WHERE t.cancelled_at IS NULL AND t.completed_at IS NULL GROUP BY o.id,o.name`,
  seasonEnding: `SELECT o.id,o.name,(SELECT max(s.ends_on) FROM season s WHERE s.organization_id=o.id AND s.ends_on BETWEEN CURRENT_DATE AND CURRENT_DATE+30)::text AS due_on
    FROM organization o WHERE o.kind='club' AND EXISTS(SELECT 1 FROM season s WHERE s.organization_id=o.id AND s.ends_on BETWEEN CURRENT_DATE AND CURRENT_DATE+30)
      AND NOT EXISTS(SELECT 1 FROM season s2 WHERE s2.organization_id=o.id AND s2.ends_on>CURRENT_DATE+30)`,
  inactive60: `SELECT o.id,o.name,NULL::text AS due_on FROM organization o WHERE o.kind='club' AND o.created_at<now()-interval '60 days'
    AND NOT EXISTS(SELECT 1 FROM audit_log a WHERE a.organization_id=o.id AND a.created_at>now()-interval '60 days')`,
  apiKeysIdle: `SELECT DISTINCT o.id,o.name,NULL::text AS due_on FROM api_key k JOIN organization o ON o.id=k.organization_id
    WHERE k.revoked_at IS NULL AND COALESCE(k.last_used_at,k.created_at)<now()-interval '90 days'`,
  suspended: "SELECT o.id,o.name,NULL::text AS due_on FROM organization o WHERE o.suspended_at IS NOT NULL AND o.archived_at IS NULL",
  archiveDue: `SELECT o.id,o.name,a.read_only_until::text AS due_on FROM hub_archive a JOIN organization o ON o.id=a.organization_id
    WHERE a.cancelled_at IS NULL AND a.erased_at IS NULL AND a.read_only_until<=(now() AT TIME ZONE 'Europe/Brussels')::date`,
  // Hub, step 3: the id is the card's or the partner's; a person is never named to SYLAS.
  partnersNotice: `SELECT p.id,p.name,p.contract_until::text AS due_on FROM hub_partner p
    WHERE p.ended_on IS NULL AND p.contract_until IS NOT NULL AND p.contract_until-p.notice_days<=(now() AT TIME ZONE 'Europe/Brussels')::date`,
  contactsDue: `SELECT h.id,CASE WHEN h.kind='person' THEN 'une personne du carnet' ELSE COALESCE(o.name,h.name) END AS name,h.next_action_on::text AS due_on
    FROM hub_contact h LEFT JOIN organization o ON o.id=h.organization_id WHERE h.next_action_on<=(now() AT TIME ZONE 'Europe/Brussels')::date`,
  contactsToErase: `SELECT h.id,'une personne du carnet' AS name,NULL::text AS due_on FROM hub_contact h
    WHERE h.kind='person' AND h.category<>'client' AND COALESCE(h.last_exchange_at,h.created_at)<now()-make_interval(years => 3)`,
};

/**
 * Brings sylas_task up to the console's « À faire » of this moment: a new
 * case opens a task, a changed one is updated, a settled one is marked done
 * (never deleted, so SYLAS learns it). One refresh at a time.
 */
export async function refreshSylasTasks(c: PoolClient) {
  await c.query("SELECT pg_advisory_xact_lock(hashtext('sylas_task_refresh'))");
  const ids: string[] = [],
    rules: string[] = [],
    orgs: string[] = [],
    titles: string[] = [],
    priorities: string[] = [],
    dues: (string | null)[] = [];
  for (const rule of taskRuleKeys)
    for (const row of (await c.query(ruleSql[rule])).rows as { id: string; name: string; due_on: string | null }[]) {
      ids.push(taskId(rule, row.id));
      rules.push(rule);
      orgs.push(row.id);
      titles.push(taskTitle(rule, row.name));
      priorities.push(taskRules[rule]);
      dues.push(row.due_on);
    }
  if (ids.length)
    await c.query(
      `INSERT INTO sylas_task(id,rule,organization_id,title,priority,due_on)
         SELECT * FROM unnest($1::text[],$2::text[],$3::uuid[],$4::text[],$5::text[],$6::date[])
       ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,priority=EXCLUDED.priority,due_on=EXCLUDED.due_on,status='open',updated_at=now()
         WHERE (sylas_task.title,sylas_task.priority,sylas_task.due_on,sylas_task.status) IS DISTINCT FROM (EXCLUDED.title,EXCLUDED.priority,EXCLUDED.due_on,'open')`,
      [ids, rules, orgs, titles, priorities, dues],
    );
  await c.query("UPDATE sylas_task SET status='done',updated_at=now() WHERE status='open' AND NOT (id=ANY($1::text[]))", [ids]);
}

async function inTransaction<T>(db: Pool, fn: (c: PoolClient) => Promise<T>) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const out = await fn(c);
    await c.query("COMMIT");
    return out;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => undefined);
    throw e;
  } finally {
    c.release();
  }
}

/**
 * The page's filter. With updatedSince: everything changed since, inclusive
 * (closed ones too). Without: what is open, plus what closed in 30 days.
 * Then strictly after the cursor, oldest change first.
 */
const changedSince = (table: string, closed: string) =>
  `($1::timestamptz IS NULL OR ${table}.updated_at>=$1) AND ($1::timestamptz IS NOT NULL OR ${closed} OR ${table}.updated_at>=now()-interval '30 days')`;

/** GET /tasks: the console's « À faire », refreshed at the start of each reading. */
export async function sylasTasks(db: Pool, page: PageQuery, env: Env = process.env) {
  if (!page.after) await inTransaction(db, refreshSylasTasks);
  const rows = (
    await db.query(
      `SELECT t.id,t.title,t.status,t.priority,t.due_on::text AS due_on,t.updated_at,t.updated_at::text AS cursor_at,o.name AS organization
         FROM sylas_task t LEFT JOIN organization o ON o.id=t.organization_id
        WHERE ${changedSince("t", "t.status='open'")} AND ($2::timestamptz IS NULL OR (t.updated_at,t.id)>($2::timestamptz,$3::text))
        ORDER BY t.updated_at,t.id LIMIT $4`,
      [page.updatedSince, page.after?.at ?? null, page.after?.id ?? null, page.limit + 1],
    )
  ).rows as { id: string; title: string; status: "open" | "done"; priority: string; due_on: string | null; updated_at: Date; cursor_at: string; organization: string | null }[];
  const items = rows.slice(0, page.limit);
  const last = rows.length > page.limit ? items[items.length - 1] : null;
  return taskPageSchema.parse({
    items: items.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      dueOn: t.due_on,
      url: consoleUrl(env),
      assignee: null,
      group: t.organization ? t.organization.slice(0, 200) : null,
      updatedAt: new Date(t.updated_at).toISOString(),
    })),
    nextCursor: last ? encodeCursor(last.cursor_at, last.id) : null,
  });
}

/**
 * GET /requests: the support tickets. The person's name (never the
 * e-mail), the category and the organisation as summary, never a message.
 */
export async function sylasRequests(db: Pool, page: PageQuery, env: Env = process.env) {
  if (page.after && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(page.after.id)) throw new QueryError("cursor");
  const rows = (
    await db.query(
      `SELECT t.id,t.subject,t.category,t.state,t.priority,t.first_reply_at,t.created_at,t.updated_at,t.updated_at::text AS cursor_at,u.name AS requester,o.name AS organization
         FROM support_ticket t JOIN "user" u ON u.id=t.user_id LEFT JOIN organization o ON o.id=t.organization_id
        WHERE ${changedSince("t", "t.state<>'closed'")} AND ($2::timestamptz IS NULL OR (t.updated_at,t.id)>($2::timestamptz,$3::uuid))
        ORDER BY t.updated_at,t.id LIMIT $4`,
      [page.updatedSince, page.after?.at ?? null, page.after?.id ?? null, page.limit + 1],
    )
  ).rows as {
    id: string;
    subject: string;
    category: string;
    state: string;
    priority: string;
    first_reply_at: Date | null;
    created_at: Date;
    updated_at: Date;
    cursor_at: string;
    requester: string | null;
    organization: string | null;
  }[];
  const items = rows.slice(0, page.limit);
  const last = rows.length > page.limit ? items[items.length - 1] : null;
  return requestPageSchema.parse({
    items: items.map((t) => {
      const personal = t.category === "data";
      return {
        id: t.id,
        subject: personal ? withheldSubject : t.subject,
        status: ticketStatus(t.state, t.first_reply_at),
        priority: t.priority,
        requester: { name: personal || !t.requester ? null : t.requester.slice(0, 200), email: null },
        summary: ticketSummary(t.category, t.organization).slice(0, 2000),
        receivedAt: new Date(t.created_at).toISOString(),
        updatedAt: new Date(t.updated_at).toISOString(),
        url: consoleUrl(env),
      };
    }),
    nextCursor: last ? encodeCursor(last.cursor_at, last.id) : null,
  });
}

/** GET /metrics: platform figures, counts and sums only. */
export async function sylasMetrics(db: Pool) {
  const one = async (sql: string) => Number((await db.query(sql)).rows[0].n);
  const metric = (key: string, label: string, value: number, unit: string | null = null, period: string | null = null): Metric => ({ key, label, value, unit, period, trend: null });
  const metrics = [
    metric("clubs", "Clubs", await one("SELECT count(*)::int AS n FROM organization WHERE kind='club'")),
    metric("federations", "Fédérations", await one("SELECT count(*)::int AS n FROM organization WHERE kind='federation'")),
    metric("accounts.active30", "Comptes actifs", await one('SELECT count(DISTINCT "userId")::int AS n FROM session WHERE "updatedAt">now()-interval \'30 days\''), null, "30 jours"),
    metric("players.active", "Joueurs actifs", await one("SELECT count(*)::int AS n FROM club_person WHERE status='active' AND 'player'=ANY(directory_roles)")),
    metric("matches.played30", "Matchs joués", await one("SELECT count(*)::int AS n FROM match WHERE status='played' AND starts_at>now()-interval '30 days'"), null, "30 jours"),
    metric("support.open", "Tickets ouverts", await one("SELECT count(*)::int AS n FROM support_ticket WHERE state='open'")),
    metric("support.waiting24", "Tickets sans réponse depuis 24 h", await one("SELECT count(*)::int AS n FROM support_ticket WHERE state='open' AND last_message_at<now()-interval '24 hours'")),
    metric("privacy.late", "Demandes RGPD hors délai", await one("SELECT count(*)::int AS n FROM data_request WHERE status IN ('received','in_progress') AND due_on<CURRENT_DATE")),
    metric("billing.late", "Factures en retard", (await one("SELECT COALESCE(sum(amount_cents),0)::bigint AS n FROM billing_invoice WHERE state='sent' AND due_on<CURRENT_DATE")) / 100, "€"),
    metric("billing.invoiced", "Facturé", (await one("SELECT COALESCE(sum(amount_cents),0)::bigint AS n FROM billing_invoice WHERE state IN ('sent','paid') AND issued_on>=date_trunc('month',CURRENT_DATE)")) / 100, "€", "ce mois-ci"),
  ];
  return metricsSchema.parse({ metrics, generatedAt: new Date().toISOString() });
}
