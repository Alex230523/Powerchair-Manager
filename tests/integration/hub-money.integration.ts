import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import {
  billingExecute,
  clubDiscount,
  organizationBilling,
} from "../../src/domains/billing/service";
import { discountsView, unpaidView } from "../../src/domains/billing/hub-money";
import { brusselsToday } from "../../src/domains/people/service";
import { nextDay } from "../../src/domains/billing/service";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 8 (09/12/2026): « Argent ».
 * - who took a discount code, by the hub or by the club itself;
 * - the solidarity rate, on what the code left, shown to the club without its reason, one at a time;
 * - a trial moved with a reason, never after the first invoice;
 * - the late invoices by organisation, oldest first, with their age.
 */
const schema = "hubmoney_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let clubA: string,
  clubB: string,
  presidentA: Principal,
  presidentB: Principal,
  owner: Principal,
  finance: Principal,
  reader: Principal,
  plan: string,
  subA: string,
  subB: string;
const today = brusselsToday();

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
    [userId, name, `${userId}@example.test`],
  );
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query(
    'INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [sessionId, userId, randomUUID()],
  );
  return { userId, sessionId };
}
async function actor(org: string, role: string, name: string) {
  const p = await user(name);
  await db.query(
    "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
    [org, p.userId],
  );
  const mandateId = (
    await db.query(
      "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id",
      [org, p.userId, role],
    )
  ).rows[0].id;
  await execute(db, p, { action: "context", mandateId });
  return p;
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [
    p.userId,
    role,
  ]);
  await unlockHub(db);
  return p;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club Argent A','club') RETURNING id",
    )
  ).rows[0].id;
  clubB = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club Argent B','club') RETURNING id",
    )
  ).rows[0].id;
  presidentA = await actor(clubA, "club_president", "Présidente A");
  presidentB = await actor(clubB, "club_president", "Président B");
  owner = await operator("Olga Owner", "owner");
  finance = await operator("Fanny Finance", "finance");
  reader = await operator("Rita Lecture", "readonly");
  plan = (
    await billingExecute(db, owner, {
      action: "plan",
      id: null,
      code: "club-an",
      name: "Club, annuel",
      amountCents: 24000,
      period: "year",
      basis: "organization",
      active: true,
    })
  ).id!;
  subA = (
    await billingExecute(db, owner, {
      action: "subscribe",
      organizationId: clubA,
      planId: plan,
      startedOn: today,
      note: "",
    })
  ).id!;
  subB = (
    await billingExecute(db, owner, {
      action: "subscribe",
      organizationId: clubB,
      planId: plan,
      startedOn: today,
      note: "",
    })
  ).id!;
  // Club B runs like a club without a federation: a trial, then an invoice by itself.
  await db.query(
    "UPDATE billing_subscription SET trial_ends_on=$2::date+30,auto_invoice=true WHERE id=$1",
    [subB, today],
  );
  await billingExecute(db, owner, {
    action: "discount",
    id: null,
    code: "BIENVENUE-10",
    percent: 10,
    amountCents: null,
    cycles: 1,
    validUntil: null,
    maxUses: null,
    note: "",
    active: true,
  });
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("keeps who took a code: the hub for one club, the president for the other", async () => {
  await billingExecute(db, finance, {
    action: "applyDiscount",
    subscriptionId: subA,
    code: "BIENVENUE-10",
  });
  await clubDiscount(db, presidentB, "bienvenue-10");
  const v = await discountsView(db, reader);
  expect(v.canBill).toBe(false);
  expect(v.uses.map((u) => [u.organization, u.person, u.via]).sort()).toEqual([
    ["Club Argent A", "Fanny Finance", "hub"],
    ["Club Argent B", "Président B", "club"],
  ]);
  expect(v.discounts.find((d) => d.code === "BIENVENUE-10")?.uses).toBe(2);
});

