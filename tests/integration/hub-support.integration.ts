import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { createHash, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, workspace, type Principal } from "../../src/domains/access/service";
import { consoleExecute, consoleOrganization } from "../../src/domains/console/service";
import { accountCard, accountExecute, accountsSearch } from "../../src/domains/console/accounts";
import { consoleSearch } from "../../src/domains/console/search";
import { allowed } from "../../src/domains/notifications/eligibility";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 5 (09/12/2026): the support access hardened, the accounts, the search.
 * - a support access asks a code younger than 15 minutes, is read only unless
 *   « write » comes with a second reason, one at a time per operator, health
 *   rights masked, the banner given to the shell, a summary told at the end;
 * - the accounts: search, state, reset link, unlock, deactivate with a mail
 *   to the person; never a manager's account, never by a read-only operator;
 * - the search finds each kind only for the pages the operator may read.
 */
const schema = "hubsupport_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let clubA: string, clubB: string, support: Principal, reader: Principal, member: Principal & { email: string };

async function user(name: string, email = `${randomUUID()}@example.test`) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, email]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  return { userId, sessionId, email };
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [p.userId, role]);
  await unlockHub(db);
  return p;
}
const borrow = (p: Principal, org: string, extra: { write?: boolean; writeReason?: string } = {}) =>
  consoleExecute(db, p, { action: "borrow", organizationId: org, reason: "Question sur les équipes", minutes: 30, write: extra.write ?? false, writeReason: extra.writeReason ?? "" }) as Promise<{ id: string; mandateId: string; write: boolean }>;

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Support A','club') RETURNING id")).rows[0].id;
  clubB = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Support B','club') RETURNING id")).rows[0].id;
  const president = await user("Présidente A");
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [clubA, president.userId]);
  await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president')", [clubA, president.userId]);
  member = await user("Camille Membre", `camille.${randomUUID().slice(0, 8)}@example.test`);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [clubA, member.userId]);
  await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'coach')", [clubA, member.userId]);
  support = await operator("Sam Support", "support");
  reader = await operator("Rita Lecture", "readonly");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("asks a recent code, is read only by default, one at a time, health masked, summary at the end", async () => {
  // The code is older than 15 minutes: a new one is asked.
  await db.query("UPDATE operator_hub_unlock SET unlocked_at=now()-interval '20 minutes' WHERE user_id=$1", [support.userId]);
  await expect(borrow(support, clubA)).rejects.toMatchObject({ code: "SECOND_FACTOR_RECENT" });
  await db.query("UPDATE operator_hub_unlock SET unlocked_at=now() WHERE user_id=$1", [support.userId]);
  await expect(borrow(support, clubA, { write: true })).rejects.toMatchObject({ code: "WRITE_REASON_REQUIRED" });
  const b = await borrow(support, clubA);
  expect(b.write).toBe(false);
  // One open access at a time, whatever the organisation.
  await expect(borrow(support, clubB)).rejects.toMatchObject({ code: "BORROW_OPEN" });
  // In the organisation: the banner, and no health right although the mandate is a presidency.
  await execute(db, support, { action: "context", mandateId: b.mandateId });
  const ws = await workspace(db, support);
  expect(ws.support).toMatchObject({ id: b.id, write: false, organization: "Club Support A" });
  expect(ws.permissions).toContain("people.read");
  expect(ws.permissions).not.toContain("people.sensitive");
  expect(ws.permissions).not.toContain("documents.sensitive");
  // Something done during the access, then the end: the presidency reads the summary.
  await db.query("INSERT INTO audit_log(organization_id,actor_id,action,target_id) VALUES($1,$2,'team.update','x')", [clubA, support.userId]);
  expect(await consoleExecute(db, support, { action: "borrowEnd", id: b.id })).toEqual({ ok: true, actions: 1 });
  const end = (await db.query("SELECT count(*)::int AS n FROM mail_job WHERE organization_id=$1 AND resource_id=$2", [clubA, `borrow-end:${b.id}`])).rows[0].n as number;
  expect(end).toBe(1);
  expect((await db.query("SELECT summary FROM platform_borrow WHERE id=$1", [b.id])).rows[0].summary).toEqual({ total: 1, actions: [{ action: "team.update", n: 1 }] });
  expect((await workspace(db, support)).support).toBeNull();
});

