import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { dashboardView } from "../../src/domains/dashboard/service";

/**
 * Refonte du design, étape 4 : le prochain match (pris dans l'agenda, avec
 * les réponses de son invitation) et la forme de l'équipe sur l'accueil ;
 * rien chez un autre club, rien dans une fédération.
 */
const schema = "dh_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let fed: string,
  clubA: string,
  clubB: string,
  team: string,
  eventId: string,
  matchId: string;
let presidentA: Principal, presidentB: Principal, federation: Principal;

async function actor(org: string, role: string, name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
    [userId, name, userId + "@example.test"],
  );
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query(
    'INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [sessionId, userId, randomUUID()],
  );
  const p = { userId, sessionId };
  await db.query(
    "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
    [org, userId],
  );
  const mandateId = (
    await db.query(
      "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id",
      [org, userId, role],
    )
  ).rows[0].id;
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const player = async (name: string) => {
  const person = (
    await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")
  ).rows[0].id;
  return (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name,birth_date,directory_roles) VALUES($1,$2,$3,'2010-01-01','{player}') RETURNING id",
      [clubA, person, name],
    )
  ).rows[0].id as string;
};

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  fed = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Fédération','federation') RETURNING id",
    )
  ).rows[0].id;
  clubA = (
    await db.query(
      "INSERT INTO organization(name,kind,federation_id) VALUES('Club A','club',$1) RETURNING id",
      [fed],
    )
  ).rows[0].id;
  clubB = (
    await db.query(
      "INSERT INTO organization(name,kind,federation_id) VALUES('Club B','club',$1) RETURNING id",
      [fed],
    )
  ).rows[0].id;
  presidentA = await actor(clubA, "club_president", "Présidente A");
  presidentB = await actor(clubB, "club_president", "Président B");
  federation = await actor(fed, "federation_president", "Fédération");
  const season = (
    await db.query(
      "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
      [clubA],
    )
  ).rows[0].id;
  team = (
    await db.query(
      "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Aigles') RETURNING id",
      [clubA, season],
    )
  ).rows[0].id;
  const series = (
    await db.query(
      "INSERT INTO calendar_series(organization_id,interval_days,occurrences,created_by) VALUES($1,0,1,$2) RETURNING id",
      [clubA, presidentA.userId],
    )
  ).rows[0].id;
  eventId = (
    await db.query(
      "INSERT INTO calendar_event(organization_id,series_id,ordinal,title,kind,timezone,starts_at,ends_at,local_start,local_end,team_id,responsible_user_id,visibility) VALUES($1,$2,1,'Match contre Lions','friendly','Europe/Brussels',now()+interval '3 days',now()+interval '3 days 2 hours','2026-12-12T14:00','2026-12-12T16:00',$3,$4,'organization') RETURNING id",
      [clubA, series, team, presidentA.userId],
    )
  ).rows[0].id;
  matchId = (
    await db.query(
      "INSERT INTO match(organization_id,team_id,opponent,home,kind,starts_at,venue,calendar_event_id,created_by) VALUES($1,$2,'Lions',true,'league',now()+interval '3 days','Hall de Jambes',$3,$4) RETURNING id",
      [clubA, team, eventId, presidentA.userId],
    )
  ).rows[0].id;
  const register = (
    await db.query(
      "INSERT INTO attendance_register(organization_id,event_id,deadline) VALUES($1,$2,now()+interval '2 days') RETURNING id",
      [clubA, eventId],
    )
  ).rows[0].id;
  const [a, b, c] = [
    await player("Ana"),
    await player("Bilal"),
    await player("Chloé"),
  ];
  await db.query(
    "INSERT INTO attendance_invitation(organization_id,register_id,profile_id,response) VALUES($1,$2,$3,'present'),($1,$2,$4,'absent'),($1,$2,$5,'none')",
    [clubA, register, a, b, c],
  );
  // Played, oldest first: a win, a draw, a loss.
  for (const [days, ours, theirs, who] of [
    [21, 3, 1, "Ours"],
    [14, 2, 2, "Loups"],
    [7, 0, 4, "Blue Lions"],
  ] as const)
    await db.query(
      "INSERT INTO match(organization_id,team_id,opponent,kind,starts_at,status,our_score,their_score,created_by) VALUES($1,$2,$3,'league',now()-make_interval(days=>$4),'played',$5,$6,$7)",
      [clubA, team, who, days, ours, theirs, presidentA.userId],
    );
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("shows the club its next match with the answers of its invitations, and the team's form", async () => {
  const d = await dashboardView(db, presidentA);
  expect(d.nextMatch).toMatchObject({
    id: matchId,
    eventId,
    opponent: "Lions",
    home: true,
    kind: "league",
    place: "Hall de Jambes",
    team: "Aigles",
    answers: { invited: 3, answered: 2, present: 1 },
  });
  expect(d.form?.team).toBe("Aigles");
  expect(d.form?.results.map((r) => [r.opponent, r.ours, r.theirs])).toEqual([
    ["Blue Lions", 0, 4],
    ["Loups", 2, 2],
    ["Ours", 3, 1],
  ]);
});

it("shows nothing of it to another club, and has no such block in a federation", async () => {
  const b = await dashboardView(db, presidentB);
  expect(b.nextMatch).toBeNull();
  expect(b.form).toBeNull();
  const f = await dashboardView(db, federation);
  expect(f.nextMatch).toBeUndefined();
  expect(f.form).toBeUndefined();
});

it("drops a cancelled match", async () => {
  await db.query("UPDATE match SET status='cancelled' WHERE id=$1", [matchId]);
  expect((await dashboardView(db, presidentA)).nextMatch).toBeNull();
  await db.query("UPDATE match SET status='scheduled' WHERE id=$1", [matchId]);
});
