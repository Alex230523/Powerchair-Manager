import type { Pool } from "pg";
import type { Principal } from "../access/service";
import { brusselsToday } from "../people/service";
import { may, operatorScope } from "../console/service";
import { ageBucket, daysLate, nextReminderOn } from "./schema";
import { discountRows } from "./service";

/**
 * Hub, step 8 (09/12/2026): « Argent » (docs/HUB-PLATEFORME.md §3).
 * - « Impayés »: every late invoice of the platform, by organisation, with its
 *   age, its reminders and the next one; the totals by age;
 * - « Remises et essais »: the trials running, the solidarity rates, and who
 *   took each discount code.
 * The money of the clubs (the families' dues) never comes here: the hub only
 * reads the platform's own invoices.
 */
export type UnpaidInvoice = {
  id: string;
  number: string;
  amount_cents: number;
  due_on: string;
  days_late: number;
  reminders: number;
  next_reminder_on: string | null;
  pay_url: string;
};
export type UnpaidOrganization = {
  id: string;
  name: string;
  kind: string;
  country: string;
  suspended: boolean;
  total_cents: number;
  oldest_days: number;
  invoices: UnpaidInvoice[];
};

export async function unpaidView(db: Pool, p: Principal) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const today = brusselsToday();
      const rows = (
        await c.query(
          `SELECT i.id,i.number,i.amount_cents,i.due_on::text AS due_on,i.reminders,i.pay_url,o.id AS organization_id,o.name,o.kind,COALESCE(o.country_code,'') AS country,(o.suspended_at IS NOT NULL) AS suspended
             FROM billing_invoice i JOIN organization o ON o.id=i.organization_id
            WHERE i.state='sent' AND i.due_on<$1::date ORDER BY i.due_on,i.number`,
          [today],
        )
      ).rows as {
        id: string;
        number: string;
        amount_cents: number;
        due_on: string;
        reminders: number;
        pay_url: string;
        organization_id: string;
        name: string;
        kind: string;
        country: string;
        suspended: boolean;
      }[];
      const byOrg = new Map<string, UnpaidOrganization>();
      const buckets = { d30: 0, d60: 0, older: 0 };
      for (const r of rows) {
        const days = daysLate(r.due_on, today);
        buckets[ageBucket(days)] += r.amount_cents;
        const org = byOrg.get(r.organization_id) ?? {
          id: r.organization_id,
          name: r.name,
          kind: r.kind,
          country: r.country,
          suspended: r.suspended,
          total_cents: 0,
          oldest_days: 0,
          invoices: [],
        };
        org.total_cents += r.amount_cents;
        org.oldest_days = Math.max(org.oldest_days, days);
        org.invoices.push({
          id: r.id,
          number: r.number,
          amount_cents: r.amount_cents,
          due_on: r.due_on,
          days_late: days,
          reminders: r.reminders,
          next_reminder_on: nextReminderOn(r.due_on, r.reminders),
          pay_url: r.pay_url,
        });
        byOrg.set(r.organization_id, org);
      }
      // The oldest debt first: it is the one that needs a call.
      const organizations = [...byOrg.values()].sort(
        (a, b) =>
          b.oldest_days - a.oldest_days || b.total_cents - a.total_cents,
      );
      return {
        today,
        organizations,
        buckets,
        total: buckets.d30 + buckets.d60 + buckets.older,
        canBill: may(o, "billing", "write"),
      };
    },
    "billing",
  );
}

export async function discountsView(db: Pool, p: Principal) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const today = brusselsToday();
      const trials = (
        await c.query(
          `SELECT s.id,o.id AS organization_id,o.name,p.name AS plan,s.trial_ends_on::text AS trial_ends_on,s.auto_invoice,($1::date-s.trial_ends_on) AS days_past
             FROM billing_subscription s JOIN organization o ON o.id=s.organization_id JOIN billing_plan p ON p.id=s.plan_id
            WHERE s.ended_on IS NULL AND s.trial_ends_on IS NOT NULL
              AND NOT EXISTS (SELECT 1 FROM billing_invoice i WHERE i.subscription_id=s.id AND i.state<>'cancelled')
            ORDER BY s.trial_ends_on`,
          [today],
        )
      ).rows as {
        id: string;
        organization_id: string;
        name: string;
        plan: string;
        trial_ends_on: string;
        auto_invoice: boolean;
        days_past: number;
      }[];
      const solidarity = (
        await c.query(
          `SELECT b.id,o.id AS organization_id,o.name,b.percent,b.reason,b.starts_on::text AS starts_on,b.ends_on::text AS ends_on,u.name AS created_by,b.created_at,b.stopped_at,
                  (b.stopped_at IS NULL AND b.ends_on>=$1::date) AS running
             FROM billing_solidarity b JOIN organization o ON o.id=b.organization_id JOIN "user" u ON u.id=b.created_by
            ORDER BY (b.stopped_at IS NULL AND b.ends_on>=$1::date) DESC,b.created_at DESC LIMIT 100`,
          [today],
        )
      ).rows as {
        id: string;
        organization_id: string;
        name: string;
        percent: number;
        reason: string;
        starts_on: string;
        ends_on: string;
        created_by: string;
        created_at: string;
        stopped_at: string | null;
        running: boolean;
      }[];
      // Who took each code: the organisation, the person (none for a request or before step 8), the way.
      const uses = (
        await c.query(
          `SELECT x.discount_id,o.id AS organization_id,o.name AS organization,u.name AS person,x.via,x.used_at
             FROM billing_discount_use x JOIN organization o ON o.id=x.organization_id LEFT JOIN "user" u ON u.id=x.used_by
            ORDER BY x.used_at DESC LIMIT 500`,
        )
      ).rows as {
        discount_id: string;
        organization_id: string;
        organization: string;
        person: string | null;
        via: "club" | "hub" | "request" | "before";
        used_at: string;
      }[];
      const organizations = (
        await c.query(
          "SELECT id,name,kind FROM organization WHERE suspended_at IS NULL ORDER BY kind DESC,name LIMIT 500",
        )
      ).rows as { id: string; name: string; kind: string }[];
      return {
        today,
        trials,
        solidarity,
        uses,
        discounts: await discountRows(c),
        organizations,
        canBill: may(o, "billing", "write"),
      };
    },
    "billing",
  );
}
