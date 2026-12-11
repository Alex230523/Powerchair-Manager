import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { archiveExecute, archiveView } from "../../src/domains/console/archive";
import { consoleExecute, consoleHome } from "../../src/domains/console/service";
import { exportTick } from "../../src/domains/legal/service";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 10 (11/12/2026): archive a club.
 * - owners only, never the demo nor a federation, never without a ready
 *   export nor with a wrong name;
 * - the club turns read only (its suspension), the presidency is told;
 * - cancelling gives it back as it was; the erasure waits 90 days.
 */
const schema = "hubarch_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let club: string, fed: string, demo: string, other: string;
let president: Principal, owner: Principal, support: Principal;

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query("INSERT INTO session(id,\"userId\",token,\"expiresAt\") VALUES($1,$2,$3,now()+interval '1 day')", [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
async function actor(org: string, role: string, name: string) {
  const p = await user(name);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [org, p.userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id", [org, p.userId, role])).rows[0].id;
  await execute(db, p, { action: "context", mandateId });
  return p;
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [p.userId, role]);
  await unlockHub(db);
  return p;
}
const org = async (name: string, kind: string) => (await db.query(`INSERT INTO organization(name,kind) VALUES($1,$2) RETURNING id`, [name, kind])).rows[0].id as string;
const refused = async (run: Promise<unknown>, code: string) => expect(run).rejects.toMatchObject({ code });
const state = async (id: string) => (await db.query("SELECT archived_at,suspended_at,suspended_reason,closed_at FROM organization WHERE id=$1", [id])).rows[0];

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = await org("Club Archivé", "club");
  other = await org("Club Voisin", "club");
  fed = await org("Fédération Archive", "federation");
  demo = await org("Club Démo Archive", "club");
  await db.query("UPDATE organization SET is_demo=true WHERE id=$1", [demo]);
  president = await actor(club, "club_president", "Présidente Archive");
  await actor(other, "club_president", "Président Voisin");
  owner = await operator("Olga Owner", "owner");
  support = await operator("Sam Support", "support");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("is for owners and real clubs only", async () => {
  await refused(archiveExecute(db, support, { action: "prepareExport", organizationId: club }), "FORBIDDEN");
  await refused(archiveExecute(db, president, { action: "prepareExport", organizationId: club }), "FORBIDDEN");
  await refused(archiveExecute(db, owner, { action: "prepareExport", organizationId: fed }), "ARCHIVE_CLUB_ONLY");
  await refused(archiveExecute(db, owner, { action: "prepareExport", organizationId: demo }), "ARCHIVE_DEMO");
  const v = await archiveView(db, support, club);
  expect(v.canAct).toBe(false);
  expect(v.archive).toBeNull();
});

it("needs a ready export and the name typed again", async () => {
  const command = { action: "archive" as const, organizationId: club, reason: "Le club a cessé ses activités", confirmName: "Club Archivé" };
  await refused(archiveExecute(db, owner, command), "EXPORT_NOT_READY");
  await archiveExecute(db, owner, { action: "prepareExport", organizationId: club });
  expect((await archiveView(db, owner, club)).export?.status).toBe("pending");
  await refused(archiveExecute(db, owner, command), "EXPORT_NOT_READY");
  await exportTick(db);
  expect((await archiveView(db, owner, club)).export?.status).toBe("ready");
  await refused(archiveExecute(db, owner, { ...command, confirmName: "Club Voisin" }), "NAME_MISMATCH");
  expect((await state(club)).archived_at).toBeNull();
});

let archiveId: string;
it("turns the club read only and tells its presidency, nobody else", async () => {
  const r = await archiveExecute(db, owner, { action: "archive", organizationId: club, reason: "Le club a cessé ses activités", confirmName: "  club archivé " });
  archiveId = (r as { id: string }).id;
  const s = await state(club);
  expect(s.archived_at).not.toBeNull();
  expect(s.suspended_at).not.toBeNull();
  expect(s.suspended_reason).toContain("Le club a cessé ses activités");
  const mails = (await db.query("SELECT recipient_user_id,organization_id,kind FROM mail_job WHERE resource_type='organization' AND resource_id=$1", [archiveId])).rows;
  expect(mails).toEqual([{ recipient_user_id: president.userId, organization_id: club, kind: "platform_announcement" }]);
  const exp = (await db.query("SELECT token_hash,expires_at>now()+interval '29 days' AS long FROM club_export WHERE organization_id=$1", [club])).rows[0];
  expect(exp.token_hash).toBeTruthy();
  expect(exp.long).toBe(true);
  await refused(archiveExecute(db, owner, { action: "prepareExport", organizationId: club }), "ALREADY_ARCHIVED");
  // « Réactiver » would end the read only by the back door.
  await refused(consoleExecute(db, owner, { action: "reinstate", organizationId: club }), "ORG_ARCHIVED");
  // The journal keeps the reason, never a person's data.
  const kinds = (await db.query("SELECT kind FROM platform_action WHERE organization_id=$1 ORDER BY created_at", [club])).rows.map((x) => x.kind);
  expect(kinds).toEqual(["archive.export", "archive"]);
  // The usual « suspended » item gives way to the archive.
  const home = await consoleHome(db, owner);
  const todo = (k: string) => home.todos.find((t: { key: string }) => t.key === k);
  expect(todo("suspended")?.organizations.map((o: { id: string }) => o.id) ?? []).not.toContain(club);
  expect(todo("archiveDue")?.count ?? 0).toBe(0);
});

it("waits 90 days before the erasure", async () => {
  await refused(archiveExecute(db, owner, { action: "erase", id: archiveId, confirmName: "Club Archivé" }), "ARCHIVE_RUNNING");
  expect((await archiveView(db, owner, club)).erasable).toBe(false);
});

it("gives the club back as it was when cancelled", async () => {
  await refused(archiveExecute(db, support, { action: "cancel", id: archiveId, reason: "Erreur de club" }), "FORBIDDEN");
  await archiveExecute(db, owner, { action: "cancel", id: archiveId, reason: "Erreur de club" });
  const s = await state(club);
  expect(s.archived_at).toBeNull();
  expect(s.suspended_at).toBeNull();
  expect((await db.query("SELECT token_hash FROM club_export WHERE organization_id=$1", [club])).rows[0].token_hash).toBeNull();
  expect((await db.query("SELECT count(*)::int AS n FROM mail_job WHERE resource_id=$1", [archiveId])).rows[0].n).toBe(2);
});

it("erases the club once the 90 days are over, on an owner's word", async () => {
  await archiveExecute(db, owner, { action: "prepareExport", organizationId: club });
  await exportTick(db);
  const id = ((await archiveExecute(db, owner, { action: "archive", organizationId: club, reason: "Le club a vraiment cessé", confirmName: "Club Archivé" })) as { id: string }).id;
  await db.query("UPDATE hub_archive SET read_only_until=CURRENT_DATE-1 WHERE id=$1", [id]);
  const home = await consoleHome(db, owner);
  expect(home.todos.find((t: { key: string }) => t.key === "archiveDue")?.organizations.map((o: { id: string }) => o.id)).toContain(club);
  expect((await archiveView(db, owner, club)).erasable).toBe(true);
  await refused(archiveExecute(db, owner, { action: "erase", id, confirmName: "Club" }), "NAME_MISMATCH");
  const r = (await archiveExecute(db, owner, { action: "erase", id, confirmName: "Club Archivé" })) as { certificate: { archive_id: string } };
  expect(r.certificate.archive_id).toBe(id);
  expect((await state(club)).closed_at).not.toBeNull();
  const a = (await db.query("SELECT erased_at,certificate FROM hub_archive WHERE id=$1", [id])).rows[0];
  expect(a.erased_at).not.toBeNull();
  expect((await db.query("SELECT count(*)::int AS n FROM club_export WHERE organization_id=$1 AND content IS NOT NULL", [club])).rows[0].n).toBe(0);
  // The neighbour is untouched.
  expect((await state(other)).closed_at).toBeNull();
  expect((await db.query("SELECT count(*)::int AS n FROM role_assignment WHERE organization_id=$1", [other])).rows[0].n).toBe(1);
});
