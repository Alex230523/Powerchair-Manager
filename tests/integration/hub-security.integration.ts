import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Principal } from "../../src/domains/access/service";
import { consoleHome, consoleOrganizations, consoleExecute, consoleCountries, isOperator } from "../../src/domains/console/service";
import { factorCommand, factorExecute, hubGate, securityView } from "../../src/domains/console/second-factor";
import { contactExecute, contactCommand } from "../../src/domains/console/contacts";
import { totpCode, totpCodeAt, totpStep } from "../../src/lib/totp";

/**
 * Hub, step 4 (07/12/2026), on the real database: the hub opens only after
 * the code of double authentication, in this session only; the backup codes
 * serve once; five wrong codes close it for a quarter of an hour; an owner
 * removes another operator's factor, never their own; and the rights of each
 * role, page by page, are applied by the server.
 */
const schema = "hubsec_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });

async function session(userId: string) {
  const sessionId = randomUUID();
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
async function operator(name: string, role: string): Promise<Principal> {
  const userId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [userId, role]);
  return session(userId);
}
const run = async (p: Principal, body: Record<string, unknown>): Promise<unknown> => factorExecute(db, p, factorCommand.parse(body));
/** Sets the second factor up in this session and returns the secret and the backup codes. */
async function enrol(p: Principal) {
  const start = (await run(p, { action: "start" })) as { secret: string };
  const done = (await run(p, { action: "confirm", code: totpCode(start.secret, new Date()) })) as { ok: boolean; backupCodes: string[] };
  expect(done.ok).toBe(true);
  return { secret: start.secret, codes: done.backupCodes };
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  await db.query("INSERT INTO organization(name,kind) VALUES('Club Porte','club')");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("keeps the hub closed until the code, in this session only, and keeps the secret sealed", async () => {
  const owner = await operator("Alex", "owner");
  // Still an operator for « Mes espaces », but no page of the hub before the code.
  expect(await isOperator(db, owner)).toBe(true);
  expect(await hubGate(db, owner)).toMatchObject({ operator: true, state: "setup" });
  await expect(consoleHome(db, owner)).rejects.toMatchObject({ code: "SECOND_FACTOR_SETUP" });
  const again = (await run(owner, { action: "start" })) as { secret: string; uri: string };
  // The same key on a reload: the phone that scanned it keeps giving good codes.
  expect(((await run(owner, { action: "start" })) as { secret: string }).secret).toBe(again.secret);
  expect(again.uri).toMatch(/^otpauth:\/\/totp\/Powerchair%20Manager:.+\?secret=[A-Z2-7]+&issuer=Powerchair\+Manager/);
  const stored = (await db.query("SELECT secret_sealed FROM operator_second_factor WHERE user_id=$1", [owner.userId])).rows[0].secret_sealed as string;
  expect(stored).not.toContain(again.secret);
  expect(await run(owner, { action: "confirm", code: "000000" === totpCode(again.secret, new Date()) ? "111111" : "000000" })).toEqual({ ok: false, reason: "CODE_WRONG" });
  const first = totpCode(again.secret, new Date());
  const done = (await run(owner, { action: "confirm", code: first })) as { ok: boolean; backupCodes: string[] };
  expect(done.backupCodes).toHaveLength(8);
  expect(done.backupCodes[0]).toMatch(/^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/);
  const hashes = (await db.query("SELECT backup_hashes FROM operator_second_factor WHERE user_id=$1", [owner.userId])).rows[0].backup_hashes as string[];
  expect(hashes.join(" ")).not.toContain(done.backupCodes[0].replace("-", ""));
  // Open in this session.
  expect((await consoleHome(db, owner)).generatedAt ?? true).toBeTruthy();
  expect(await hubGate(db, owner)).toMatchObject({ state: "open", backupLeft: 8 });
  // A new session (another browser) asks the code again; the code just used is refused.
  const other = await session(owner.userId);
  await expect(consoleOrganizations(db, other, {})).rejects.toMatchObject({ code: "SECOND_FACTOR_REQUIRED" });
  expect(await run(other, { action: "verify", code: first })).toEqual({ ok: false, reason: "CODE_USED" });
  const next = totpCodeAt(again.secret, totpStep(new Date()) + 1);
  expect(await run(other, { action: "verify", code: next })).toEqual({ ok: true });
  await expect(consoleOrganizations(db, other, {})).resolves.toBeTruthy();
  // A backup code works once, from yet another session.
  const third = await session(owner.userId);
  expect(await run(third, { action: "verify", code: done.backupCodes[2].toLowerCase() })).toEqual({ ok: true, backupLeft: 7 });
  const fourth = await session(owner.userId);
  expect(await run(fourth, { action: "verify", code: done.backupCodes[2] })).toEqual({ ok: false, reason: "CODE_WRONG" });
  // Setting up again is refused once it is in place.
  await expect(run(other, { action: "start" })).rejects.toMatchObject({ code: "FACTOR_ALREADY_SET" });
  // Signing out (the session deleted) closes the hub with it.
  await db.query("DELETE FROM session WHERE id=$1", [other.sessionId]);
  expect((await db.query("SELECT 1 FROM operator_hub_unlock WHERE session_id=$1", [other.sessionId])).rowCount).toBe(0);
  expect((await db.query("SELECT count(*)::int AS n FROM platform_action WHERE operator_id=$1 AND kind='hub.unlock'", [owner.userId])).rows[0].n).toBe(3);
});

it("closes the hub for fifteen minutes after five wrong codes, and journals it", async () => {
  const support = await operator("Sam", "support");
  const { secret } = await enrol(support);
  const late = await session(support.userId);
  const wrong = totpCode(secret, new Date()) === "123456" ? "654321" : "123456";
  for (let i = 0; i < 4; i++) expect(await run(late, { action: "verify", code: wrong })).toEqual({ ok: false, reason: "CODE_WRONG" });
  expect(await run(late, { action: "verify", code: wrong })).toEqual({ ok: false, reason: "FACTOR_LOCKED" });
  await expect(run(late, { action: "verify", code: totpCodeAt(secret, totpStep(new Date()) + 1) })).rejects.toMatchObject({ code: "FACTOR_LOCKED" });
  expect(await hubGate(db, late)).toMatchObject({ state: "code", lockedUntil: expect.any(String) });
  expect((await db.query("SELECT count(*)::int AS n FROM security_event WHERE kind='operator.factor_locked' AND actor_id=$1", [support.userId])).rows[0].n).toBe(1);
});

it("lets an owner remove another operator's factor, never their own, and never lets a non-owner do it", async () => {
  const owner = await operator("Olga", "owner");
  await enrol(owner);
  const support = await operator("Sid", "support");
  await enrol(support);
  await expect(run(support, { action: "reset", userId: owner.userId })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(run(owner, { action: "reset", userId: owner.userId })).rejects.toMatchObject({ code: "FACTOR_RESET_SELF" });
  expect(await run(owner, { action: "reset", userId: support.userId })).toEqual({ ok: true });
  // Their open session closes, and they set the application up again.
  expect(await hubGate(db, support)).toMatchObject({ state: "setup" });
  expect((await db.query("SELECT count(*)::int AS n FROM security_event WHERE kind='operator.factor_reset' AND actor_id=$1", [owner.userId])).rows[0].n).toBe(1);
  const view = await securityView(db, owner);
  expect(view.operators.find((o) => o.id === support.userId)).toMatchObject({ enrolled: false });
});

it("applies the rights page by page: defaults as before, an owner's change, and the bounds", async () => {
  const owner = await operator("Odile", "owner");
  await enrol(owner);
  const support = await operator("Sven", "support");
  await enrol(support);
  const reader = await operator("Rita", "readonly");
  await enrol(reader);
  const prospect = contactCommand.parse({ action: "create", category: "prospect", kind: "organization", name: "Club Droits" });
  // Before any change: support writes the book, read only reads it.
  await expect(contactExecute(db, support, prospect)).resolves.toMatchObject({ ok: true });
  await expect(contactExecute(db, reader, prospect)).rejects.toMatchObject({ code: "FORBIDDEN" });
  // The owner takes the book away from support entirely, and gives the countries to read only.
  await expect(run(support, { action: "rights", role: "support", page: "contacts", level: "none" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(await run(owner, { action: "rights", role: "support", page: "contacts", level: "none" })).toEqual({ ok: true });
  await expect(contactExecute(db, support, prospect)).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect((await hubGate(db, support)) as { access: Record<string, string> }).toMatchObject({ access: { contacts: "none", organizations: "write" } });
  expect(await run(owner, { action: "rights", role: "readonly", page: "countries", level: "write" })).toEqual({ ok: true });
  await expect(consoleCountries(db, reader)).resolves.toMatchObject({ canEdit: true });
  // Bounds: the managers stay with the owners, « Droits et sécurité » stays readable.
  await expect(run(owner, { action: "rights", role: "support", page: "operators", level: "write" })).rejects.toMatchObject({ code: "RIGHT_NOT_ALLOWED" });
  await expect(run(owner, { action: "rights", role: "support", page: "security", level: "none" })).rejects.toMatchObject({ code: "RIGHT_NOT_ALLOWED" });
  // Back to the default: the line disappears.
  expect(await run(owner, { action: "rights", role: "support", page: "contacts", level: "write" })).toEqual({ ok: true });
  expect((await db.query("SELECT count(*)::int AS n FROM hub_role_access WHERE role='support'")).rows[0].n).toBe(0);
  expect((await db.query("SELECT count(*)::int AS n FROM security_event WHERE kind='operator.rights_changed'")).rows[0].n).toBe(3);
  // A support access needs the role too: finance given « organisations » cannot borrow a club.
  const finance = await operator("Fred", "finance");
  await enrol(finance);
  await run(owner, { action: "rights", role: "finance", page: "organizations", level: "write" });
  const org = (await db.query("SELECT id FROM organization LIMIT 1")).rows[0].id as string;
  await expect(consoleExecute(db, finance, { action: "borrow", organizationId: org, reason: "Vérifier un réglage", minutes: 10, write: false, writeReason: "" })).rejects.toMatchObject({ code: "FORBIDDEN" });
});
