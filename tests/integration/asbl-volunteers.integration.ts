import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { accountsView } from "../../src/domains/accounts/service";
import { claimantExecute, claimsView, managerExecute, myClaims, submitClaim } from "../../src/domains/expenses/service";
import type { ClaimInput } from "../../src/domains/expenses/schema";
import { legalValueAt, volunteerLimits } from "../../src/domains/legal-values/values";

/** Finances aux normes ASBL, étape 3 : régime des volontaires, forfait, kilomètres, plafonds et signaux des comptes. */
const schema = "asblvol_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let club: string, president: Principal, treasurer: Principal, coach: Principal, outsider: string, account: string;
const pdf = { name: "ticket.pdf", bytes: new TextEncoder().encode("%PDF-1.4 ticket") };
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
const year = Number(today.slice(0, 4));
// Les montants légaux sont datés : passé l'année qu'ils couvrent, PCM refuse de calculer, et ce test le vérifie à la place.
const limits = volunteerLimits(year);
const known = limits.daily !== null && limits.year !== null && limits.carKm !== null && legalValueAt("carKmRate", today) !== null;
const base = { spentOn: today, label: "Entraînement du samedi", category: "travel" as const, payeeName: "Zoé Lefèvre", payeeIban: "BE71096123456769" };
const claim = (over: Partial<ClaimInput>): ClaimInput => ({ kind: "actual", ...base, ...over });

async function actor(role: string, grants: string[] = []) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)', [userId, "Test " + role, userId + "@example.test"]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role,grants) VALUES($1,$2,$3,$4) RETURNING id", [club, userId, role, grants])).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = (await db.query("INSERT INTO organization(name,kind) VALUES('Club V','club') RETURNING id")).rows[0].id;
  president = await actor("club_president");
  treasurer = await actor("coach", ["dues.manage"]);
  coach = await actor("coach");
  outsider = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [outsider, "Hors club", outsider + "@example.test"]);
  account = (await db.query("INSERT INTO bank_account(organization_id,label,iban,holder) VALUES($1,'Compte courant','BE68539007547034','Club V ASBL') RETURNING id", [club])).rows[0].id;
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

it.runIf(!known)("refuses to compute an allowance for a year whose legal amounts PCM does not know", async () => {
  await managerExecute(db, treasurer, { action: "setRegime", userId: coach.userId, year, regime: "flat", sport: false }, club);
  await expect(submitClaim(db, coach, claim({ kind: "flat", days: 1 }), null, club)).rejects.toMatchObject({ code: "LEGAL_VALUE_MISSING" });
});

