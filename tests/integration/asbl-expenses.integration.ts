import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { accountsExecute } from "../../src/domains/accounts/service";
import { batchFile, claimantExecute, claimFile, claimsView, managerExecute, myClaims, submitClaim } from "../../src/domains/expenses/service";
import type { ClaimInput } from "../../src/domains/expenses/schema";
import { financeGuard } from "../../src/lib/finance-guard";

/** Finances aux normes ASBL, étape 2 : notes de frais, quatre yeux, virements groupés SEPA, dépense au livre. */
const schema = "asblexp_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let clubA: string, clubB: string, president: Principal, treasurer: Principal, coach: Principal, parent: Principal, presidentB: Principal, account: string;
const pdf = { name: "ticket.pdf", bytes: new TextEncoder().encode("%PDF-1.4 ticket") };
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const claim = (over: Partial<ClaimInput> = {}): ClaimInput => ({ kind: "actual", spentOn: today, label: "Carburant tournoi", category: "travel", amountCents: 4250, payeeName: "Zoé Lefèvre", payeeIban: "BE71096123456769", ...over });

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

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (await db.query("INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id")).rows[0].id;
  clubB = (await db.query("INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id")).rows[0].id;
  president = await actor(clubA, "club_president");
  treasurer = await actor(clubA, "coach", ["dues.manage"]);
  coach = await actor(clubA, "coach");
  parent = await actor(clubA, "guardian");
  presidentB = await actor(clubB, "club_president");
  account = (await db.query("INSERT INTO bank_account(organization_id,label,iban,holder) VALUES($1,'Compte courant','BE68539007547034','Club A ASBL') RETURNING id", [clubA])).rows[0].id;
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

