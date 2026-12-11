import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import {
  groupSalesExecute,
  groupSalesView,
  teamSalesView,
} from "../../src/domains/group-sales/service";

/**
 * Finances aux normes ASBL, étape 7 : une vente groupée confie son stock aux
 * équipes ou aux personnes ; chaque versement devient une recette numérotée
 * du livre, qu'annuler le retour annule aussi ; le reste dû se recalcule.
 */
const schema = "asblsales_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let club: string,
  other: string,
  president: Principal,
  presidentB: Principal,
  coach: Principal,
  team: string,
  person: string;

async function actor(org: string, role: string, grants: string[] = []) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)',
    [userId, "Test " + role, userId + "@example.test"],
  );
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query(
    'INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [sessionId, userId, randomUUID()],
  );
  await db.query(
    "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
    [org, userId],
  );
  const mandateId = (
    await db.query(
      "INSERT INTO role_assignment(organization_id,user_id,role,grants) VALUES($1,$2,$3,$4) RETURNING id",
      [org, userId, role, grants],
    )
  ).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const run = (p: Principal, cmd: Record<string, unknown>, org = club) =>
  groupSalesExecute(db, p, cmd as never, org) as Promise<{ id: string }>;
const today = new Date().toISOString().slice(0, 10);

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id",
    )
  ).rows[0].id;
  other = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id",
    )
  ).rows[0].id;
  president = await actor(club, "club_president");
  presidentB = await actor(other, "club_president");
  coach = await actor(club, "coach");
  const season = (
    await db.query(
      "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
      [club],
    )
  ).rows[0].id;
  team = (
    await db.query(
      "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Équipe A') RETURNING id",
      [club, season],
    )
  ).rows[0].id;
  const pid = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id"))
    .rows[0].id;
  person = (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name) VALUES($1,$2,'Marie Dupont') RETURNING id",
      [club, pid],
    )
  ).rows[0].id;
}, 120000);
afterAll(async () => {
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await Promise.all([root.end(), db.end()]);
});

const saleCmd = {
  action: "sale",
  name: "Gaufres de Noël",
  itemLabel: "boîte",
  unitPriceCents: 700,
  unitCostCents: 300,
  totalQuantity: 60,
  supplierName: "",
  supplierInvoiceCents: null,
};

it("confie le stock, encaisse au livre et recalcule le reste dû", async () => {
  const sale = (await run(president, saleCmd)).id;
  const a = (
    await run(president, {
      action: "allocate",
      saleId: sale,
      teamId: team,
      personId: null,
      quantity: 40,
    })
  ).id;
  await run(president, {
    action: "allocate",
    saleId: sale,
    teamId: null,
    personId: person,
    quantity: 10,
  });
  await expect(
    run(president, {
      action: "allocate",
      saleId: sale,
      teamId: team,
      personId: null,
      quantity: 11,
    }),
  ).rejects.toMatchObject({ code: "STOCK_TOO_SMALL" });

  const r = (
    await run(president, {
      action: "return",
      allocationId: a,
      returnedQuantity: 5,
      paidCents: 14000,
      method: "cash",
      occurredOn: today,
      note: "",
    })
  ).id;
  const entry = (
    await db.query(
      "SELECT direction,category,method,amount_cents,auto_source,label,entry_no FROM finance_transaction WHERE auto_ref=$1",
      [r],
    )
  ).rows[0];
  expect(entry).toMatchObject({
    direction: "in",
    category: "event",
    method: "cash",
    amount_cents: 14000,
    auto_source: "groupSale",
    label: "Gaufres de Noël — versement Équipe A",
  });
  expect(entry.entry_no).toBeGreaterThan(0);

  let v = (await groupSalesView(db, president)).sales.find(
    (s) => s.id === sale,
  )!;
  const part = v.allocations.find((x) => x.id === a)!;
  // (40 − 5) × 7 € − 140 € = 105 €
  expect(part.balance).toMatchObject({
    returned: 5,
    kept: 35,
    paidCents: 14000,
    owedCents: 10500,
  });
  expect(v.summary).toMatchObject({
    inStock: 15,
    allocated: 50,
    sold: 45,
    collectedCents: 14000,
    costCents: 18000,
    profitCents: -4000,
  });

  await expect(
    run(president, {
      action: "return",
      allocationId: a,
      returnedQuantity: 36,
      paidCents: 0,
      method: "cash",
      occurredOn: today,
      note: "",
    }),
  ).rejects.toMatchObject({ code: "RETURN_TOO_MANY" });
  await expect(
    run(president, { action: "delete", id: sale }),
  ).rejects.toMatchObject({ code: "SALE_HAS_PAYMENTS" });
  await expect(
    run(president, { ...saleCmd, id: sale, unitPriceCents: 800 }),
  ).rejects.toMatchObject({ code: "SALE_PRICE_FIXED" });

  await run(president, { action: "cancelReturn", id: r });
  const cancelled = (
    await db.query(
      "SELECT cancelled_at FROM finance_transaction WHERE auto_ref=$1",
      [r],
    )
  ).rows[0];
  expect(cancelled.cancelled_at).not.toBeNull();
  v = (await groupSalesView(db, president)).sales.find((s) => s.id === sale)!;
  expect(v.allocations.find((x) => x.id === a)!.balance.owedCents).toBe(28000);
  await expect(
    run(president, { action: "unallocate", id: a }),
  ).rejects.toMatchObject({ code: "ALLOCATION_HAS_RETURNS" });
});

