import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Principal } from "../../src/domains/access/service";
import { consoleHome } from "../../src/domains/console/service";
import { homeExecute } from "../../src/domains/console/home";
import { addDays, defaultThresholds } from "../../src/domains/console/home-rules";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 6 (09/12/2026): the home page.
 * - six tiles, each leading to its screen only for who may open it;
 * - a line of « À faire » given to an operator, put off, brought back; never by
 *   a read-only operator, never to someone who is not an operator;
 * - the thresholds, changed by an owner only and journaled;
 * - « Ce qui s'est passé » shows what the operator may open, never a ticket's subject.
 */
const schema = "hubhome_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let club: string, owner: Principal, support: Principal, finance: Principal, reader: Principal, stranger: Principal;

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${randomUUID()}@example.test`]);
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
const today = async () => ((await db.query("SELECT ((now() AT TIME ZONE 'Europe/Brussels')::date)::text AS d")).rows[0] as { d: string }).d;

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Accueil','club') RETURNING id")).rows[0].id;
  owner = await operator("Olga Owner", "owner");
  support = await operator("Sam Support", "support");
  finance = await operator("Fanny Finance", "finance");
  reader = await operator("Rita Lecture", "readonly");
  stranger = await user("Pas gestionnaire");
  const asker = await user("Demandeur");
  await db.query("INSERT INTO support_ticket(user_id,organization_id,subject) VALUES($1,$2,'Sujet très personnel')", [asker.userId, club]);
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("gives six tiles, each leading to its screen only for who may open it", async () => {
  const home = await consoleHome(db, owner);
  expect(home.home.organizations.clubs).toBe(1);
  expect(home.home.payments).toMatchObject({ invoicesLate: 0, duesLate: 0 });
  expect(Object.keys(home.screens).sort()).toEqual(["incidents", "mails", "organizations", "payments", "players", "registrations"]);
  expect(Object.values(home.screens).every(Boolean)).toBe(true);
  expect(home.thresholds).toEqual(defaultThresholds);
  expect(home.canThresholds).toBe(true);
  const r = await consoleHome(db, reader);
  expect(r.canPlan).toBe(false);
  expect(r.canThresholds).toBe(false);
  const news = (await consoleHome(db, support)).news;
  expect(news.map((x) => x.kind)).toEqual(expect.arrayContaining(["organization", "ticket"]));
  expect(JSON.stringify(news)).not.toContain("Sujet très personnel");
});

it("gives a line to an operator, puts it off, brings it back", async () => {
  const d = await today();
  await homeExecute(db, support, { action: "todo", key: "noPresident", assignedTo: finance.userId, snoozedUntil: null });
  let s = (await consoleHome(db, owner)).todoStates.find((x) => x.key === "noPresident");
  expect(s).toMatchObject({ assignedTo: finance.userId, assignedName: "Fanny Finance", snoozedUntil: null });
  await homeExecute(db, support, { action: "todo", key: "noPresident", assignedTo: finance.userId, snoozedUntil: addDays(d, 5) });
  s = (await consoleHome(db, owner)).todoStates.find((x) => x.key === "noPresident");
  expect(s?.snoozedUntil).toBe(addDays(d, 5));
  // The rule still counts the club: putting off hides the line, it does not solve it.
  expect((await consoleHome(db, owner)).todos.find((x) => x.key === "noPresident")?.count).toBe(1);
  await homeExecute(db, support, { action: "todo", key: "noPresident", assignedTo: null, snoozedUntil: null });
  expect((await db.query("SELECT count(*)::int AS n FROM hub_todo_state")).rows[0].n).toBe(0);
});

it("refuses a day out of range, someone who is not an operator, a reader, a stranger", async () => {
  const d = await today();
  await expect(homeExecute(db, support, { action: "todo", key: "noDpa", assignedTo: null, snoozedUntil: d })).rejects.toMatchObject({ code: "SNOOZE_RANGE" });
  await expect(homeExecute(db, support, { action: "todo", key: "noDpa", assignedTo: null, snoozedUntil: addDays(d, 91) })).rejects.toMatchObject({ code: "SNOOZE_RANGE" });
  await expect(homeExecute(db, support, { action: "todo", key: "noDpa", assignedTo: stranger.userId, snoozedUntil: null })).rejects.toMatchObject({ code: "TODO_ASSIGNEE" });
  await expect(homeExecute(db, reader, { action: "todo", key: "noDpa", assignedTo: reader.userId, snoozedUntil: null })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(homeExecute(db, stranger, { action: "todo", key: "noDpa", assignedTo: null, snoozedUntil: addDays(d, 1) })).rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("lets an owner only change the thresholds, and journals it", async () => {
  const values = { ...defaultThresholds, mailsFailed7: 0, duesLate: 10 };
  await expect(homeExecute(db, support, { action: "thresholds", values })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await homeExecute(db, owner, { action: "thresholds", values });
  expect((await consoleHome(db, reader)).thresholds).toEqual(values);
  expect((await db.query("SELECT count(*)::int AS n FROM platform_action WHERE kind='home.thresholds' AND operator_id=$1", [owner.userId])).rows[0].n).toBe(1);
});
