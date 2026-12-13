import { beforeAll, afterAll, it, expect, vi } from "vitest";
import { Client, Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { syncSources } from "../../src/domains/tasks/sources";
import {
  governanceExecute,
  governanceView,
} from "../../src/domains/club/governance";
import { brusselsToday } from "../../src/domains/people/service";

/**
 * 06/12/2026: a player who drifts away becomes a task for the team's
 * coaches; the dashboard's piles (a register left open, an equipment
 * request, minors without a guardian) reach the to-do too and close by
 * themselves; another club sees none of it.
 */
const schema = "todosrc_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let clubA: string,
  clubB: string,
  presidentA: Principal,
  team: string,
  coach: string,
  lou: string,
  series: string;
const today = brusselsToday();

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
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
const sync = async (org: string) => {
  const c = await db.connect();
  try {
    return await syncSources(c, org);
  } finally {
    c.release();
  }
};
/** A directory entry without an account: a person row of its own. */
const profile = async (name: string, roles: string, birth: string | null) => {
  const person = (
    await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")
  ).rows[0].id;
  return (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name,directory_roles,birth_date) VALUES($1,$2,$3,$4,$5::date) RETURNING id",
      [clubA, person, name, roles, birth],
    )
  ).rows[0].id as string;
};
const tasks = async (org: string, kind: string) =>
  (
    await db.query(
      "SELECT id,status,auto_closed,responsible_id,event_id::text,source_params FROM task WHERE organization_id=$1 AND source_kind=$2 ORDER BY created_at",
      [org, kind],
    )
  ).rows;
/** A finished session `daysAgo` days ago, Lou marked `actual`; the register closed unless said otherwise. */
async function session(daysAgo: number, actual: string, open = false) {
  const n = (
    await db.query(
      "SELECT count(*)::int AS n FROM calendar_event WHERE series_id=$1",
      [series],
    )
  ).rows[0].n;
  const event = (
    await db.query(
      "INSERT INTO calendar_event(organization_id,series_id,ordinal,title,kind,timezone,starts_at,ends_at,local_start,local_end,team_id,responsible_user_id,visibility) VALUES($1,$2,$3,'Entraînement','training','Europe/Brussels',now()-$4::int*interval '1 day',now()-$4::int*interval '1 day'+interval '1 hour','2026-10-19T18:30','2026-10-19T19:30',$5,$6,'organization') RETURNING id",
      [clubA, series, n + 1, daysAgo, team, presidentA.userId],
    )
  ).rows[0].id;
  const register = (
    await db.query(
      "INSERT INTO attendance_register(organization_id,event_id,deadline,closed_at) VALUES($1,$2,now()-interval '30 days',CASE WHEN $3 THEN NULL ELSE now() END) RETURNING id",
      [clubA, event, open],
    )
  ).rows[0].id;
  await db.query(
    "INSERT INTO attendance_invitation(organization_id,register_id,profile_id,actual) VALUES($1,$2,$3,$4)",
    [clubA, register, lou, actual],
  );
  return { event, register };
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  clubA = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id",
    )
  ).rows[0].id;
  clubB = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id",
    )
  ).rows[0].id;
  presidentA = await actor(clubA, "club_president", "Présidente A");
  await actor(clubB, "club_president", "Président B");
  const season = (
    await db.query(
      "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'Saison',$2::date-200,$2::date+100) RETURNING id",
      [clubA, today],
    )
  ).rows[0].id;
  team = (
    await db.query(
      "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Équipe A') RETURNING id",
      [clubA, season],
    )
  ).rows[0].id;
  coach = await profile("Coach A", "{coach}", null);
  lou = await profile("Lou Martin", "{player}", "1990-01-01");
  await db.query(
    "INSERT INTO team_membership(organization_id,team_id,profile_id,role,starts_on) VALUES($1,$2,$3,'coach',$5::date-200),($1,$2,$4,'player',$5::date-200)",
    [clubA, team, coach, lou, today],
  );
  series = (
    await db.query(
      "INSERT INTO calendar_series(organization_id,interval_days,occurrences,created_by) VALUES($1,0,1,$2) RETURNING id",
      [clubA, presidentA.userId],
    )
  ).rows[0].id;
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("tells the coaches when a player misses three sessions in a row, not for an excused one, and closes when the player is back", async () => {
  await session(40, "present");
  await session(30, "absent");
  await session(20, "excused");
  await session(14, "absent");
  await sync(clubA);
  expect(await tasks(clubA, "playerDropoutStreak")).toEqual([]);
  await session(7, "absent");
  await sync(clubA);
  await sync(clubA);
  const [t] = await tasks(clubA, "playerDropoutStreak");
  expect((await tasks(clubA, "playerDropoutStreak")).length).toBe(1);
  expect([
    t.status,
    t.responsible_id,
    t.source_params.n,
    t.source_params.profile,
    t.source_params.about,
  ]).toEqual(["todo", coach, 3, lou, "Lou Martin · Équipe A"]);
  await session(3, "late");
  await sync(clubA);
  const [back] = await tasks(clubA, "playerDropoutStreak");
  expect([back.status, back.auto_closed]).toEqual(["done", true]);
  // Club B sees nothing of it.
  await sync(clubB);
  expect(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM task WHERE organization_id=$1 AND source_kind LIKE 'playerDropout%'",
        [clubB],
      )
    ).rows[0].n,
  ).toBe(0);
});

