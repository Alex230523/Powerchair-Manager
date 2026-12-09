import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Principal } from "../../src/domains/access/service";
import { consoleErrors, consoleJournal, consoleJournalCsv, consoleSwitches, journalFilters, technicalExecute } from "../../src/domains/console/technical";
import { recordError } from "../../src/domains/jobs/app-errors";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 7 (09/12/2026): « Technique et sécurité ».
 * - the journal mixes the managers' actions and the security events, filters them, exports them (and journals the export);
 * - an error is counted once per kind and place, without a personal datum, and comes back after « résolu »;
 * - only a mail that certainly failed is sent again;
 * - a switch cuts a module for one club, a federation's clubs or everyone; the club's own choice stays apart.
 */
const schema = "hubtech_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let fed: string, club: string, other: string, owner: Principal, support: Principal, reader: Principal;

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
const modules = async (id: string) =>
  (await db.query("SELECT disabled_modules,own_disabled_modules FROM organization WHERE id=$1", [id])).rows[0] as { disabled_modules: string[]; own_disabled_modules: string[] };
async function failedMail(state: string) {
  const d = (await db.query("INSERT INTO notification_dispatch(organization_id,dedupe_key) VALUES($1,$2) RETURNING id", [club, randomUUID()])).rows[0].id;
  return (
    await db.query(
      "INSERT INTO mail_job(dispatch_id,organization_id,recipient_user_id,kind,category,resource_type,resource_id,locale,template_version,payload_ciphertext,dedupe_key,state,error_code) VALUES($1,$2,'u','invitation','administrative','invitation','r','fr',1,'x',$3,$4,'smtp') RETURNING id",
      [d, club, randomUUID(), state],
    )
  ).rows[0].id as string;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  fed = (await db.query("INSERT INTO organization(name,kind) VALUES('Fédé Tech','federation') RETURNING id")).rows[0].id;
  club = (await db.query("INSERT INTO organization(name,kind,federation_id,disabled_modules) VALUES('Club Tech','club',$1,'{statistics}') RETURNING id", [fed])).rows[0].id;
  other = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Seul','club') RETURNING id")).rows[0].id;
  owner = await operator("Olga Owner", "owner");
  support = await operator("Sam Support", "support");
  reader = await operator("Rita Lecture", "readonly");
  await db.query("INSERT INTO security_event(kind,severity,source,organization_id,details) VALUES('login.failed','warning','auth',$1,'{\"email\":\"secret@example.test\"}')", [club]);
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("starts a club's own choice from what it had switched off", async () => {
  expect(await modules(club)).toEqual({ disabled_modules: ["statistics"], own_disabled_modules: ["statistics"] });
});

it("cuts a module for a federation's clubs, keeps the club's own choice apart, and gives it back", async () => {
  await expect(technicalExecute(db, support, { action: "switchOrganization", organizationId: fed, module: "finance", off: true, reason: "Contrôle des comptes" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await technicalExecute(db, owner, { action: "switchOrganization", organizationId: fed, module: "finance", off: true, reason: "Contrôle des comptes" });
  expect((await modules(club)).disabled_modules.sort()).toEqual(["finance", "statistics"]);
  expect((await modules(club)).own_disabled_modules).toEqual(["statistics"]);
  expect((await modules(other)).disabled_modules).toEqual([]);
  // The club switches its statistics back on: finance stays cut by the platform.
  await db.query("UPDATE organization SET own_disabled_modules='{}' WHERE id=$1", [club]);
  expect((await modules(club)).disabled_modules).toEqual(["finance"]);
  // An old path writing disabled_modules writes the club's own choice.
  await db.query("UPDATE organization SET disabled_modules='{trips}' WHERE id=$1", [club]);
  expect(await modules(club)).toEqual({ disabled_modules: ["finance", "trips"], own_disabled_modules: ["trips"] });
  const s = await consoleSwitches(db, reader);
  expect(s.canWrite).toBe(false);
  expect(s.organizations.find((o) => o.id === fed)?.reasons).toEqual([{ module: "finance", reason: "Contrôle des comptes" }]);
  await technicalExecute(db, owner, { action: "switchOrganization", organizationId: fed, module: "finance", off: false, reason: "Contrôle terminé" });
  expect((await modules(club)).disabled_modules).toEqual(["trips"]);
});

it("cuts a module for everyone, new organisations included, then gives it back", async () => {
  await technicalExecute(db, owner, { action: "switchAll", module: "matches", off: true, reason: "Panne du calendrier" });
  expect((await modules(other)).disabled_modules).toEqual(["matches"]);
  const late = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Tardif','club') RETURNING id")).rows[0].id;
  expect((await modules(late)).disabled_modules).toEqual(["matches"]);
  expect((await modules(late)).own_disabled_modules).toEqual([]);
  await technicalExecute(db, owner, { action: "switchAll", module: "matches", off: false, reason: "Panne réparée" });
  expect((await modules(other)).disabled_modules).toEqual([]);
  expect((await modules(club)).disabled_modules).toEqual(["trips"]);
});

it("mixes the hub's actions and the security events in one journal, filters it and journals its export", async () => {
  const all = await consoleJournal(db, reader, journalFilters.parse({}));
  expect(all.lines.map((l) => l.action)).toEqual(expect.arrayContaining(["switch.off", "switch.on", "login.failed"]));
  expect(JSON.stringify(all)).not.toContain("secret@example.test");
  const hub = await consoleJournal(db, reader, journalFilters.parse({ source: "hub", person: "olga", organization: "Fédé" }));
  expect(hub.lines.length).toBe(2);
  expect(hub.lines.every((l) => l.source === "hub" && l.person === "Olga Owner")).toBe(true);
  const none = await consoleJournal(db, reader, journalFilters.parse({ from: "2000-01-01", to: "2000-01-02" }));
  expect(none.lines).toEqual([]);
  const csv = await consoleJournalCsv(db, reader, journalFilters.parse({ action: "login" }), ["Quand", "Source", "Qui", "Action", "Organisation", "Gravité", "Raison"]);
  expect(csv.split("\n")[0]).toContain("Quand");
  expect(csv).toContain("login.failed");
  expect((await db.query("SELECT count(*)::int AS n FROM platform_action WHERE kind='journal.export'")).rows[0].n).toBe(1);
});

it("counts an error once per kind and place, without a personal datum, and opens it again when it comes back", async () => {
  await recordError(db, { place: "/api/x", name: "TypeError", message: "no user 12 (anne@example.test)" });
  await recordError(db, { place: "/api/x", name: "TypeError", message: "no user 98 (paul@example.test)" });
  let e = await consoleErrors(db, support);
  expect(e.errors).toHaveLength(1);
  expect(e.errors[0]).toMatchObject({ count: 2, message: "no user <n> (<e-mail>)" });
  await expect(technicalExecute(db, reader, { action: "resolveError", fingerprint: e.errors[0].fingerprint })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await technicalExecute(db, support, { action: "resolveError", fingerprint: e.errors[0].fingerprint });
  expect((await consoleErrors(db, support)).errors[0].resolved_at).not.toBeNull();
  await recordError(db, { place: "/api/x", name: "TypeError", message: "no user 5 (zoe@example.test)" });
  e = await consoleErrors(db, support);
  expect(e.errors[0]).toMatchObject({ count: 3, resolved_at: null });
});

it("sends again only a mail that certainly failed, and journals it", async () => {
  const failed = await failedMail("failed"),
    uncertain = await failedMail("uncertain");
  const e = await consoleErrors(db, support);
  expect(e.failed.map((m) => m.id).sort()).toEqual([failed, uncertain].sort());
  expect(JSON.stringify(e.failed)).not.toContain("recipient");
  await expect(technicalExecute(db, support, { action: "retryMail", id: uncertain })).rejects.toMatchObject({ code: "MAIL_NOT_FAILED" });
  await technicalExecute(db, support, { action: "retryMail", id: failed });
  expect((await db.query("SELECT state FROM mail_job WHERE id=$1", [failed])).rows[0].state).toBe("pending");
  expect((await db.query("SELECT count(*)::int AS n FROM platform_action WHERE kind='mail.retry'")).rows[0].n).toBe(1);
});
