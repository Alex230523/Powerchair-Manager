import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, workspace, type Principal } from "../../src/domains/access/service";
import { communicationExecute, communicationView } from "../../src/domains/console/communication";
import { newsExecute, newsView } from "../../src/domains/news/service";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 9 (11/12/2026): « Communication ».
 * - an announcement reaches the audience chosen, once per person, never the
 *   demo nor a suspended club, and only after the count it was shown;
 * - the banner shows on the pages of everyone, or of one federation and its clubs;
 * - a release note written in the hub joins « Nouveautés » once published.
 */
const schema = "hubcomm_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let fed: string, clubIn: string, clubOut: string, demo: string, suspended: string;
let presidentIn: Principal, coachIn: Principal, presidentOut: Principal, fedPresident: Principal, owner: Principal, finance: Principal, reader: Principal;

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query("INSERT INTO session(id,\"userId\",token,\"expiresAt\") VALUES($1,$2,$3,now()+interval '1 day')", [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
async function actor(org: string, role: string, name: string, p?: Principal) {
  p ??= await user(name);
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING", [org, p.userId]);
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

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  fed = await org("Fédération Annonces", "federation");
  clubIn = await org("Club Dedans", "club");
  clubOut = await org("Club Dehors", "club");
  demo = await org("Club Démo", "club");
  suspended = await org("Club Suspendu", "club");
  await db.query("UPDATE organization SET federation_id=$1 WHERE id=$2", [fed, clubIn]);
  await db.query("UPDATE organization SET is_demo=true WHERE id=$1", [demo]);
  presidentIn = await actor(clubIn, "club_president", "Présidente Dedans");
  coachIn = await actor(clubIn, "coach", "Coach Dedans");
  presidentOut = await actor(clubOut, "club_president", "Président Dehors");
  fedPresident = await actor(fed, "federation_president", "Présidente Fédé");
  await actor(demo, "club_president", "Président Démo");
  await actor(suspended, "club_president", "Président Suspendu");
  // The president of « Dedans » also coaches « Dehors »: one announcement, not two.
  await actor(clubOut, "coach", "", presidentIn);
  await db.query("UPDATE organization SET suspended_at=now() WHERE id=$1", [suspended]);
  owner = await operator("Olga Owner", "owner");
  finance = await operator("Fanny Finance", "finance");
  reader = await operator("Rita Lecture", "readonly");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

const everyone = { scope: "all" as const, federationId: null, countryCode: null, preset: "everyone" as const };
const texts = { fr: { title: "Maintenance samedi", body: "La plateforme sera indisponible samedi de 7 h à 8 h." } };

it("counts each person once, never the demo nor a suspended club", async () => {
  expect(await communicationExecute(db, reader, { action: "count", audience: everyone })).toEqual({ recipients: 4, organizations: 3 });
  expect(await communicationExecute(db, reader, { action: "count", audience: { ...everyone, scope: "federation", federationId: fed } })).toEqual({ recipients: 3, organizations: 2 });
  expect(await communicationExecute(db, reader, { action: "count", audience: { ...everyone, preset: "presidents" } })).toEqual({ recipients: 3, organizations: 3 });
  expect(await communicationExecute(db, reader, { action: "count", audience: { ...everyone, preset: "coaches" } })).toMatchObject({ recipients: 2 });
});

it("sends an announcement only by someone who may write, after the count it showed", async () => {
  await expect(communicationExecute(db, finance, { action: "announce", audience: everyone, texts, email: false, expected: 4 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(communicationExecute(db, owner, { action: "announce", audience: everyone, texts, email: false, expected: 3 })).rejects.toMatchObject({ code: "RECIPIENTS_CHANGED" });
  await expect(communicationExecute(db, owner, { action: "announce", audience: { ...everyone, preset: "referees" }, texts, email: false, expected: 1 })).rejects.toMatchObject({ code: "NO_RECIPIENTS" });
  const sent = await communicationExecute(db, owner, { action: "announce", audience: { ...everyone, scope: "federation", federationId: fed }, texts, email: true, expected: 3 });
  expect(sent).toMatchObject({ recipients: 3 });
  const notes = (await db.query("SELECT recipient_user_id,title FROM app_notification WHERE resource_type='announcement'")).rows;
  expect(notes.map((n) => n.recipient_user_id).sort()).toEqual([presidentIn.userId, coachIn.userId, fedPresident.userId].sort());
  expect(notes.every((n) => n.title === "Maintenance samedi")).toBe(true);
  expect(Number((await db.query("SELECT count(*) FROM mail_job WHERE resource_type='announcement'")).rows[0].count)).toBe(3);
  // The journal keeps the audience and the count, never the people nor the text.
  const action = (await db.query("SELECT payload FROM platform_action WHERE kind='announcement.send'")).rows[0].payload;
  expect(action).toMatchObject({ scope: "federation", recipients: 3, email: true });
  expect(JSON.stringify(action)).not.toContain("Maintenance");
  const view = await communicationView(db, reader);
  expect(view.canWrite).toBe(false);
  expect(view.announcements[0]).toMatchObject({ title: "Maintenance samedi", recipients: 3, federation: "Fédération Annonces", preset: "everyone" });
});

it("sends without mail when the hub chose the notification only", async () => {
  const before = Number((await db.query("SELECT count(*) FROM mail_job")).rows[0].count);
  await communicationExecute(db, owner, { action: "announce", audience: { ...everyone, scope: "federation", federationId: fed, preset: "presidents" }, texts: { fr: { title: "Un mot aux présidents", body: "Merci pour cette belle saison à tous." } }, email: false, expected: 2 });
  expect(Number((await db.query("SELECT count(*) FROM mail_job")).rows[0].count)).toBe(before);
  expect(Number((await db.query("SELECT count(*) FROM app_notification WHERE title='Un mot aux présidents'")).rows[0].count)).toBe(2);
});

it("shows the banner to everyone, or to a federation and its clubs only", async () => {
  const now = Date.now();
  await expect(
    communicationExecute(db, owner, { action: "banner", federationId: null, level: "info", texts: { fr: "Trop tard pour ce bandeau" }, startsAt: new Date(now - 7200000).toISOString(), endsAt: new Date(now - 3600000).toISOString() }),
  ).rejects.toMatchObject({ code: "PERIOD_PAST" });
  const { id } = (await communicationExecute(db, owner, { action: "banner", federationId: fed, level: "warning", texts: { fr: "Assemblée de la fédération lundi", nl: "Algemene vergadering maandag" }, startsAt: new Date(now - 60000).toISOString(), endsAt: new Date(now + 3600000).toISOString() })) as { id: string };
  expect((await workspace(db, coachIn, { brief: true })).banner).toMatchObject({ level: "warning", texts: { fr: "Assemblée de la fédération lundi" } });
  expect((await workspace(db, fedPresident, { brief: true })).banner).toMatchObject({ id });
  expect((await workspace(db, presidentOut, { brief: true })).banner).toBeNull();
  await communicationExecute(db, owner, { action: "banner", federationId: null, level: "info", texts: { fr: "Mise à jour samedi entre 7 h et 8 h" }, startsAt: new Date(now - 60000).toISOString(), endsAt: new Date(now + 3600000).toISOString() });
  expect((await workspace(db, presidentOut, { brief: true })).banner).toMatchObject({ texts: { fr: "Mise à jour samedi entre 7 h et 8 h" } });
  // The federation's own banner wins over the general one in its clubs.
  expect((await workspace(db, coachIn, { brief: true })).banner).toMatchObject({ id });
  await communicationExecute(db, owner, { action: "bannerStop", id });
  expect((await workspace(db, coachIn, { brief: true })).banner).toMatchObject({ texts: { fr: "Mise à jour samedi entre 7 h et 8 h" } });
});

it("adds a release note to « Nouveautés » once published, and takes it off when withdrawn", async () => {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
  const { id } = (await communicationExecute(db, owner, { action: "release", day, roles: ["president"], link: "/dues", texts: { fr: { title: "Relances plus claires", text: "Les relances de cotisation disent maintenant le montant et la date." } } })) as { id: string };
  expect(id).toMatch(/^\d{4}-\d{2}-\d{2}-hub-[a-z0-9]+$/);
  const has = async (p: Principal) => (await newsView(db, p, false, day)).entries.some((e) => e.id === id);
  expect(await has(presidentOut)).toBe(false);
  await communicationExecute(db, owner, { action: "releasePublish", id });
  expect(await has(presidentOut)).toBe(true);
  expect(await has(coachIn)).toBe(false);
  const entry = (await newsView(db, presidentOut, false, day)).entries.find((e) => e.id === id)!;
  // Dutch and English fall back to the French the hub wrote.
  expect(entry.nl.title).toBe("Relances plus claires");
  expect((await newsExecute(db, presidentOut, { action: "read", ids: [id] })).read).toBe(1);
  expect((await communicationView(db, owner)).releases[0]).toMatchObject({ id, read: 1 });
  await communicationExecute(db, owner, { action: "releaseWithdraw", id });
  expect(await has(presidentOut)).toBe(false);
});
