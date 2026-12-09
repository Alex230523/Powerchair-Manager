import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import type { Principal } from "../../src/domains/access/service";
import { consoleCommand, consoleExecute, consoleHome, consoleOrganization } from "../../src/domains/console/service";
import { contactCard, contactCommand, contactExecute, contactList, partnerCommand, partnerExecute, partnersView, prefillFrom } from "../../src/domains/console/contacts";
import { sylasTasks } from "../../src/domains/sylas/service";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 3 (06/12/2026), on the real database: the platform's contact
 * book. It opens prefilled (public organisations, providers), never reads a
 * club's contacts, follows clients live, writes exchanges and next actions,
 * turns a prospect into a client, proposes to erase a person after three
 * years, and brings its due items into « À faire » and SYLAS.
 */
const schema = "hubbook_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let owner: Principal, support: Principal, finance: Principal, readonly: Principal, club: string;
const base = { tab: "prospects" as const, q: "", country: "", region: "", disability: "", status: "" };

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
const person = (name: string, extra: Record<string, unknown> = {}) => contactCommand.parse({ action: "create", category: "prospect", kind: "person", name, email: "camille@example.test", phone: "0470 00 00 00", ...extra });

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  owner = await operator("Alex", "owner");
  support = await operator("Sam", "support");
  finance = await operator("Fin", "finance");
  readonly = await operator("Lou", "readonly");
  club = (await db.query("INSERT INTO organization(name,kind,province) VALUES('Club Réel','club','namur') RETURNING id")).rows[0].id;
  await db.query("INSERT INTO organization(name,kind,is_demo) VALUES('Club Démo','club',true)");
  // A club's own contact book: never read by the hub.
  if ((await db.query("SELECT to_regclass('contact') AS t")).rows[0].t)
    await db.query("INSERT INTO contact(organization_id,full_name) VALUES($1,'Sponsor Secret')", [club]).catch(() => undefined);
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("opens prefilled with public organisations and the providers, never a person nor a club's contact", async () => {
  const list = await contactList(db, readonly, base);
  const names = list.rows.map((r) => r.name);
  expect(names).toEqual(expect.arrayContaining(["Sportéa (anciennement FéMA)", "Ligue Handisport Francophone (LHF)", "FIPFA", "Fédération Française Handisport"]));
  expect(list.rows.every((r) => r.kind === "organization")).toBe(true);
  expect(names).not.toContain("Sponsor Secret");
  // Filters like Sportéa's club search.
  expect((await contactList(db, readonly, { ...base, region: "Flandre" })).rows.map((r) => r.name)).toEqual(["G-sport Vlaanderen (ancien Parantee-Psylos)"]);
  expect((await contactList(db, readonly, { ...base, country: "INT" })).rows.length).toBe(6);
  const partners = await partnersView(db, readonly);
  expect(partners.partners.map((p) => [p.name, p.touches_data])).toEqual(expect.arrayContaining([["Vercel", true], ["Neon", true], ["Brevo", true], ["Mollie", true], ["Anthropic", true]]));
  expect(partners.canEdit).toBe(false);
});

it("lists clients live, without the demonstration, and follows one from its page", async () => {
  const clients = await contactList(db, support, { ...base, tab: "clients" });
  expect(clients.rows.map((r) => [r.name, r.region, r.status])).toEqual([["Club Réel", "Namur", "client"]]);
  await expect(contactExecute(db, finance, contactCommand.parse({ action: "follow", organizationId: club, status: "client", nextAction: "Appeler", nextActionOn: "2020-01-01" }))).rejects.toMatchObject({ code: "FORBIDDEN" });
  await contactExecute(db, support, contactCommand.parse({ action: "follow", organizationId: club, status: "client", nextAction: "Appeler le président", nextActionOn: "2020-01-01" }));
  await contactExecute(db, support, contactCommand.parse({ action: "exchange", organizationId: club, kind: "call", happenedOn: "2026-12-01", summary: "Questions sur la saison." }));
  const page = await consoleOrganization(db, support, club);
  expect(page.followUp).toMatchObject({ status: "client", next_action: "Appeler le président", next_action_on: "2020-01-01" });
  expect(page.followUp.exchanges.map((e) => e.summary)).toEqual(["Questions sur la saison."]);
  const row = (await contactList(db, support, { ...base, tab: "clients" })).rows[0];
  expect(row).toMatchObject({ last_exchange_kind: "call", last_exchange_by: "Sam" });
  // Due today or before: in « À faire », with the address of the page.
  const todo = (await consoleHome(db, owner)).todos.find((t) => t.key === "contactsDue")!;
  expect(todo.organizations).toEqual([{ id: club, name: "Club Réel", href: `/console/organizations/${club}` }]);
});