it("writes only with a second reason, in two lines of each journal", async () => {
  const b = await borrow(support, clubB, { write: true, writeReason: "Corriger une équipe mal nommée" });
  expect(b.write).toBe(true);
  expect((await db.query("SELECT kind,reason FROM platform_action WHERE organization_id=$1 AND kind LIKE 'borrow%' ORDER BY created_at", [clubB])).rows).toEqual([
    { kind: "borrow", reason: "Question sur les équipes" },
    { kind: "borrow.write", reason: "Corriger une équipe mal nommée" },
  ]);
  expect((await db.query("SELECT action FROM audit_log WHERE organization_id=$1 ORDER BY created_at", [clubB])).rows.map((r) => r.action)).toEqual(["platform.borrow", "platform.borrow.write"]);
  expect((await consoleOrganization(db, support, clubB)).myBorrow).toMatchObject({ id: b.id, write: true });
  // A read-only operator never opens an organisation.
  await expect(borrow(reader, clubB)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await consoleExecute(db, support, { action: "borrowEnd", id: b.id });
});

it("finds an account, shows its state, and acts on it with a trace", async () => {
  // The read-only operator sees a masked address and cannot act.
  const seen = await accountsSearch(db, reader, "camille");
  expect(seen.rows).toHaveLength(1);
  expect(seen.rows[0].email).toMatch(/^c…@example\.test$/);
  await expect(accountExecute(db, reader, { action: "unlock", userId: member.userId })).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect((await accountsSearch(db, support, "ca")).rows).toEqual([]);
  // Locked after ten wrong passwords: the card says so, support lifts it.
  const hash = createHash("sha256").update("pfm-auth-v1:" + member.email).digest("hex");
  for (let i = 0; i < 10; i++) await db.query("INSERT INTO auth_failure(email_hash) VALUES($1)", [hash]);
  const card = await accountCard(db, support, member.userId);
  expect(card.lock.locked).toBe(true);
  expect(card.account.email).toBe(member.email);
  expect(card.organizations.map((o) => [o.name, o.roles])).toEqual([["Club Support A", ["coach"]]]);
  expect(await accountExecute(db, support, { action: "unlock", userId: member.userId })).toEqual({ ok: true });
  await expect(accountExecute(db, support, { action: "unlock", userId: member.userId })).rejects.toMatchObject({ code: "NOT_LOCKED" });
  // The reset link: the route sends it through the auth library, to the person's own address.
  expect(await accountExecute(db, support, { action: "reset", userId: member.userId })).toEqual({ ok: true, resetEmail: member.email });
  // Deactivated: sessions closed, the person told by mail while the account stays off.
  await accountExecute(db, support, { action: "deactivate", userId: member.userId, reason: "Demande de la présidence du club" });
  expect((await db.query('SELECT count(*)::int AS n FROM session WHERE "userId"=$1', [member.userId])).rows[0].n).toBe(0);
  const job = (await db.query("SELECT organization_id,recipient_user_id,resource_type,resource_id,kind,category FROM mail_job WHERE resource_type='account' AND recipient_user_id=$1", [member.userId])).rows[0];
  expect(job).toMatchObject({ kind: "account_status", organization_id: null });
  expect(await allowed(db, job)).toBe(true);
  await expect(accountExecute(db, support, { action: "deactivate", userId: member.userId, reason: "Encore une fois" })).rejects.toMatchObject({ code: "ALREADY_INACTIVE" });
  await expect(accountExecute(db, support, { action: "reset", userId: member.userId })).rejects.toMatchObject({ code: "ACCOUNT_INACTIVE" });
  await accountExecute(db, support, { action: "reactivate", userId: member.userId, reason: "Erreur corrigée avec le club" });
  // Reactivated: the deactivation mail no longer leaves.
  expect(await allowed(db, job)).toBe(false);
  expect((await accountCard(db, support, member.userId)).history.map((h) => h.kind)).toEqual(["account.reactivate", "account.deactivate", "account.reset", "account.unlock"]);
  expect((await db.query("SELECT kind FROM security_event WHERE kind LIKE 'account.%' ORDER BY created_at")).rows.map((r) => r.kind)).toEqual(["account.unlocked", "account.reset_sent", "account.deactivated", "account.reactivated"]);
  // Never a manager's account, never one's own.
  await expect(accountExecute(db, support, { action: "deactivate", userId: reader.userId, reason: "Essai sur un gestionnaire" })).rejects.toMatchObject({ code: "ACCOUNT_OPERATOR" });
  await expect(accountExecute(db, support, { action: "reset", userId: support.userId })).rejects.toMatchObject({ code: "ACCOUNT_SELF" });
});

it("searches the hub within the operator's rights", async () => {
  const all = await consoleSearch(db, support, "support");
  expect(all.hits.filter((h) => h.kind === "organization").map((h) => h.title)).toEqual(["Club Support A", "Club Support B"]);
  expect(all.hits.some((h) => h.kind === "account" && h.title === "Sam Support")).toBe(true);
  // Without the accounts page, no account in the results.
  await db.query("INSERT INTO hub_role_access(role,page,level) VALUES('readonly','accounts','none')");
  const limited = await consoleSearch(db, reader, "support");
  expect(limited.hits.some((h) => h.kind === "account")).toBe(false);
  expect(limited.hits.some((h) => h.kind === "organization")).toBe(true);
  expect((await consoleSearch(db, reader, "s")).hits).toEqual([]);
});