it("grants a solidarity rate on what the code left, one at a time, and shows the club its rate without its reason", async () => {
  await expect(
    billingExecute(db, reader, {
      action: "solidarity",
      organizationId: clubA,
      percent: 50,
      startsOn: today,
      endsOn: "2099-12-31",
      reason: "Club en reconstruction",
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await billingExecute(db, owner, {
    action: "solidarity",
    organizationId: clubA,
    percent: 30,
    startsOn: today,
    endsOn: "2099-12-31",
    reason: "Premier essai",
  });
  await billingExecute(db, owner, {
    action: "solidarity",
    organizationId: clubA,
    percent: 50,
    startsOn: today,
    endsOn: "2099-12-31",
    reason: "Club en reconstruction",
  });
  const v = await discountsView(db, owner);
  expect(v.solidarity.filter((s) => s.running).map((s) => s.percent)).toEqual([
    50,
  ]);
  expect(v.solidarity).toHaveLength(2);
  const club = await organizationBilling(db, presidentA);
  expect(club.solidarity).toEqual({ percent: 50, ends_on: "2099-12-31" });
  expect(JSON.stringify(club)).not.toContain("reconstruction");
  // 240 €, the code takes 10 % (24 €), the rate half of the rest (108 €): 108 € to pay.
  const inv = (
    await billingExecute(db, owner, {
      action: "invoice",
      subscriptionId: subA,
      periodFrom: today,
      periodTo: nextDay(today, 364),
      dueDays: 30,
    })
  ).id!;
  const row = (
    await db.query(
      "SELECT amount_cents,discount_cents,solidarity_cents,label FROM billing_invoice WHERE id=$1",
      [inv],
    )
  ).rows[0];
  expect(row).toMatchObject({
    amount_cents: 10800,
    discount_cents: 2400,
    solidarity_cents: 10800,
  });
  expect(row.label).toContain("tarif solidaire 50 %");
  const running = v.solidarity.find((s) => s.running)!;
  await billingExecute(db, owner, {
    action: "solidarityStop",
    id: running.id,
    reason: "Club reparti",
  });
  expect((await organizationBilling(db, presidentA)).solidarity).toBeNull();
  const journal = (
    await db.query(
      "SELECT kind,reason FROM platform_action WHERE kind LIKE 'billing.solidarity%' ORDER BY created_at",
    )
  ).rows;
  expect(journal.map((j) => j.kind)).toEqual([
    "billing.solidarity",
    "billing.solidarity",
    "billing.solidarity.stop",
  ]);
  expect(journal[2].reason).toBe("Club reparti");
});

it("moves a trial with a reason, never into the past nor after the first invoice", async () => {
  await expect(
    billingExecute(db, owner, {
      action: "trial",
      subscriptionId: subB,
      endsOn: "2000-01-01",
      reason: "Erreur de date",
    }),
  ).rejects.toMatchObject({ code: "INVALID_PERIOD" });
  await billingExecute(db, owner, {
    action: "trial",
    subscriptionId: subB,
    endsOn: nextDay(today, 60),
    reason: "Saison reportée",
  });
  const v = await discountsView(db, owner);
  expect(
    v.trials.map((t) => [t.name, t.trial_ends_on, t.auto_invoice]),
  ).toEqual([["Club Argent B", nextDay(today, 60), true]]);
  expect(
    (
      await db.query(
        "SELECT reason FROM platform_action WHERE kind='billing.trial'",
      )
    ).rows[0].reason,
  ).toBe("Saison reportée");
  await expect(
    billingExecute(db, owner, {
      action: "trial",
      subscriptionId: subA,
      endsOn: nextDay(today, 10),
      reason: "Trop tard déjà",
    }),
  ).rejects.toMatchObject({ code: "TRIAL_INVOICED" });
});

it("lists the late invoices by organisation, oldest first, with their age and next reminder", async () => {
  const inv = (
    await db.query("SELECT id FROM billing_invoice WHERE subscription_id=$1", [
      subA,
    ])
  ).rows[0].id as string;
  await billingExecute(db, owner, { action: "send", id: inv });
  await db.query(
    "UPDATE billing_invoice SET issued_on=$2::date-70,due_on=$2::date-40 WHERE id=$1",
    [inv, today],
  );
  const v = await unpaidView(db, finance);
  expect(v.canBill).toBe(true);
  expect(v.organizations).toHaveLength(1);
  expect(v.organizations[0]).toMatchObject({
    name: "Club Argent A",
    total_cents: 10800,
    oldest_days: 40,
  });
  expect(v.organizations[0].invoices[0]).toMatchObject({
    days_late: 40,
    reminders: 0,
    next_reminder_on: nextDay(today, -37),
  });
  expect(v.buckets).toEqual({ d30: 0, d60: 10800, older: 0 });
  await billingExecute(db, finance, { action: "paid", id: inv, paidOn: today });
  expect((await unpaidView(db, reader)).organizations).toEqual([]);
});
