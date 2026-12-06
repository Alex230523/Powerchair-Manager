import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { accountsBook, accountsExecute, accountsView } from "../../src/domains/accounts/service";
import { bookSheet } from "../../src/domains/accounts/book-export";
import { bookCopy } from "../../src/components/book-copy";
import { accountsCopy } from "../../src/components/accounts-copy";
import { financeGuard } from "../../src/lib/finance-guard";

/** Finances aux normes ASBL, étape 1 : livre numéroté, sans effacement, périodes clôturées figées. */
const schema = "asblbook_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let clubA: string, clubB: string, president: Principal, presidentB: Principal, reader: Principal;
const lastYear = String(new Date().getUTCFullYear() - 1);
const y = (md: string) => `${lastYear}-${md}`;

async function actor(org: string, role: string, grants: string[] = []) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)', [userId, "Test " + role, userId + "@example.test"]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [org, userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role,grants) VALUES($1,$2,$3,$4) RETURNING id", [org, userId, role, grants])).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const tx = async (org: string, user: string, day: string, direction: string, cents: number, method = "transfer") =>
  (
    await db.query(
      "INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,created_by) VALUES($1,$2,'Opération',$3,'dues',$4,$5,$6) RETURNING id,entry_no",
      [org, day, direction, cents, method, user],
    )
  ).rows[0] as { id: string; entry_no: number };

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (await db.query("INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id")).rows[0].id;
  clubB = (await db.query("INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id")).rows[0].id;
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

it("numbers each club's operations without gap and never erases one", async () => {
  const a1 = await tx(clubA, president.userId, y("01-10"), "in", 10000);
  const b1 = await tx(clubB, presidentB.userId, y("01-10"), "in", 20000);
  const a2 = await tx(clubA, president.userId, y("01-05"), "out", 3000, "cash");
  expect([a1.entry_no, a2.entry_no, b1.entry_no]).toEqual([1, 2, 1]);
  const refused = await db.query("DELETE FROM finance_transaction WHERE id=$1", [a1.id]).catch((e) => e);
  expect(financeGuard(refused)).toBe("OPERATION_FIXED");
  expect(financeGuard(await db.query("UPDATE finance_transaction SET entry_no=99 WHERE id=$1", [a2.id]).catch((e) => e))).toBe("OPERATION_FIXED");
});