it("follows the club's setting, and turns off", async () => {
  await session(2, "absent");
  await session(1, "absent");
  const view = await governanceView(db, presidentA);
  expect(view.dropout).toEqual({ on: true, rate: 50, after: 6, streak: 3 });
  await governanceExecute(
    db,
    presidentA,
    { action: "dropout", rules: { on: true, rate: 50, after: 6, streak: 2 } },
    clubA,
  );
  await sync(clubA);
  expect(
    (await tasks(clubA, "playerDropoutStreak")).filter(
      (t) => t.status === "todo",
    ).length,
  ).toBe(1);
  await governanceExecute(
    db,
    presidentA,
    { action: "dropout", rules: { on: false, rate: 50, after: 6, streak: 2 } },
    clubA,
  );
  await sync(clubA);
  expect(
    (await tasks(clubA, "playerDropoutStreak")).filter(
      (t) => t.status === "todo",
    ).length,
  ).toBe(0);
});

it("brings a register left open, an equipment request and minors without a guardian into the to-do", async () => {
  const { event, register } = await session(2, "present", true);
  const wish = (
    await db.query(
      "INSERT INTO equipment_wish(organization_id,title,requested_by) VALUES($1,'Ballon de 33 cm',$2) RETURNING id",
      [clubA, presidentA.userId],
    )
  ).rows[0].id;
  await profile("Alix", "{player}", "2014-06-01");
  await profile("Noé", "{player}", "2013-06-01");
  await sync(clubA);
  const [reg] = await tasks(clubA, "registerClose");
  expect([reg.status, reg.event_id, reg.responsible_id]).toEqual([
    "todo",
    event,
    coach,
  ]);
  expect(
    (await tasks(clubA, "equipmentWish")).map((t) => t.source_params.about),
  ).toEqual(["Ballon de 33 cm"]);
  expect(
    (await tasks(clubA, "minorsGuardian")).map((t) => t.source_params.about),
  ).toEqual(["2"]);
  // The count moves with the pile.
  await db.query(
    "UPDATE club_person SET status='inactive' WHERE organization_id=$1 AND full_name='Noé'",
    [clubA],
  );
  await sync(clubA);
  expect(
    (await tasks(clubA, "minorsGuardian")).map((t) => [
      t.status,
      t.source_params.about,
    ]),
  ).toEqual([["todo", "1"]]);
  // Handled where they live: each closes by itself.
  await db.query("UPDATE attendance_register SET closed_at=now() WHERE id=$1", [
    register,
  ]);
  await db.query("UPDATE equipment_wish SET status='approved' WHERE id=$1", [
    wish,
  ]);
  await sync(clubA);
  expect((await tasks(clubA, "registerClose")).map((t) => t.status)).toEqual([
    "done",
  ]);
  expect((await tasks(clubA, "equipmentWish")).map((t) => t.status)).toEqual([
    "done",
  ]);
});
it("sends no insert when every automatic task already exists", async () => {
  // Performance, step 8 (docs/PERFORMANCE.md): the to-do runs this on every visit.
  await sync(clubA);
  const spy = vi.spyOn(Client.prototype, "query");
  try {
    expect((await sync(clubA)).created).toBe(0);
    const inserts = spy.mock.calls.filter(([q]) => typeof q === "string" && q.includes("INSERT INTO task("));
    expect(inserts).toHaveLength(0);
  } finally {
    spy.mockRestore();
  }
});
