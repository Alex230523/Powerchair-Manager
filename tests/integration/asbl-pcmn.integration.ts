import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import {
  accountsExecute,
  accountsJournal,
  accountsView,
} from "../../src/domains/accounts/service";
import { balanced } from "../../src/domains/accounts/pcmn";

/** Finances aux normes ASBL, étape 4 : écritures en partie double sur le PCMN, comptes modifiables par club. */
const schema = "asblpcmn_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let clubA: string,
  clubB: string,
  president: Principal,
  presidentB: Principal,
  reader: Principal;
const lastYear = String(new Date().getUTCFullYear() - 1);
const y = (md: string) => `${lastYear}-${md}`;

async function actor(org: string, role: string, grants: string[] = []) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)',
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
      "INSERT INTO role_assignment(organization_id,user_id,role,grants) VALUES($1,$2,$3,$4) RETURNING id",
      [org, userId, role, grants],
    )
  ).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const tx = async (
  org: string,
  user: string,
  day: string,
  direction: string,
  cents: number,
  method = "transfer",
  category = "dues",
) =>
  (
    await db.query(
      "INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,created_by) VALUES($1,$2,'Opération',$3,$7,$4,$5,$6) RETURNING id,entry_no",
      [org, day, direction, cents, method, user, category],
    )
  ).rows[0] as { id: string; entry_no: number };

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id",
    )
  ).rows[0].id;
  clubB = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id",
    )
  ).rows[0].id;
  president = await actor(clubA, "club_president");
  presidentB = await actor(clubB, "club_president");
  reader = await actor(clubA, "coach", ["dues.read"]);
});
beforeEach(() => {
  vi.stubEnv("PFM_MFA_SUSPENDED", "false");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("turns each operation into a balanced entry, leaves cancelled ones out and keeps clubs apart", async () => {
  const dues = await tx(clubA, president.userId, y("02-01"), "in", 12000);
  await tx(clubA, president.userId, y("02-02"), "out", 4550, "cash", "venue");
  const wrong = await tx(clubA, president.userId, y("02-03"), "in", 99900);
  await db.query(
    "UPDATE finance_transaction SET cancelled_at=now(),cancel_reason='Saisie en double' WHERE id=$1",
    [wrong.id],
  );
  await tx(clubB, presidentB.userId, y("02-01"), "in", 77700);

  const j = await accountsJournal(db, reader, y("01-01"));
  expect(j.lines).toHaveLength(4);
  expect(balanced(j.lines)).toBe(true);
  expect(
    j.lines.some(
      (l) => l.debit === 99900 || l.credit === 99900 || l.debit === 77700,
    ),
  ).toBe(false);
  expect(
    j.lines
      .filter((l) => l.piece === dues.entry_no)
      .map((l) => [l.account, l.debit, l.credit]),
  ).toEqual([
    ["550000", 12000, 0],
    ["730000", 0, 12000],
  ]);
  expect(
    j.lines
      .filter((l) => l.piece !== dues.entry_no)
      .map((l) => [l.account, l.debit, l.credit]),
  ).toEqual([
    ["610000", 4550, 0],
    ["570000", 0, 4550],
  ]);
});

it("lets the club change an account, only for itself, and go back to the proposal", async () => {
  await expect(
    accountsExecute(
      db,
      reader,
      { action: "pcmn", key: "in:dues", account: "732000" },
      clubA,
    ),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    accountsExecute(
      db,
      president,
      { action: "pcmn", key: "in:nothing", account: "732000" },
      clubA,
    ),
  ).rejects.toMatchObject({ code: "INVALID_INPUT" });
  await accountsExecute(
    db,
    president,
    { action: "pcmn", key: "in:dues", account: "732000" },
    clubA,
  );

  const row = (await accountsView(db, president, y("01-01"))).pcmn.find(
    (r) => r.key === "in:dues",
  );
  expect(row).toMatchObject({
    account: "732000",
    custom: true,
    proposed: "730000",
  });
  expect(
    (await accountsJournal(db, president, y("01-01"))).lines.some(
      (l) => l.account === "732000",
    ),
  ).toBe(true);
  expect(
    (await accountsJournal(db, presidentB, y("01-01"))).lines.some(
      (l) => l.account === "732000",
    ),
  ).toBe(false);
  expect(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM audit_log WHERE organization_id=$1 AND action='accounts.pcmn'",
        [clubA],
      )
    ).rows[0].n,
  ).toBe(1);

  await accountsExecute(
    db,
    president,
    { action: "pcmn", key: "in:dues", account: null },
    clubA,
  );
  expect(
    (await accountsView(db, president, y("01-01"))).pcmn.find(
      (r) => r.key === "in:dues",
    ),
  ).toMatchObject({ account: "730000", custom: false });
});
