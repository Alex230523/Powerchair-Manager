import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { AccessError, type Principal } from "../access/service";
import { jobStates, overdueMails } from "../jobs/health";
import {
  defaultThresholds,
  snoozeAllowed,
  thresholdKeys,
  todoRuleKeys,
  type ThresholdKey,
  type Thresholds,
} from "./home-rules";
import { envOperators, may, operatorScope, type Operator } from "./service";
import { sportFigures } from "./sports";

/**
 * Hub, step 6 (09/12/2026): the home page (docs/HUB-PLATEFORME.md §3, « Accueil »).
 *
 * Six tiles that each lead to their screen, the alert thresholds that turn a
 * tile orange, who takes a line of « À faire aujourd'hui » and until when it
 * waits, and « Ce qui s'est passé », the news of the last 30 days. The lines of
 * « À faire » are still computed by their rules: only their planning is kept.
 */
const n = async (c: PoolClient, sql: string, params: unknown[] = []) =>
  Number((await c.query(sql, params)).rows[0].n ?? 0);
const presidentRoles = "('club_president','federation_president')";

/** A tile leads to its screen only for an operator who may open that screen. */
export const tileScreens = {
  organizations: "organizations",
  players: "organizations",
  registrations: "requests",
  payments: "billing",
  mails: "supervision",
  incidents: "supervision",
} as const;
export type TileKey = keyof typeof tileScreens;

/** The operator may plan the lines when they may change at least one page (a reader only reads). */
export const canPlan = (o: Pick<Operator, "access">) =>
  Object.values(o.access).some((l) => l === "write");

export async function readThresholds(c: PoolClient): Promise<Thresholds> {
  const out = { ...defaultThresholds };
  for (const r of (await c.query("SELECT key,value FROM hub_threshold"))
    .rows as { key: ThresholdKey; value: number }[])
    out[r.key] = r.value;
  return out;
}

/** The people a line can go to: the operators of the table and those named by PFM_OPERATOR_EMAILS. */
async function assignable(c: PoolClient) {
  return (
    await c.query(
      `SELECT u.id,u.name FROM "user" u WHERE u.active AND (EXISTS(SELECT 1 FROM platform_operator o WHERE o.user_id=u.id AND o.revoked_at IS NULL) OR lower(u.email)=ANY($1::text[])) ORDER BY u.name`,
      [envOperators()],
    )
  ).rows as { id: string; name: string }[];
}

async function tiles(db: Pool, c: PoolClient) {
  const jobs = await jobStates(db);
  const jobsLate = jobs.filter((j) => j.late).length,
    mailsOverdue = await overdueMails(db);
  return {
    organizations: {
      clubs: await n(
        c,
        "SELECT count(*)::int AS n FROM organization WHERE kind='club'",
      ),
      federations: await n(
        c,
        "SELECT count(*)::int AS n FROM organization WHERE kind='federation'",
      ),
      newThisMonth: await n(
        c,
        "SELECT count(*)::int AS n FROM organization WHERE created_at>=date_trunc('month',now())",
      ),
    },
    players: {
      active: await n(
        c,
        "SELECT count(*)::int AS n FROM club_person WHERE status='active' AND 'player'=ANY(directory_roles)",
      ),
    },
    registrations: {
      month: await n(
        c,
        "SELECT count(*)::int AS n FROM registration_application WHERE submitted_at>=date_trunc('month',now())",
      ),
      accepted: await n(
        c,
        "SELECT count(*)::int AS n FROM registration_application WHERE status='accepted' AND decided_at>=date_trunc('month',now())",
      ),
      requestsWaiting: await n(
        c,
        "SELECT count(*)::int AS n FROM club_request WHERE state='pending'",
      ),
    },
    payments: {
      invoicesLate: await n(
        c,
        "SELECT count(*)::int AS n FROM billing_invoice WHERE state='sent' AND due_on<CURRENT_DATE",
      ),
      invoicesLateCents: await n(
        c,
        "SELECT COALESCE(sum(amount_cents),0)::bigint AS n FROM billing_invoice WHERE state='sent' AND due_on<CURRENT_DATE",
      ),
      // The clubs' own dues: a count only. The hub has no business with a family's amount.
      duesLate: await n(
        c,
        `SELECT count(*)::int AS n FROM dues_receivable d WHERE d.status='open'
           AND (SELECT COALESCE(sum(i.amount_cents),0) FROM dues_installment i WHERE i.receivable_id=d.id AND i.due_on<CURRENT_DATE)
             > (SELECT COALESCE(sum(t.amount_cents),0) FROM finance_transaction t WHERE t.receivable_id=d.id AND t.cancelled_at IS NULL AND t.direction='in')`,
      ),
    },
    mails: {
      sent7: await n(
        c,
        "SELECT count(*)::int AS n FROM mail_job WHERE created_at>now()-interval '7 days' AND state IN ('sent','local')",
      ),
      failed7: await n(
        c,
        "SELECT count(*)::int AS n FROM mail_job WHERE created_at>now()-interval '7 days' AND state='failed'",
      ),
    },
    incidents: {
      jobsLate,
      mailsOverdue,
      total: jobsLate + (mailsOverdue > 0 ? 1 : 0),
    },
    ticketsWaiting24: await n(
      c,
      "SELECT count(*)::int AS n FROM support_ticket WHERE state='open' AND last_message_at<now()-interval '24 hours'",
    ),
  };
}