it("closes a period: nothing dated in it is added, changed, cancelled or loses its receipt", async () => {
  const late = await tx(clubA, president.userId, y("02-20"), "out", 4500);
  await db.query("INSERT INTO finance_receipt(organization_id,transaction_id,filename,media_type,content,uploaded_by) VALUES($1,$2,'ticket.pdf','application/pdf',$3,$4)", [clubA, late.id, Buffer.from("%PDF"), president.userId]);
  // Only money managers close; a reader sees the state.
  await expect(accountsExecute(db, reader, { action: "closePeriod", until: y("02-28") }, clubA)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(accountsExecute(db, president, { action: "closePeriod", until: "2999-01-01" }, clubA)).rejects.toMatchObject({ code: "LOCK_IN_FUTURE" });
  await accountsExecute(db, president, { action: "closePeriod", until: y("02-28") }, clubA);
  expect((await accountsView(db, reader, y("01-01"))).lock.until).toBe(y("02-28"));
  // Added, changed, cancelled, receipt removed: refused by the database itself, whatever the module.
  expect(financeGuard(await tx(clubA, president.userId, y("02-01"), "in", 100).catch((e) => e))).toBe("PERIOD_CLOSED");
  expect(financeGuard(await db.query("UPDATE finance_transaction SET amount_cents=1 WHERE id=$1", [late.id]).catch((e) => e))).toBe("PERIOD_CLOSED");
  expect(financeGuard(await db.query("UPDATE finance_transaction SET occurred_on=$2 WHERE id=$1", [late.id, y("03-10")]).catch((e) => e))).toBe("PERIOD_CLOSED");
  expect(financeGuard(await db.query("UPDATE finance_transaction SET cancelled_at=now(),cancel_reason='Erreur de saisie' WHERE id=$1", [late.id]).catch((e) => e))).toBe("PERIOD_CLOSED");
  expect(financeGuard(await db.query("UPDATE finance_receipt SET removed_at=now() WHERE transaction_id=$1", [late.id]).catch((e) => e))).toBe("PERIOD_CLOSED");
  // Moving an open operation into the closed period is refused too.
  const open = await tx(clubA, president.userId, y("03-05"), "in", 700);
  expect(financeGuard(await db.query("UPDATE finance_transaction SET occurred_on=$2 WHERE id=$1", [open.id, y("02-10")]).catch((e) => e))).toBe("PERIOD_CLOSED");
  // Analysis links still tidy up, and a receipt can still be added.
  await db.query("UPDATE finance_transaction SET team_id=NULL WHERE id=$1", [late.id]);
  await db.query("INSERT INTO finance_receipt(organization_id,transaction_id,filename,media_type,content,uploaded_by) VALUES($1,$2,'facture.pdf','application/pdf',$3,$4)", [clubA, late.id, Buffer.from("%PDF"), president.userId]);
  // The other club is not closed.
  await tx(clubB, presidentB.userId, y("02-01"), "in", 100);
});

it("reopens only with a reason, keeps the history and never before an approved year", async () => {
  await expect(accountsExecute(db, president, { action: "closePeriod", until: y("01-31") }, clubA)).rejects.toMatchObject({ code: "INVALID_INPUT" });
  await accountsExecute(db, president, { action: "reopenPeriod", until: y("01-31"), reason: "Ticket de février mal daté" }, clubA);
  await tx(clubA, president.userId, y("02-15"), "in", 1200);
  await accountsExecute(db, president, { action: "closePeriod", until: y("12-31") }, clubA);
  let v = await accountsView(db, president, y("01-01"));
  expect(v.lock.history.map((h) => [h.action, h.previous_until, h.locked_until])).toEqual([
    ["close", y("01-31"), y("12-31")],
    ["reopen", y("02-28"), y("01-31")],
    ["close", null, y("02-28")],
  ]);
  expect(v.controls.closed).toBe("ok");
  // The assembly approves the year: going back before its end waits for a new version of the accounts.
  await accountsExecute(db, president, { action: "verify", yearStart: y("01-01"), name: "Claire Trésorière", on: `${Number(lastYear) + 1}-02-01` }, clubA);
  await accountsExecute(db, president, { action: "approve", yearStart: y("01-01"), on: `${Number(lastYear) + 1}-03-01` }, clubA);
  await expect(accountsExecute(db, president, { action: "reopenPeriod", until: null, reason: "Tout rouvrir pour voir" }, clubA)).rejects.toMatchObject({ code: "LOCK_BEFORE_APPROVED" });
  await accountsExecute(db, president, { action: "reopen", yearStart: y("01-01") }, clubA);
  await accountsExecute(db, president, { action: "reopenPeriod", until: null, reason: "Correction après l'AG, version 2" }, clubA);
  v = await accountsView(db, president, y("01-01"));
  expect([v.lock.until, v.lock.approvedThrough]).toEqual([null, null]);
  const audit = (await db.query("SELECT action FROM audit_log WHERE organization_id=$1 AND action LIKE 'finance.%' ORDER BY created_at", [clubA])).rows.map((r) => r.action);
  expect(audit).toEqual(["finance.close", "finance.reopen", "finance.close", "finance.reopen"]);
});

it("writes the book: every operation numbered, cancelled ones kept, bank and cash apart", async () => {
  const wrong = await tx(clubA, president.userId, y("04-01"), "in", 99900);
  await db.query("UPDATE finance_transaction SET cancelled_at=now(),cancel_reason='Saisie en double' WHERE id=$1", [wrong.id]);
  await tx(clubA, president.userId, `${Number(lastYear) - 1}-12-01`, "in", 5000, "cash");
  const b = await accountsBook(db, president, y("01-01"));
  expect(b.rows.map((r) => r.entry_no)).toEqual([...b.rows.map((r) => r.entry_no)].sort((p, q) => {
    const rp = b.rows.find((r) => r.entry_no === p)!, rq = b.rows.find((r) => r.entry_no === q)!;
    return rp.occurred_on.localeCompare(rq.occurred_on) || p - q;
  }));
  expect(b.rows.some((r) => r.cancelled_at && r.amount_cents === 99900)).toBe(true);
  expect(b.opening).toEqual({ bank: 0, cash: 5000, other: 0 });
  expect(b.expenses.cash).toBe(3000);
  expect(b.income.bank).toBe(10000 + 700 + 1200);
  expect(b.missingReceipts).toBe(1);
  expect(JSON.stringify(b)).not.toContain("20000");
  const sheet = bookSheet(b, bookCopy.fr, accountsCopy.fr);
  const cancelled = sheet.find((r) => r[r.length - 1] === "Annulée : Saisie en double");
  expect(cancelled).toBeDefined();
  expect(cancelled).toContain("(999)");
  expect(sheet.find((r) => r[2] === "Solde de clôture")?.slice(6, 9)).toEqual([b.closing.bank / 100, b.closing.cash / 100, 0]);
});