it.runIf(known)("keeps a volunteer to one scheme a year: actual costs by default, the flat allowance once switched", async () => {
  // Sans choix, frais réels : le forfait est refusé, un ticket et des kilomètres passent.
  expect((await myClaims(db, coach)).volunteer).toMatchObject({ regime: "actual", year });
  await expect(submitClaim(db, coach, claim({ kind: "flat", days: 1 }), null, club)).rejects.toMatchObject({ code: "VOLUNTEER_ACTUAL_REGIME" });
  await expect(submitClaim(db, coach, claim({ amountCents: 1200 }), null, club)).rejects.toMatchObject({ code: "RECEIPT_REQUIRED" });
  const ticket = await submitClaim(db, coach, claim({ amountCents: 1200 }), pdf, club);
  const trip = await submitClaim(db, coach, claim({ kind: "mileage", km: 100, vehicle: "car" }), null, club);
  expect((await myClaims(db, coach)).claims.find((k) => k.id === trip.id)).toMatchObject({ kind: "mileage", km: 100, rate: legalValueAt("carKmRate", today)!.value, amount_cents: Math.round((100 * legalValueAt("carKmRate", today)!.value) / 100) });

  // Le régime se choisit par la trésorerie, pour quelqu'un du club, et jamais par-dessus des frais réels de l'année.
  await expect(managerExecute(db, coach, { action: "setRegime", userId: coach.userId, year, regime: "flat", sport: false }, club)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(managerExecute(db, treasurer, { action: "setRegime", userId: outsider, year, regime: "flat", sport: false }, club)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(managerExecute(db, treasurer, { action: "setRegime", userId: coach.userId, year, regime: "flat", sport: false }, club)).rejects.toMatchObject({ code: "REGIME_LOCKED" });
  await claimantExecute(db, coach, { action: "withdraw", id: ticket.id }, club);
  await managerExecute(db, treasurer, { action: "setRegime", userId: coach.userId, year, regime: "flat", sport: false }, club);

  // Au forfait : des jours, plus des kilomètres en voiture dans la limite annuelle ; plus de frais réels.
  await expect(submitClaim(db, coach, claim({ amountCents: 1200 }), pdf, club)).rejects.toMatchObject({ code: "VOLUNTEER_FLAT_REGIME" });
  const days = await submitClaim(db, coach, claim({ kind: "flat", days: 2 }), null, club);
  expect((await myClaims(db, coach)).claims.find((k) => k.id === days.id)).toMatchObject({ amount_cents: 2 * limits.daily!.value, rate: limits.daily!.value });
  await expect(submitClaim(db, coach, claim({ kind: "mileage", km: limits.carKm!.value, vehicle: "car" }), null, club)).rejects.toMatchObject({ code: "VOLUNTEER_KM_CAP" });
  await submitClaim(db, coach, claim({ kind: "mileage", km: limits.carKm!.value - 100, vehicle: "car" }), null, club);
  // Un jour de trop ferait de toute la somme une rémunération : refusé, pas réduit.
  const left = Math.floor((limits.year!.value - 2 * limits.daily!.value) / limits.daily!.value);
  await expect(submitClaim(db, coach, claim({ kind: "flat", days: left + 1 }), null, club)).rejects.toMatchObject({ code: "VOLUNTEER_CAP" });
  await submitClaim(db, coach, claim({ kind: "flat", days: left }), null, club);
  const mine = (await myClaims(db, coach)).volunteer;
  expect(mine).toMatchObject({ regime: "flat", usage: { flatCents: (left + 2) * limits.daily!.value, carKm: limits.carKm!.value }, levels: { flat: "near", carKm: "reached" } });
  // Revenir aux frais réels n'est plus possible cette année.
  await expect(managerExecute(db, treasurer, { action: "setRegime", userId: coach.userId, year, regime: "actual", sport: false }, club)).rejects.toMatchObject({ code: "REGIME_LOCKED" });
  // Le plafond sportif, plus haut, se règle sur le même régime.
  await managerExecute(db, treasurer, { action: "setRegime", userId: coach.userId, year, regime: "flat", sport: true }, club);

  const view = await claimsView(db, treasurer);
  expect(view.volunteers.find((v) => v.id === coach.userId)).toMatchObject({ regime: "flat", sport: true, levels: { flat: "ok", carKm: "reached" } });
  expect(view.members.map((m) => m.id)).toContain(coach.userId);
  expect(view.members.map((m) => m.id)).not.toContain(outsider);
});

it.runIf(known)("pays a flat allowance with a statement as its receipt, so the book still has a document for every expense", async () => {
  const k = (await myClaims(db, coach)).claims.find((c) => c.kind === "flat" && c.status === "submitted")!;
  // Le plus gros forfait dépasse le seuil du club : c'est la présidence qui valide.
  await managerExecute(db, president, { action: "approve", id: k.id, category: "travel", note: "" }, club);
  const { id } = await managerExecute(db, treasurer, { action: "createBatch", ids: [k.id], bankAccountId: account, executionDate: today }, club);
  await managerExecute(db, treasurer, { action: "markPaid", batchId: id, paidOn: today }, club);
  const r = (await db.query("SELECT r.filename,r.media_type,r.content FROM finance_receipt r JOIN expense_claim k ON k.transaction_id=r.transaction_id WHERE k.id=$1", [k.id])).rows;
  expect(r).toHaveLength(1);
  expect(r[0]).toMatchObject({ filename: `decompte-${today}.pdf`, media_type: "application/pdf" });
  expect(Buffer.from(r[0].content).subarray(0, 5).toString()).toBe("%PDF-");
});

it("flags sponsorship under VAT and the simplified accounting threshold in the annual accounts", async () => {
  const before = await accountsView(db, president, today);
  expect(before.signals.vat.level).toBe("none");
  await db.query("INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,created_by) VALUES($1,$2,'Sponsor maillots','in','sponsor',2400000,'transfer',$3)", [
    club,
    today,
    president.userId,
  ]);
  const after = await accountsView(db, president, today);
  expect(after.signals.vat).toMatchObject({ level: "near", sponsorCents: 2400000 });
  expect(after.signals.size.receiptsCents).toBeGreaterThanOrEqual(2400000);
});