export type NewsItem = {
  kind: "organization" | "president" | "paid" | "ticket" | "borrow";
  at: string;
  organizationId: string | null;
  organization: string | null;
  ref: string | null;
};
/** The last 30 days, newest first; a kind the operator may not open is left out. */
async function news(c: PoolClient, o: Operator): Promise<NewsItem[]> {
  const parts: string[] = [];
  if (may(o, "organizations")) {
    parts.push(
      "SELECT 'organization' AS kind,o.created_at AS at,o.id AS organization_id,o.name AS organization,NULL::text AS ref FROM organization o WHERE o.created_at>now()-interval '30 days'",
    );
    parts.push(
      `SELECT 'president',r.created_at,o.id,o.name,NULL FROM role_assignment r JOIN organization o ON o.id=r.organization_id WHERE r.role IN ${presidentRoles} AND r.revoked_at IS NULL AND r.created_at>now()-interval '30 days'`,
    );
    parts.push(
      "SELECT 'borrow',b.started_at,o.id,o.name,u.name FROM platform_borrow b JOIN organization o ON o.id=b.organization_id JOIN \"user\" u ON u.id=b.operator_id WHERE b.started_at>now()-interval '30 days'",
    );
  }
  if (may(o, "billing"))
    parts.push(
      "SELECT 'paid',i.paid_on::timestamptz,o.id,o.name,i.number FROM billing_invoice i JOIN organization o ON o.id=i.organization_id WHERE i.state='paid' AND i.paid_on>CURRENT_DATE-30",
    );
  // A ticket shows its organisation, never its subject: the subject is the person's own words.
  if (may(o, "support"))
    parts.push(
      "SELECT 'ticket',t.created_at,o.id,o.name,t.id::text FROM support_ticket t LEFT JOIN organization o ON o.id=t.organization_id WHERE t.created_at>now()-interval '30 days'",
    );
  if (!parts.length) return [];
  return (
    (
      await c.query(
        `SELECT * FROM (${parts.join(" UNION ALL ")}) x ORDER BY at DESC LIMIT 40`,
      )
    ).rows as {
      kind: NewsItem["kind"];
      at: Date;
      organization_id: string | null;
      organization: string | null;
      ref: string | null;
    }[]
  ).map((r) => ({
    kind: r.kind,
    at: new Date(r.at).toISOString(),
    organizationId: r.organization_id,
    organization: r.organization,
    ref: r.ref,
  }));
}

