import { beforeAll, afterAll, afterEach, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { billingExecute } from "../../src/domains/billing/service";
import { consoleExecute, consoleHome } from "../../src/domains/console/service";
import { API_KEY_PATTERN, metricsSchema, requestPageSchema, taskPageSchema } from "../../src/domains/sylas/contrat";
import { parsePageQuery, QueryError, withheldSubject } from "../../src/domains/sylas/schema";
import { RATE_PER_MINUTE, sylasAuth, sylasKeys, sylasKeysExecute, sylasMetrics, sylasRequests, sylasTasks } from "../../src/domains/sylas/service";
import { unlockHub } from "./hub-unlock";

/**
 * 02/12/2026, the SYLAS contract: the owners alone make the keys; a key opens
 * the read API while its maker is an operator; the console's « À faire »
 * becomes tasks that close when settled; tickets go out without their words;
 * pages follow the changes without ever skipping one.
 */
const schema = "sylas_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
const env = { BETTER_AUTH_URL: "https://pfm.example.test" };
const page = (s = "") => parsePageQuery(new URLSearchParams(s));
let clubA: string, clubB: string, owner: Principal, reader: Principal, president: Principal;

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [p.userId, role]);
  await unlockHub(db);
  return p;
}
async function ticket(by: Principal, subject: string, extra: { category?: string; state?: string; firstReply?: boolean; closedDaysAgo?: number } = {}) {
  const id = (
    await db.query(
      `INSERT INTO support_ticket(organization_id,user_id,category,subject,state,first_reply_at,closed_at,updated_at)
       VALUES($1,$2,$3,$4,$5,CASE WHEN $6 THEN now() END,CASE WHEN $7::int IS NOT NULL THEN now()-make_interval(days=>$7::int) END,
         now()-make_interval(days=>COALESCE($7::int,0))) RETURNING id`,
      [clubA, by.userId, extra.category ?? "question", subject, extra.state ?? "open", extra.firstReply ?? false, extra.closedDaysAgo ?? null],
    )
  ).rows[0].id as string;
  await db.query("INSERT INTO support_message(ticket_id,author_id,text) VALUES($1,$2,'Mon mot de passe secret ne marche plus')", [id, by.userId]);
  return id;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Exemple','club') RETURNING id")).rows[0].id;
  clubB = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Sans Président','club') RETURNING id")).rows[0].id;
  president = await user("Présidente A");
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [clubA, president.userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [clubA, president.userId])).rows[0].id;
  await execute(db, president, { action: "context", mandateId });
  owner = await operator("Alex", "owner");
  reader = await operator("Rita", "readonly");
  // A late invoice for club A: a task « Facture en retard », with its due date.
  const plan = (await billingExecute(db, owner, { action: "plan", id: null, code: "club-an", name: "Club, annuel", amountCents: 24000, period: "year", basis: "organization", active: true })).id!;
  const sub = (await billingExecute(db, owner, { action: "subscribe", organizationId: clubA, planId: plan, startedOn: "2026-09-01", note: "" })).id!;
  const invoice = (await billingExecute(db, owner, { action: "invoice", subscriptionId: sub, periodFrom: "2026-09-01", periodTo: "2027-08-31", dueDays: 0 })).id!;
  await billingExecute(db, owner, { action: "send", id: invoice });
  await db.query("UPDATE billing_invoice SET issued_on=CURRENT_DATE-10,due_on=CURRENT_DATE-5 WHERE id=$1", [invoice]);
});
afterEach(() => {
  delete process.env.PFM_OPERATOR_EMAILS;
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("lets the owners alone make the keys of SYLAS, shows the secret once, journals and revokes", async () => {
  for (const p of [reader, president]) {
    await expect(sylasKeys(db, p)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(sylasKeysExecute(db, p, { action: "createKey", name: "Pas moi" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  }
  const made = await sylasKeysExecute(db, owner, { action: "createKey", name: "SYLAS sur le NAS" });
  expect(made.key).toMatch(API_KEY_PATTERN);
  const listed = await sylasKeys(db, owner);
  expect(listed.endpoint).toBe("/api/sylas/v1");
  expect(listed.keys.map((k) => [k.name, k.made_by, k.calls, k.revoked_at])).toEqual([["SYLAS sur le NAS", "Alex", 0, null]]);
  expect(JSON.stringify(listed)).not.toContain(made.key!.slice(10));
  expect((await db.query("SELECT key_hash FROM sylas_key WHERE id=$1", [made.id])).rows[0].key_hash).toMatch(/^[0-9a-f]{64}$/);
  expect((await db.query("SELECT kind,payload->>'id' AS id FROM platform_action WHERE kind LIKE 'sylas.%'")).rows).toEqual([{ kind: "sylas.key.create", id: made.id }]);
  expect((await db.query("SELECT details->>'kind' AS kind FROM security_event WHERE kind='operator.key_created'")).rows).toEqual([{ kind: "sylas" }]);
  await sylasKeysExecute(db, owner, { action: "revokeKey", id: made.id! });
  await expect(sylasKeysExecute(db, owner, { action: "revokeKey", id: made.id! })).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(sylasAuth(db, `Bearer ${made.key}`)).rejects.toMatchObject({ status: 401 });
});

it("opens the API to a key of SYLAS only while its maker is an operator; 60 calls a minute", async () => {
  for (const h of [null, "", "Bearer", "Basic abc", "Bearer pfmop_abcd1234_" + "a".repeat(43), "Bearer sylas_app_" + "a".repeat(43), "Bearer sylas_app_" + "a".repeat(44)])
    await expect(sylasAuth(db, h), String(h)).rejects.toMatchObject({ status: 401, code: "unauthorized" });
  const { key, id } = await sylasKeysExecute(db, owner, { action: "createKey", name: "SYLAS" });
  expect((await sylasAuth(db, `Bearer ${key}`)).keyId).toBe(id);
  expect((await db.query("SELECT calls,last_used_at IS NOT NULL AS used FROM sylas_key WHERE id=$1", [id])).rows[0]).toEqual({ calls: 1, used: true });
  await db.query("UPDATE sylas_key_rate SET count=$2 WHERE key_id=$1", [id, RATE_PER_MINUTE]);
  await expect(sylasAuth(db, `Bearer ${key}`)).rejects.toMatchObject({ status: 429, code: "rate_limited" });

  // An owner who leaves takes his keys with him: revoked with the role, refused at the door anyway.
  const leaving = await operator("Bruno", "owner");
  const his = await sylasKeysExecute(db, leaving, { action: "createKey", name: "SYLAS de Bruno" });
  expect((await sylasAuth(db, `Bearer ${his.key}`)).keyId).toBe(his.id);
  await consoleExecute(db, owner, { action: "revokeOperator", userId: leaving.userId });
  expect((await db.query("SELECT revoked_at IS NOT NULL AS revoked FROM sylas_key WHERE id=$1", [his.id])).rows[0].revoked).toBe(true);
  await expect(sylasAuth(db, `Bearer ${his.key}`)).rejects.toMatchObject({ status: 401 });

  // An owner of PFM_OPERATOR_EMAILS: his key works while his address stays there.
  const fromEnv = await user("Owner Env");
  const email = (await db.query('SELECT email FROM "user" WHERE id=$1', [fromEnv.userId])).rows[0].email as string;
  process.env.PFM_OPERATOR_EMAILS = `autre@example.test, ${email.toUpperCase()}`;
  await unlockHub(db);
  const envKey = await sylasKeysExecute(db, fromEnv, { action: "createKey", name: "SYLAS env" });
  expect((await sylasAuth(db, `Bearer ${envKey.key}`)).keyId).toBe(envKey.id);
  delete process.env.PFM_OPERATOR_EMAILS;
  await expect(sylasAuth(db, `Bearer ${envKey.key}`)).rejects.toMatchObject({ status: 401 });
});

it("turns the console's « À faire » into tasks, the same ones, and closes them once settled without deleting them", async () => {
  const first = await sylasTasks(db, page(), env);
  expect(taskPageSchema.parse(first)).toEqual(first);
  const byId = new Map(first.items.map((t) => [t.id, t]));
  expect(byId.get(`noPresident:${clubB}`)).toMatchObject({ title: "Aucun président actif : Club Sans Président", status: "open", priority: "high", dueOn: null, group: "Club Sans Président", url: "https://pfm.example.test/fr/console" });
  expect(byId.get(`invoicesLate:${clubA}`)).toMatchObject({ status: "open", priority: "high", title: "Facture en retard : Club Exemple" });
  expect(byId.get(`invoicesLate:${clubA}`)!.dueOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(byId.has(`noPresident:${clubA}`)).toBe(false);
  // The same « À faire » as the console's, rule by rule.
  const todos = (await consoleHome(db, owner)).todos;
  for (const t of todos) expect(first.items.filter((i) => i.id.startsWith(`${t.key}:`) && i.status === "open").length, t.key).toBe(t.count);

  // Club A accepts the processing agreement: its task closes, and only that changed.
  const since = first.items.map((t) => t.updatedAt).sort().at(-1)!;
  await db.query("INSERT INTO club_dpa_acceptance(organization_id,version,text_sha256,accepted_by) VALUES($1,'2026-11-01',$2,$3)", [clubA, "a".repeat(64), president.userId]);
  const changed = await sylasTasks(db, page(`updatedSince=${encodeURIComponent(since)}`), env);
  const closed = changed.items.find((t) => t.id === `noDpa:${clubA}`);
  expect(closed).toMatchObject({ status: "done" });
  expect(changed.items.filter((t) => t.updatedAt > since).map((t) => t.id)).toEqual([`noDpa:${clubA}`]);
  expect((await db.query("SELECT status FROM sylas_task WHERE id=$1", [`noDpa:${clubA}`])).rows[0].status).toBe("done");
  // Nothing changed since: a reading gives only what is at that very instant or after (inclusive).
  const again = await sylasTasks(db, page(`updatedSince=${encodeURIComponent(closed!.updatedAt)}`), env);
  expect(again.items.map((t) => t.id)).toEqual([`noDpa:${clubA}`]);
});

it("pages by changes and never skips an item changed while SYLAS reads", async () => {
  const ids: string[] = [];
  for (let i = 1; i <= 5; i++) ids.push(await ticket(president, `Question numéro ${i}`));
  const seen = new Set<string>();
  let p = await sylasRequests(db, page("limit=2"), env);
  p.items.forEach((t) => seen.add(t.id));
  expect(p.items).toHaveLength(2);
  // While SYLAS reads, the first ticket read changes: it moves to the end, and the others stay in place.
  await db.query("UPDATE support_ticket SET priority='high' WHERE id=$1", [p.items[0].id]);
  let pages = 1;
  while (p.nextCursor) {
    p = await sylasRequests(db, page(`limit=2&cursor=${p.nextCursor}`), env);
    p.items.forEach((t) => seen.add(t.id));
    pages++;
  }
  for (const id of ids) expect(seen.has(id), id).toBe(true);
  expect(pages).toBeGreaterThanOrEqual(3);
  await expect(sylasRequests(db, page(`cursor=${Buffer.from(JSON.stringify({ u: "2026-12-02 09:30:00+01", i: "pas-un-uuid" })).toString("base64url")}`), env)).rejects.toBeInstanceOf(QueryError);
});

it("gives a ticket's state and author, never its words or an e-mail, and keeps a request about personal data in the console", async () => {
  const fresh = await ticket(president, "Accès bloqué au compte");
  const answered = await ticket(president, "Question sur la cotisation", { state: "answered", firstReply: true });
  const personal = await ticket(president, "Effacer les données de mon fils", { category: "data" });
  // Closed 60 days ago (an update would date it now: the database dates every change).
  const oldClosed = await ticket(president, "Ancienne question", { state: "closed", firstReply: true, closedDaysAgo: 60 });
  const all = new Map<string, Awaited<ReturnType<typeof sylasRequests>>["items"][number]>();
  let p = await sylasRequests(db, page("limit=500"), env);
  expect(requestPageSchema.parse(p)).toEqual(p);
  p.items.forEach((t) => all.set(t.id, t));
  expect(all.get(fresh)).toMatchObject({ subject: "Accès bloqué au compte", status: "new", priority: "normal", requester: { name: "Présidente A", email: null }, summary: "Question · Club Exemple" });
  expect(all.get(answered)?.status).toBe("waiting");
  expect(all.get(personal)).toMatchObject({ subject: withheldSubject, requester: { name: null, email: null }, summary: "Données personnelles · Club Exemple" });
  // The first reading leaves out what closed long ago.
  expect(all.has(oldClosed)).toBe(false);
  const text = JSON.stringify(p);
  for (const never of ["secret", "@example.test", "Effacer"]) expect(text).not.toContain(never);

  // The database dates every change: an operator's answer is read as a change.
  const before = all.get(fresh)!.updatedAt;
  await db.query("UPDATE support_ticket SET state='answered',first_reply_at=now() WHERE id=$1", [fresh]);
  p = await sylasRequests(db, page(`updatedSince=${encodeURIComponent(before)}`), env);
  expect(p.items.find((t) => t.id === fresh)).toMatchObject({ status: "waiting" });
  expect(p.items.find((t) => t.id === fresh)!.updatedAt > before).toBe(true);
});

it("counts without a person", async () => {
  const m = await sylasMetrics(db);
  expect(metricsSchema.parse(m)).toEqual(m);
  const byKey = Object.fromEntries(m.metrics.map((x) => [x.key, x]));
  expect(byKey.clubs.value).toBe(2);
  expect(byKey["billing.late"]).toMatchObject({ value: 240, unit: "€" });
  expect(byKey["support.open"].value).toBeGreaterThan(0);
  expect(JSON.stringify(m)).not.toMatch(/Présidente|Alex|Club Exemple/);
});
