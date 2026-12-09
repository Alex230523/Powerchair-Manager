import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Principal } from "../../src/domains/access/service";
import { consoleHome, consoleOrganizations } from "../../src/domains/console/service";
import { consoleOrganizationSport, consoleSportExecute, consoleSports, moveSport, sportChangeCommand } from "../../src/domains/console/sports";
import { unlockHub } from "./hub-unlock";

/**
 * Multi-sport, step 7: the sports in the hub. The catalogue with the clubs of
 * each sport; a federation changes sport with its clubs, with a reason in the
 * journal; a club in a federation never alone. A second sport is written by
 * hand here: the catalogue opens only powerchair football.
 */
const schema = "hubsports_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let owner: Principal, readonly: Principal, federation: string, club: string, other: string, independent: string;

async function operator(name: string, role: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [userId, role]);
  await unlockHub(db);
  return { userId, sessionId };
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  owner = await operator("Alex", "owner");
  readonly = await operator("Lou", "readonly");
  federation = (await db.query("INSERT INTO organization(name,kind) VALUES('Fédé','federation') RETURNING id")).rows[0].id;
  club = (await db.query("INSERT INTO organization(name,kind,federation_id) VALUES('Club affilié','club',$1) RETURNING id", [federation])).rows[0].id;
  independent = (await db.query("INSERT INTO organization(name,kind) VALUES('Club libre','club') RETURNING id")).rows[0].id;
  // A club of the same sport asking to join: its request no longer fits once the federation moves.
  other = (await db.query("INSERT INTO organization(name,kind,federation_request_id,federation_requested_at) VALUES('Club candidat','club',$1,now()) RETURNING id", [federation])).rows[0].id;
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("shows the catalogue with the clubs and federations of each sport", async () => {
  const v = await consoleSports(db, readonly);
  expect(v.sports.map((s) => s.code)).toEqual(["powerchair_football", "powerchair_hockey"]);
  expect(v.sports[0]).toMatchObject({ code: "powerchair_football", governingBody: "FIPFA", open: true, countries: null, clubs: 3, federations: 1, speedLimitKmh: 10 });
  // Step 8: the hockey is known but closed to signup until its demo club exists.
  expect(v.sports[1]).toMatchObject({ code: "powerchair_hockey", governingBody: "IWAS", open: false, clubs: 0, federations: 0, speedLimitKmh: 15 });
  expect(v.unknown).toEqual([]);
  expect((await consoleOrganizations(db, owner, {})).sports).toEqual(["powerchair_football"]);
});

it("refuses a change by read only, a club in a federation, an unknown sport or a short reason", async () => {
  expect(await consoleOrganizationSport(db, readonly, club)).toMatchObject({ sport: "powerchair_football", fromFederation: true, canChange: false });
  expect((await consoleOrganizationSport(db, owner, federation)).clubs).toBe(1);
  await expect(consoleSportExecute(db, readonly, { action: "changeSport", organizationId: independent, sport: "powerchair_football", reason: "Test de lecture" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(consoleSportExecute(db, owner, { action: "changeSport", organizationId: club, sport: "powerchair_football", reason: "Seul, sans sa fédé" })).rejects.toMatchObject({ code: "SPORT_FROM_FEDERATION" });
  await expect(consoleSportExecute(db, owner, { action: "changeSport", organizationId: independent, sport: "curling", reason: "Pas au catalogue" })).rejects.toMatchObject({ code: "SPORT_UNKNOWN" });
  expect(sportChangeCommand.safeParse({ action: "changeSport", organizationId: independent, sport: "powerchair_football", reason: "abc" }).success).toBe(false);
  expect(await consoleSportExecute(db, owner, { action: "changeSport", organizationId: independent, sport: "powerchair_football", reason: "Déjà le bon sport" })).toEqual({ ok: true, changed: 0 });
});

it("moves a federation with its clubs, keeps the reason, withdraws a request between two sports", async () => {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const ids = await moveSport(c, owner.userId, { id: federation, kind: "federation", sport: "powerchair_football" }, "powerchair_hockey", "La fédération passe au hockey");
    await c.query("COMMIT");
    expect(ids.sort()).toEqual([federation, club].sort());
  } finally {
    c.release();
  }
  expect((await db.query("SELECT sport FROM organization WHERE id=ANY($1) ORDER BY sport", [[federation, club, independent]])).rows.map((r) => r.sport)).toEqual(["powerchair_football", "powerchair_hockey", "powerchair_hockey"]);
  expect((await db.query("SELECT federation_request_id FROM organization WHERE id=$1", [other])).rows[0].federation_request_id).toBeNull();
  const log = (await db.query("SELECT organization_id,reason,payload FROM platform_action WHERE kind='organization.sport_changed' ORDER BY organization_id")).rows;
  expect(log).toHaveLength(2);
  expect(log.every((r) => r.reason === "La fédération passe au hockey" && r.payload.to === "powerchair_hockey")).toBe(true);
  expect((await db.query("SELECT count(*)::int AS n FROM audit_log WHERE organization_id=$1 AND action='organization.sport_changed_by_platform'", [club])).rows[0].n).toBe(1);
  // The hub now lists both sports, a code the catalogue does not know is shown, and the filter works.
  const after = await consoleSports(db, owner);
  expect(after.unknown).toEqual([]);
  expect(after.sports.find((s) => s.code === "powerchair_hockey")).toMatchObject({ clubs: 1, federations: 1 });
  expect((await consoleOrganizations(db, owner, { sport: "powerchair_hockey" })).organizations.map((o) => o.id).sort()).toEqual([federation, club].sort());
});

it("gives the home figures per sport: organisations, players, matches of 30 days, adaptation requests (8d)", async () => {
  const person = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
  await db.query("INSERT INTO club_person(organization_id,person_id,full_name,directory_roles) VALUES($1,$2,'Joueuse de hockey','{player}')", [club, person]);
  await db.query("INSERT INTO support_ticket(organization_id,user_id,category,subject,state) VALUES($1,$2,'sport','Demander une adaptation','open')", [club, owner.userId]);
  const v = await consoleHome(db, owner);
  const hockey = v.bySport.find((s) => s.code === "powerchair_hockey")!;
  expect(hockey).toMatchObject({ known: true, clubs: 1, federations: 1, players: 1, requestsOpen: 1 });
  expect(v.bySport.map((s) => s.code).slice(0, 2)).toEqual(["powerchair_football", "powerchair_hockey"]);
});
