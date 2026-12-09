import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { bankExecute, bankView } from "../../src/domains/bank/service";
import { bankCommand } from "../../src/domains/bank/schema";

/**
 * Finances aux normes ASBL, étape 5 : le même virement lu deux fois (CSV puis
 * CODA, références de banque différentes) ou déjà saisi au livre est signalé ;
 * l'âge du dernier relevé lu est donné par compte.
 */
const schema = "asblbankchk_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let club: string,
  other: string,
  president: Principal,
  presidentB: Principal,
  current: string,
  savings: string;

async function actor(org: string, role: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
    [userId, "Test " + role, userId + "@example.test"],
  );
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
      "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id",
      [org, userId, role],
    )
  ).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const bank = (p: Principal, org: string, cmd: Record<string, unknown>) =>
  bankExecute(db, p, bankCommand.parse(cmd), org) as Promise<
    Record<string, unknown>
  >;
const line = (
  bookedOn: string,
  amountCents: number,
  communication: string,
  bankRef: string,
  counterparty = "DUPONT JEAN",
) => ({
  bookedOn,
  amountCents,
  counterparty,
  counterpartyIban: "",
  communication,
  bankRef,
});
const idOf = async (bankRef: string) =>
  (
    await db.query(
      "SELECT id FROM bank_line WHERE bank_ref=$1 AND organization_id=$2",
      [bankRef, club],
    )
  ).rows[0].id as string;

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
  current = (
    await bank(president, club, {
      action: "account",
      label: "Compte courant",
      iban: "BE68539007547034",
      forDues: true,
    })
  ).id as string;
  savings = (
    await bank(president, club, {
      action: "account",
      label: "Épargne",
      iban: "BE71096123456769",
      forDues: false,
    })
  ).id as string;
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("says no statement was read yet, then how old the last one is, per account", async () => {
  let v = await bankView(db, president);
  expect(v.freshness.map((f) => [f.accountId, f.days, f.stale])).toEqual(
    expect.arrayContaining([
      [current, null, true],
      [savings, null, true],
    ]),
  );
  await bank(president, club, {
    action: "import",
    accountId: current,
    format: "csv",
    lines: [line("2026-11-03", 12000, "Stage d'été Lucas", "CSV-1")],
  });
  v = await bankView(db, president);
  expect(v.freshness.find((f) => f.accountId === current)).toMatchObject({
    days: 0,
    stale: false,
    lastBooked: "2026-11-03",
  });
  expect(v.freshness.find((f) => f.accountId === savings)).toMatchObject({
    days: null,
    stale: true,
  });
  // Un import vieux de 40 jours : le compte est à mettre à jour.
  await db.query(
    "UPDATE bank_import SET imported_at=now()-interval '40 days' WHERE organization_id=$1",
    [club],
  );
  expect(
    (await bankView(db, president)).freshness.find(
      (f) => f.accountId === current,
    ),
  ).toMatchObject({ days: 40, stale: true });
});

it("flags the same transfer read through a second file, without removing anything", async () => {
  // Le CODA de la même période : la banque y écrit une autre référence, l'empreinte ne la reconnaît donc pas.
  const out = await bank(president, club, {
    action: "import",
    accountId: current,
    format: "coda",
    lines: [
      line("2026-11-03", 12000, "STAGE D ETE  LUCAS", "CODA-77", "J. DUPONT"),
      line("2026-11-03", 12000, "Stage d'été Emma", "CODA-78"),
    ],
  });
  expect(out).toMatchObject({ created: 2, duplicates: 0 });
  const v = await bankView(db, president);
  expect(v.twins[await idOf("CODA-77")]).toMatchObject({
    kind: "line",
    booked_on: "2026-11-03",
  });
  expect(v.twins[await idOf("CODA-78")]).toBeUndefined();
  // Ignorer le doublon le sort de la liste ; l'autre ligne ne pointe plus vers une ligne écartée.
  await bank(president, club, {
    action: "ignore",
    lineId: await idOf("CODA-77"),
    ignored: true,
  });
  const after = await bankView(db, president);
  expect(after.twins[await idOf("CSV-1")]).toBeUndefined();
  expect(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM bank_line WHERE organization_id=$1",
        [club],
      )
    ).rows[0].n,
  ).toBe(3);
});

it("flags a line whose operation was already written by hand in the book", async () => {
  await db.query(
    "INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,reference,created_by) VALUES($1,'2026-11-10','Sponsoring boulangerie','in','sponsor',50000,'transfer','+++090/9337/55493+++',$2)",
    [club, president.userId],
  );
  await bank(president, club, {
    action: "import",
    accountId: current,
    format: "csv",
    lines: [
      line("2026-11-10", 50000, "+++090/9337/55493+++", "CSV-9", "BOULANGERIE"),
    ],
  });
  const v = await bankView(db, president);
  expect(v.twins[await idOf("CSV-9")]).toMatchObject({
    kind: "ledger",
    label: "Sponsoring boulangerie",
  });
  // Un autre club ne voit ni les lignes ni les doublons.
  const b = await bankView(db, presidentB);
  expect(b.twins).toEqual({});
  expect(b.freshness).toEqual([]);
});