it("writes a prospect with its people, hides their e-mail from read only, and erases a person after three years", async () => {
  const org = (await contactExecute(db, support, contactCommand.parse({ action: "create", category: "prospect", kind: "organization", name: "Club Hockey Test", sports: "Powerchair hockey", countryCode: "BE", region: "Liège", disabilities: ["motor"] }))) as { id: string };
  const p = (await contactExecute(db, support, person("Camille Test", { parentId: org.id, role: "Présidente" }))) as { id: string };
  expect((await contactCard(db, support, org.id)).people).toEqual([expect.objectContaining({ name: "Camille Test", email: "camille@example.test" })]);
  expect((await contactCard(db, readonly, org.id)).people[0]).toMatchObject({ email: "", phone: "" });
  expect((await contactCard(db, readonly, p.id)).card).toMatchObject({ email: "", phone: "" });
  await expect(contactExecute(db, readonly, person("Lou"))).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect((await contactList(db, support, { ...base, disability: "motor" })).rows.map((r) => [r.name, r.people])).toEqual([["Club Hockey Test", 1]]);
  // An exchange moves « à contacter » to « contacté ».
  await contactExecute(db, support, contactCommand.parse({ action: "exchange", contactId: org.id, kind: "email", summary: "Présentation envoyée." }));
  expect((await contactCard(db, support, org.id)).card.status).toBe("contacted");
  // Three years without news: proposed for erasure, in « À faire » and to SYLAS without the name.
  await db.query("UPDATE hub_contact SET created_at=now()-interval '4 years' WHERE id=$1", [p.id]);
  expect((await contactCard(db, support, p.id)).card.stale).toBe(true);
  expect((await consoleHome(db, owner)).todos.find((t) => t.key === "contactsToErase")!.count).toBe(1);
  const tasks = await sylasTasks(db, { after: null, updatedSince: null, limit: 100 }, { BETTER_AUTH_URL: "https://pfm.example" });
  const erase = tasks.items.find((t) => t.id === `contactsToErase:${p.id}`)!;
  expect(erase.title).not.toContain("Camille");
  await contactExecute(db, support, contactCommand.parse({ action: "delete", id: p.id }));
  expect((await contactCard(db, support, org.id)).people).toEqual([]);
  // A client's card is never erased from the book.
  const clientCard = (await db.query("SELECT id FROM hub_contact WHERE organization_id=$1", [club])).rows[0].id;
  await expect(contactExecute(db, support, contactCommand.parse({ action: "delete", id: clientCard }))).rejects.toMatchObject({ code: "NOT_FOUND" });
});

it("turns a prospect into a client with « Devenu client »", async () => {
  const sportea = (await db.query("SELECT id FROM hub_contact WHERE name='Sportéa (anciennement FéMA)'")).rows[0].id as string;
  const pre = await prefillFrom(db, support, sportea);
  expect(pre).toMatchObject({ name: "Sportéa (anciennement FéMA)", kind: "federation", countryCode: "BE" });
  const out = (await consoleExecute(
    db,
    support,
    consoleCommand.parse({ action: "createOrganization", kind: pre.kind, name: "Sportéa", countryCode: "BE", president: { firstName: "A", lastName: "B", email: "sportea@example.test" }, contactId: sportea }),
  )) as { id: string };
  expect((await db.query("SELECT category,status,organization_id FROM hub_contact WHERE id=$1", [sportea])).rows[0]).toEqual({ category: "client", status: "client", organization_id: out.id });
  expect((await contactList(db, support, base)).rows.map((r) => r.name)).not.toContain("Sportéa (anciennement FéMA)");
  // Its card cannot become another organisation's.
  await expect(prefillFrom(db, support, sportea)).rejects.toMatchObject({ code: "NOT_FOUND" });
});

it("keeps the partners: owner and finance write, the notice arrives in « À faire »", async () => {
  await expect(partnerExecute(db, support, partnerCommand.parse({ action: "save", name: "Test" }))).rejects.toMatchObject({ code: "FORBIDDEN" });
  const id = ((await partnerExecute(db, finance, partnerCommand.parse({ action: "save", name: "Hébergeur Test", service: "Serveur", costCents: 2000, period: "month", contractUntil: "2026-12-20", noticeDays: 30, touchesData: true }))) as { id: string }).id;
  await expect(partnerExecute(db, owner, partnerCommand.parse({ action: "save", name: "Vercel" }))).rejects.toMatchObject({ code: "NAME_TAKEN" });
  const todo = (await consoleHome(db, owner)).todos.find((t) => t.key === "partnersNotice")!;
  expect(todo.organizations.map((x) => x.name)).toContain("Hébergeur Test");
  await partnerExecute(db, owner, partnerCommand.parse({ action: "end", id, endedOn: "2026-12-06" }));
  expect((await consoleHome(db, owner)).todos.find((t) => t.key === "partnersNotice")!.count).toBe(0);
  expect((await db.query("SELECT kind FROM platform_action WHERE kind LIKE 'partner.%' ORDER BY created_at")).rows.map((r) => r.kind)).toEqual(["partner.saved", "partner.ended"]);
});
