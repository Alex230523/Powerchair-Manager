import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { archiveExecute, archiveView } from "../../src/domains/console/archive";
import { mergeExecute, mergeView } from "../../src/domains/console/merge";
import { exportTick } from "../../src/domains/legal/service";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 10b (11/12/2026): merge a club into another.
 * - owners only, two living clubs of the same sport, both exports ready, the
 *   absorbed club's name typed again, the date of the presidencies' agreement;
 * - the people join the receiving club once (a person already there, or a
 *   probable duplicate, is linked); players, parents and coaches keep their
 *   role; the presidency and a coach of one team do not;
 * - the absorbed club is archived, its history stays there, no way back.
 */
const schema = "hubmerge_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let absorbed: string, target: string, hockey: string;
let presA: Principal, presT: Principal, player: Principal, parent: Principal, teamCoach: Principal, owner: Principal, support: Principal;
const today = new Date().toISOString().slice(0, 10);

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query("INSERT INTO session(id,\"userId\",token,\"expiresAt\") VALUES($1,$2,$3,now()+interval '1 day')", [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
async function actor(org: string, role: string, name: string, team: string | null = null) {
  const p = await user(name);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [org, p.userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role,team_id) VALUES($1,$2,$3,$4) RETURNING id", [org, p.userId, role, team])).rows[0].id;
  await execute(db, p, { action: "context", mandateId });
  return p;
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [p.userId, role]);
  await unlockHub(db);
  return p;
}
const org = async (name: string, sport = "powerchair") => (await db.query(`INSERT INTO organization(name,kind,sport) VALUES($1,'club',$2) RETURNING id`, [name, sport])).rows[0].id as string;
const sheet = async (orgId: string, name: string, birth: string | null, userId: string | null = null) => {
  const person = userId ? ((await db.query("SELECT id FROM person WHERE user_id=$1", [userId])).rows[0].id as string) : ((await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id as string);
  return (await db.query("INSERT INTO club_person(organization_id,person_id,full_name,birth_date) VALUES($1,$2,$3,$4) RETURNING id", [orgId, person, name, birth])).rows[0].id as string;
};
const refused = async (run: Promise<unknown>, code: string) => expect(run).rejects.toMatchObject({ code });
let child: string, mum: string;

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  absorbed = await org("Club Absorbé");
  target = await org("Club Accueil");
  hockey = await org("Club Hockey", "hockey");
  presA = await actor(absorbed, "club_president", "Présidente Absorbée");
  presT = await actor(target, "club_president", "Président Accueil");
  player = await actor(absorbed, "player", "Joueur Mobile");
  parent = await actor(absorbed, "guardian", "Parent Mobile");
  const season = (await db.query("INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-2027','2026-09-01','2027-06-30') RETURNING id", [absorbed])).rows[0].id;
  const team = (await db.query("INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Équipe A') RETURNING id", [absorbed, season])).rows[0].id;
  teamCoach = await actor(absorbed, "coach", "Coach Équipe", team);
  // Four sheets: a child and their parent, someone already in the other club, a probable duplicate.
  child = await sheet(absorbed, "Enfant Mobile", "2014-03-02", player.userId);
  mum = await sheet(absorbed, "Parent Mobile", null, parent.userId);
  await db.query("INSERT INTO guardian_relationship(organization_id,guardian_profile_id,subject_profile_id,kind,verified_by) VALUES($1,$2,$3,'declared',$4)", [absorbed, mum, child, presA.userId]);
  const both = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
  await db.query("INSERT INTO club_person(organization_id,person_id,full_name) VALUES($1,$2,'Personne Commune'),($3,$2,'Personne Commune')", [absorbed, both, target]);
  await sheet(absorbed, "Jumeau Probable", "2010-01-01");
  await sheet(target, "jumeau probable ", "2010-01-01");
  owner = await operator("Olga Owner", "owner");
  support = await operator("Sam Support", "support");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("is for owners, and two clubs of the same sport", async () => {
  await refused(mergeExecute(db, support, { action: "preview", absorbedId: absorbed, targetId: target }), "FORBIDDEN");
  await refused(mergeExecute(db, owner, { action: "preview", absorbedId: absorbed, targetId: absorbed }), "MERGE_SAME");
  await refused(mergeExecute(db, owner, { action: "preview", absorbedId: absorbed, targetId: hockey }), "MERGE_SPORT");
  const v = await mergeView(db, owner, absorbed);
  expect(v.targets.map((t) => t.id)).toEqual([target]);
  expect((await mergeView(db, support, absorbed)).canAct).toBe(false);
});

it("shows what moves and what stays", async () => {
  const r = (await mergeExecute(db, owner, { action: "preview", absorbedId: absorbed, targetId: target })) as { counts: Record<string, number>; exports: Record<string, unknown> };
  expect(r.counts).toMatchObject({ people: 4, newPeople: 2, linked: 1, duplicates: 1, accounts: 2, presidency: 1, teamCoaches: 1, seasons: 1, teams: 1 });
  expect(r.exports).toEqual({ absorbed: null, target: null });
});

it("needs both exports, the name and a dated agreement", async () => {
  const command = { action: "merge" as const, absorbedId: absorbed, targetId: target, reason: "Les deux clubs se regroupent", confirmName: "Club Absorbé", agreedOn: today, expectedPeople: 4 };
  await refused(mergeExecute(db, owner, command), "EXPORT_NOT_READY");
  await archiveExecute(db, owner, { action: "prepareExport", organizationId: absorbed });
  await exportTick(db);
  await refused(mergeExecute(db, owner, command), "EXPORT_NOT_READY");
  await archiveExecute(db, owner, { action: "prepareExport", organizationId: target });
  await exportTick(db);
  await refused(mergeExecute(db, owner, { ...command, confirmName: "Club Accueil" }), "NAME_MISMATCH");
  await refused(mergeExecute(db, owner, { ...command, agreedOn: "2099-01-01" }), "MERGE_AGREEMENT_DATE");
  await refused(mergeExecute(db, owner, { ...command, expectedPeople: 3 }), "MERGE_CHANGED");
  expect((await db.query("SELECT count(*)::int AS n FROM club_person WHERE organization_id=$1", [target])).rows[0].n).toBe(2);
});

it("moves the people once, their links and their roles, then archives the absorbed club", async () => {
  const r = (await mergeExecute(db, owner, { action: "merge", absorbedId: absorbed, targetId: target, reason: "Les deux clubs se regroupent", confirmName: "club absorbé", agreedOn: today, expectedPeople: 4 })) as { id: string; archiveId: string };
  const names = (await db.query("SELECT full_name FROM club_person WHERE organization_id=$1 ", [target])).rows.map((x) => x.full_name).sort();
  expect(names).toEqual(["Enfant Mobile", "Parent Mobile", "Personne Commune", "jumeau probable "]);
  expect((await db.query("SELECT count(*)::int AS n FROM club_person WHERE organization_id=$1 AND (status<>'transferred' OR merged_into IS NULL)", [absorbed])).rows[0].n).toBe(0);
  // The parent still sees the child, in the receiving club.
  expect((await db.query("SELECT count(*)::int AS n FROM guardian_relationship WHERE organization_id=$1 AND revoked_at IS NULL", [target])).rows[0].n).toBe(1);
  const roles = async (u: string) => (await db.query("SELECT role FROM role_assignment WHERE organization_id=$1 AND user_id=$2 AND revoked_at IS NULL", [target, u])).rows.map((x) => x.role);
  expect(await roles(player.userId)).toEqual(["player"]);
  expect(await roles(parent.userId)).toEqual(["guardian"]);
  expect(await roles(presA.userId)).toEqual([]);
  expect(await roles(teamCoach.userId)).toEqual([]);
  // The absorbed club: archived, read only, its history kept there.
  const a = (await db.query("SELECT archived_at,suspended_at,suspended_reason FROM organization WHERE id=$1", [absorbed])).rows[0];
  expect(a.archived_at).not.toBeNull();
  expect(a.suspended_reason).toContain("Club Accueil");
  expect((await db.query("SELECT count(*)::int AS n FROM season WHERE organization_id=$1", [absorbed])).rows[0].n).toBe(1);
  // Both presidencies are told, nobody else.
  const mails = (await db.query("SELECT recipient_user_id FROM mail_job WHERE resource_type='organization' AND resource_id IN ($1,$2) ORDER BY recipient_user_id", [r.id, r.archiveId])).rows.map((x) => x.recipient_user_id);
  expect(mails.sort()).toEqual([presA.userId, presT.userId].sort());
  // The journal keeps counts, never names.
  const journal = JSON.stringify((await db.query("SELECT payload FROM platform_action WHERE kind LIKE 'merge.%'")).rows);
  expect(journal).not.toContain("Mobile");
  // No way back: the people already live in the other club.
  await refused(archiveExecute(db, owner, { action: "cancel", id: r.archiveId, reason: "Erreur de club" }), "ARCHIVE_FROM_MERGE");
  expect((await archiveView(db, owner, absorbed)).merged).toBe(true);
  expect((await mergeView(db, owner, target)).merges).toHaveLength(1);
  await refused(mergeExecute(db, owner, { action: "preview", absorbedId: absorbed, targetId: target }), "ALREADY_ARCHIVED");
});