it("refuse ce qui n'est pas à la trésorerie du club", async () => {
  const sale = (await run(president, { ...saleCmd, name: "Calendriers" })).id;
  await expect(
    run(coach, { action: "close", id: sale, closed: true }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(groupSalesView(db, coach)).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await expect(
    run(presidentB, { action: "close", id: sale, closed: true }, other),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect((await groupSalesView(db, presidentB)).sales).toEqual([]);
});

it("ne touche plus à une vente clôturée ni à une période close", async () => {
  const sale = (await run(president, { ...saleCmd, name: "Tombola" })).id;
  const a = (
    await run(president, {
      action: "allocate",
      saleId: sale,
      teamId: team,
      personId: null,
      quantity: 10,
    })
  ).id;
  await run(president, { action: "close", id: sale, closed: true });
  await expect(
    run(president, {
      action: "return",
      allocationId: a,
      returnedQuantity: 1,
      paidCents: 0,
      method: "cash",
      occurredOn: today,
      note: "",
    }),
  ).rejects.toMatchObject({ code: "SALE_CLOSED" });
  await run(president, { action: "close", id: sale, closed: false });
  await db.query(
    "UPDATE organization SET finance_locked_until=CURRENT_DATE-1 WHERE id=$1",
    [club],
  );
  await expect(
    run(president, {
      action: "return",
      allocationId: a,
      returnedQuantity: 0,
      paidCents: 700,
      method: "transfer",
      occurredOn: "2020-01-15",
      note: "",
    }),
  ).rejects.toMatchObject({ message: "FINANCE_PERIOD_CLOSED" });
  // Sans versement, un retour d'invendus n'écrit rien au livre : il passe.
  await run(president, {
    action: "return",
    allocationId: a,
    returnedQuantity: 2,
    paidCents: 0,
    method: "cash",
    occurredOn: "2020-01-15",
    note: "",
  });
  // Une vente sans versement se supprime.
  const empty = (await run(president, { ...saleCmd, name: "Essai" })).id;
  await run(president, { action: "delete", id: empty });
});

it("montre à l'entraîneur la part de son équipe, et à personne d'autre", async () => {
  const season = (
    await db.query("SELECT season_id FROM team WHERE id=$1", [team])
  ).rows[0].season_id;
  const otherTeam = (
    await db.query(
      "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Équipe B') RETURNING id",
      [club, season],
    )
  ).rows[0].id;
  const ownCoach = await actor(club, "coach");
  const profile = (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name) SELECT $1,id,'Coach A' FROM person WHERE user_id=$2 RETURNING id",
      [club, ownCoach.userId],
    )
  ).rows[0].id;
  await db.query(
    "INSERT INTO team_membership(organization_id,team_id,profile_id,role,starts_on) VALUES($1,$2,$3,'coach',CURRENT_DATE-10)",
    [club, team, profile],
  );
  const sale = (await run(president, { ...saleCmd, name: "Calendriers 2027" }))
    .id;
  const mine = (
    await run(president, {
      action: "allocate",
      saleId: sale,
      teamId: team,
      personId: null,
      quantity: 10,
    })
  ).id;
  await run(president, {
    action: "allocate",
    saleId: sale,
    teamId: otherTeam,
    personId: null,
    quantity: 5,
  });
  await run(president, {
    action: "return",
    allocationId: mine,
    returnedQuantity: 1,
    paidCents: 2100,
    method: "cash",
    occurredOn: today,
    note: "Note interne",
  });

  const seen = (await teamSalesView(db, ownCoach, team)).sales.find(
    (s) => s.id === sale,
  )!;
  expect(seen.parts).toHaveLength(1);
  // (10 − 1) × 7 € − 21 € = 42 €
  expect(seen.parts[0].balance.owedCents).toBe(4200);
  // Ni coût, ni bénéfice, ni remarque, ni auteur du retour.
  expect(JSON.stringify(seen)).not.toMatch(/Note interne|cost|profit|by_name/);
  expect((await teamSalesView(db, ownCoach, otherTeam)).sales).toEqual([]);
  expect((await teamSalesView(db, coach, team)).sales).toEqual([]);
  expect((await teamSalesView(db, presidentB, team)).sales).toEqual([]);
  expect(
    (await teamSalesView(db, president, otherTeam)).sales.find(
      (s) => s.id === sale,
    )!.parts[0].quantity,
  ).toBe(5);
});

it("rend sa connexion au pool sans transaction ouverte, même quand il ne montre rien", async () => {
  const one = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
    max: 1,
  });
  try {
    expect((await teamSalesView(one, coach, team)).sales).toEqual([]);
    // Dans une transaction laissée ouverte, now() resterait figé au début de celle-ci.
    await new Promise((r) => setTimeout(r, 20));
    expect(
      (await one.query("SELECT now() = statement_timestamp() AS fresh")).rows[0]
        .fresh,
    ).toBe(true);
  } finally {
    await one.end();
  }
});