/** What the home page adds to the console's figures. */
export async function homeExtras(db: Pool, c: PoolClient, o: Operator) {
  const today = (
    (
      await c.query(
        "SELECT ((now() AT TIME ZONE 'Europe/Brussels')::date)::text AS d",
      )
    ).rows[0] as { d: string }
  ).d;
  const screens = Object.fromEntries(
    Object.entries(tileScreens).map(([k, page]) => [k, may(o, page)]),
  ) as Record<TileKey, boolean>;
  return {
    today,
    me: o.userId,
    home: await tiles(db, c),
    screens,
    thresholds: await readThresholds(c),
    canThresholds: o.role === "owner",
    canPlan: canPlan(o),
    assignees: await assignable(c),
    todoStates: (
      await c.query(
        'SELECT s.rule_key AS key,s.assigned_to AS "assignedTo",u.name AS "assignedName",s.snoozed_until::text AS "snoozedUntil" FROM hub_todo_state s LEFT JOIN "user" u ON u.id=s.assigned_to',
      )
    ).rows as {
      key: string;
      assignedTo: string | null;
      assignedName: string | null;
      snoozedUntil: string | null;
    }[],
    news: await news(c, o),
    // Multi-sport, step 8d: the same figures per sport.
    bySport: await sportFigures(c),
    // « Visiter la démo » (09/12/2026): the organisations marked « démo », opened read only in one click.
    demo: {
      canVisit: may(o, "organizations", "write") && (o.role === "owner" || o.role === "support"),
      organizations: (await c.query("SELECT id,name,kind FROM organization WHERE is_demo ORDER BY kind DESC,name LIMIT 12")).rows as { id: string; name: string; kind: "club" | "federation" }[],
    },
  };
}

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const count = z.number().int().min(0).max(100000);
export const homeCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("todo"),
    key: z.enum(todoRuleKeys),
    assignedTo: z.string().min(1).max(100).nullable(),
    snoozedUntil: day.nullable(),
  }),
  z.object({
    action: z.literal("thresholds"),
    values: z.object({
      invoicesLate: count,
      duesLate: count,
      mailsFailed7: count,
      incidents: count,
      ticketsWaiting24: count,
      requestsWaiting: count,
    }),
  }),
]);
export type HomeCommand = z.infer<typeof homeCommand>;

export async function homeExecute(db: Pool, p: Principal, input: HomeCommand) {
  return operatorScope(db, p, async (c, o) => {
    if (input.action === "thresholds") {
      // A threshold decides what every operator sees in orange: the owners set it.
      if (o.role !== "owner") throw new AccessError("FORBIDDEN");
      for (const k of thresholdKeys)
        await c.query(
          "INSERT INTO hub_threshold(key,value,updated_by) VALUES($1,$2,$3) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value,updated_by=EXCLUDED.updated_by,updated_at=now()",
          [k, input.values[k], o.userId],
        );
      await c.query(
        "INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'home.thresholds',$2)",
        [o.userId, JSON.stringify(input.values)],
      );
      return { ok: true };
    }
    if (!canPlan(o)) throw new AccessError("FORBIDDEN");
    if (
      input.assignedTo &&
      !(await assignable(c)).some((a) => a.id === input.assignedTo)
    )
      throw new AccessError("TODO_ASSIGNEE", 422);
    if (input.snoozedUntil) {
      const today = (
        (
          await c.query(
            "SELECT ((now() AT TIME ZONE 'Europe/Brussels')::date)::text AS d",
          )
        ).rows[0] as { d: string }
      ).d;
      if (!snoozeAllowed(today, input.snoozedUntil))
        throw new AccessError("SNOOZE_RANGE", 422);
    }
    if (!input.assignedTo && !input.snoozedUntil)
      await c.query("DELETE FROM hub_todo_state WHERE rule_key=$1", [
        input.key,
      ]);
    else
      await c.query(
        "INSERT INTO hub_todo_state(rule_key,assigned_to,snoozed_until,updated_by) VALUES($1,$2,$3,$4) ON CONFLICT (rule_key) DO UPDATE SET assigned_to=EXCLUDED.assigned_to,snoozed_until=EXCLUDED.snoozed_until,updated_by=EXCLUDED.updated_by,updated_at=now()",
        [input.key, input.assignedTo, input.snoozedUntil, o.userId],
      );
    return { ok: true };
  });
}