it("lets anyone in the club claim with a receipt, and shows each person only their own claims", async () => {
  const { id } = await submitClaim(db, coach, claim(), pdf, clubA);
  await expect(submitClaim(db, parent, claim(), { name: "x.txt", bytes: new TextEncoder().encode("hello") }, clubA)).rejects.toMatchObject({ code: "RECEIPT_REQUIRED" });
  await expect(submitClaim(db, parent, claim({ spentOn: "2999-01-01" }), pdf, clubA)).rejects.toMatchObject({ code: "CLAIM_IN_FUTURE" });
  expect((await myClaims(db, coach)).claims.map((k) => k.id)).toEqual([id]);
  expect((await myClaims(db, parent)).claims).toEqual([]);
  // The IBAN given is offered again next time.
  expect((await myClaims(db, coach)).defaults.payeeIban).toBe("BE71096123456769");
  // The receipt: its author and the money managers; not another member, not another club.
  expect((await claimFile(db, coach, id)).filename).toBe("ticket.pdf");
  expect((await claimFile(db, treasurer, id)).filename).toBe("ticket.pdf");
  await expect(claimFile(db, parent, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(claimFile(db, presidentB, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  // The treasury's screen is for the money managers only.
  await expect(claimsView(db, coach)).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect((await claimsView(db, presidentB)).claims).toEqual([]);
  // Withdrawn by its author while waiting, and by nobody else.
  await expect(claimantExecute(db, parent, { action: "withdraw", id }, clubA)).rejects.toMatchObject({ code: "CLAIM_STATE" });
  const other = await submitClaim(db, parent, claim({ label: "Gâteaux" }), pdf, clubA);
  await claimantExecute(db, parent, { action: "withdraw", id: other.id }, clubA);
  expect((await myClaims(db, parent)).claims[0].status).toBe("withdrawn");
});

it("applies four eyes and the presidency's threshold, in the service and in the database", async () => {
  const own = await submitClaim(db, treasurer, claim({ amountCents: 1500 }), pdf, clubA);
  await expect(managerExecute(db, treasurer, { action: "approve", id: own.id, category: "travel", note: "" }, clubA)).rejects.toMatchObject({ code: "OWN_CLAIM" });
  expect((await claimsView(db, treasurer)).claims.find((k) => k.id === own.id)?.blocker).toBe("OWN_CLAIM");
  // Even written directly, the database refuses a claimant deciding his own claim.
  await expect(db.query("UPDATE expense_claim SET status='approved',decided_by=claimant_id,decided_at=now() WHERE id=$1", [own.id])).rejects.toMatchObject({ constraint: "expense_claim_four_eyes" });
  await managerExecute(db, president, { action: "approve", id: own.id, category: "travel", note: "" }, clubA);

  const big = await submitClaim(db, coach, claim({ amountCents: 30000, label: "Pneus" }), pdf, clubA);
  await expect(managerExecute(db, treasurer, { action: "approve", id: big.id, category: "equipment", note: "" }, clubA)).rejects.toMatchObject({ code: "CLAIM_THRESHOLD" });
  await expect(managerExecute(db, coach, { action: "approve", id: big.id, category: "equipment", note: "" }, clubA)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await managerExecute(db, president, { action: "approve", id: big.id, category: "equipment", note: "OK" }, clubA);
  // The presidency's own big claim goes to another money manager, or it could never be approved.
  const presidents = await submitClaim(db, president, claim({ amountCents: 50000, label: "Location salle" }), pdf, clubA);
  await managerExecute(db, treasurer, { action: "approve", id: presidents.id, category: "venue", note: "" }, clubA);
  // A refusal says why.
  const no = await submitClaim(db, parent, claim({ label: "Cadeau" }), pdf, clubA);
  await managerExecute(db, treasurer, { action: "reject", id: no.id, note: "Hors budget du club" }, clubA);
  expect((await myClaims(db, parent)).claims.find((k) => k.id === no.id)).toMatchObject({ status: "rejected", decision_note: "Hors budget du club" });
  await expect(managerExecute(db, treasurer, { action: "approve", id: no.id, category: "other", note: "" }, clubA)).rejects.toMatchObject({ code: "CLAIM_STATE" });
  // Only the presidency moves the threshold.
  await expect(managerExecute(db, treasurer, { action: "setThreshold", thresholdCents: 100000 }, clubA)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await managerExecute(db, president, { action: "setThreshold", thresholdCents: 25000 }, clubA);
  expect((await claimsView(db, treasurer)).thresholdCents).toBe(25000);
});

it("pays approved claims by one SEPA file, then writes each as a numbered expense with its receipt", async () => {
  const view = await claimsView(db, treasurer);
  const approved = view.claims.filter((k) => k.status === "approved");
  expect(approved.length).toBe(3);
  await expect(managerExecute(db, treasurer, { action: "createBatch", ids: approved.map((k) => k.id), bankAccountId: randomUUID(), executionDate: today }, clubA)).rejects.toMatchObject({
    code: "NO_BANK_ACCOUNT",
  });
  const { id: batchId } = await managerExecute(db, treasurer, { action: "createBatch", ids: approved.map((k) => k.id), bankAccountId: account, executionDate: today }, clubA);
  // A claim already in a batch cannot be put in a second one.
  await expect(managerExecute(db, treasurer, { action: "createBatch", ids: [approved[0].id], bankAccountId: account, executionDate: today }, clubA)).rejects.toMatchObject({ code: "CLAIM_STATE" });
  const file = await batchFile(db, treasurer, batchId);
  const total = approved.reduce((s, k) => s + k.amount_cents, 0);
  expect(file.xml).toContain("<NbOfTxs>3</NbOfTxs>");
  expect(file.xml).toContain(`<CtrlSum>${Math.floor(total / 100)}.${String(total % 100).padStart(2, "0")}</CtrlSum>`);
  expect(file.xml).toContain("<IBAN>BE68539007547034</IBAN>");
  expect(file.xml).toContain("<IBAN>BE71096123456769</IBAN>");
  await expect(batchFile(db, presidentB, batchId)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(batchFile(db, coach, batchId)).rejects.toMatchObject({ code: "FORBIDDEN" });

  // Cancelled, the claims come back to pay; batched again and paid.
  await managerExecute(db, treasurer, { action: "cancelBatch", batchId }, clubA);
  expect((await claimsView(db, treasurer)).claims.filter((k) => k.status === "approved")).toHaveLength(3);
  const again = await managerExecute(db, treasurer, { action: "createBatch", ids: approved.map((k) => k.id), bankAccountId: account, executionDate: today }, clubA);
  const paid = await managerExecute(db, treasurer, { action: "markPaid", batchId: again.id, paidOn: today }, clubA);
  expect(paid).toMatchObject({ count: 3 });
  const rows = (await db.query("SELECT t.entry_no,t.direction,t.category,t.amount_cents,t.auto_source,(SELECT count(*)::int FROM finance_receipt r WHERE r.transaction_id=t.id) AS receipts FROM finance_transaction t WHERE t.organization_id=$1 ORDER BY t.entry_no", [clubA])).rows;
  expect(rows).toHaveLength(3);
  expect(rows.map((r) => r.entry_no)).toEqual([1, 2, 3]);
  expect(rows.every((r) => r.direction === "out" && r.auto_source === "expenseClaim" && r.receipts === 1)).toBe(true);
  expect(rows.reduce((s, r) => s + r.amount_cents, 0)).toBe(total);
  // The receipt moved to the book: counted once, still readable from the claim.
  expect(Number((await db.query("SELECT count(*) FROM expense_claim_file WHERE claim_id=ANY($1::uuid[])", [approved.map((k) => k.id)])).rows[0].count)).toBe(0);
  expect((await claimFile(db, coach, approved.find((k) => k.claimant_id === coach.userId)!.id)).filename).toBe("ticket.pdf");
  expect((await myClaims(db, coach)).claims.find((k) => k.status === "paid")?.entry_no).toBeGreaterThan(0);
  await expect(managerExecute(db, treasurer, { action: "markPaid", batchId: again.id, paidOn: today }, clubA)).rejects.toMatchObject({ code: "BATCH_STATE" });
});

it("refuses to pay into a closed period, and leaves the batch as it was", async () => {
  const k = await submitClaim(db, coach, claim({ label: "Arbitrage", amountCents: 2000 }), pdf, clubA);
  await managerExecute(db, treasurer, { action: "approve", id: k.id, category: "competition", note: "" }, clubA);
  const { id } = await managerExecute(db, treasurer, { action: "createBatch", ids: [k.id], bankAccountId: account, executionDate: today }, clubA);
  const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date(Date.now() - 86400000));
  await accountsExecute(db, president, { action: "closePeriod", until: yesterday }, clubA);
  const refused = await managerExecute(db, treasurer, { action: "markPaid", batchId: id, paidOn: yesterday }, clubA).catch((e) => e);
  expect(financeGuard(refused)).toBe("PERIOD_CLOSED");
  expect((await claimsView(db, treasurer)).claims.find((c) => c.id === k.id)?.status).toBe("batched");
  await managerExecute(db, treasurer, { action: "markPaid", batchId: id, paidOn: today }, clubA);
  expect((await claimsView(db, treasurer)).claims.find((c) => c.id === k.id)?.status).toBe("paid");
});
