import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { clubSportExecute, clubSportView } from "../../src/domains/sports/club";
import { clubExecute, clubView } from "../../src/domains/club/service";

/** Multi-sport, step 6: Settings › Club › « Votre sport », and one sport per federation. */
const schema = "ms6_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let club: string, affiliated: string, federation: string, hockeyFederation: string, president: Principal, coach: Principal, presidentB: Principal;

async function actor(org: string, role: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)', [userId, "Test " + role, userId + "@example.test"]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [org, userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id", [org, userId, role])).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  federation = (await db.query("INSERT INTO organization(name,kind) VALUES('Fédé','federation') RETURNING id")).rows[0].id;
  hockeyFederation = (await db.query("INSERT INTO organization(name,kind,sport) VALUES('Fédé Hockey','federation','powerchair_hockey') RETURNING id")).rows[0].id;
  club = (await db.query("INSERT INTO organization(name,kind,country_code) VALUES('Club libre','club','BE') RETURNING id")).rows[0].id;
  affiliated = (await db.query("INSERT INTO organization(name,kind,federation_id) VALUES('Club affilié','club',$1) RETURNING id", [federation])).rows[0].id;
  president = await actor(club, "club_president");
  coach = await actor(club, "coach");
  presidentB = await actor(affiliated, "club_president");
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

it("shows the sport, free to change while nothing was played, then locked", async () => {
  const v = await clubSportView(db, president);
  expect(v).toMatchObject({ sport: "powerchair_football", canEdit: true, locked: null, choices: ["powerchair_football", "powerchair_hockey"], offered: [], options: [] });
  expect((await clubSportView(db, coach)).canEdit).toBe(false);
  expect((await clubSportView(db, presidentB)).locked).toBe("federation");
  await db.query("INSERT INTO tournament(organization_id,name,year,format) VALUES($1,'Coupe',2026,'league')", [club]);
  expect((await clubSportView(db, president)).locked).toBe("played");
});

it("refuses a sport that is not open, a change in a federation's club, and unknown options", async () => {
  await expect(clubSportExecute(db, president, { action: "setSport", sport: "wheelchair_basketball" }, club)).rejects.toMatchObject({ code: "SPORT_NOT_OPEN" });
  await expect(clubSportExecute(db, presidentB, { action: "setSport", sport: "powerchair_football" }, affiliated)).rejects.toMatchObject({ code: "SPORT_FROM_FEDERATION" });
  await expect(clubSportExecute(db, coach, { action: "setOptions", options: [] }, club)).rejects.toMatchObject({ code: "FORBIDDEN" });
  // Powerchair football has no option of the doubt rule.
  await expect(clubSportExecute(db, president, { action: "setOptions", options: ["speed_check"] }, club)).rejects.toMatchObject({ code: "INVALID_INPUT" });
  expect(await clubSportExecute(db, president, { action: "setSport", sport: "powerchair_football" }, club)).toEqual({ ok: true });
  expect(await clubSportExecute(db, president, { action: "setOptions", options: [] }, club)).toEqual({ ok: true });
});

it("lists and asks only the federations of the club's sport", async () => {
  const view = await clubView(db, president);
  expect(view.federations.map((f) => f.id)).toEqual([federation]);
  await expect(clubExecute(db, president, { action: "identity", name: "Club libre", contactEmail: "", federationId: hockeyFederation }, club)).rejects.toMatchObject({ code: "SPORT_MISMATCH" });
  await clubExecute(db, president, { action: "identity", name: "Club libre", contactEmail: "", federationId: federation }, club);
  expect((await db.query("SELECT federation_request_id FROM organization WHERE id=$1", [club])).rows[0].federation_request_id).toBe(federation);
});
