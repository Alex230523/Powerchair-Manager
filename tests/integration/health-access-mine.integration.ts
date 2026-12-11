import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { myDataExport, myHealthAccess } from "../../src/domains/privacy/service";

/**
 * docs/CHIFFREMENT-SANTE.md, étape 4b : « qui a consulté mon dossier ».
 * Le joueur majeur voit les lectures de sa santé ; le représentant légal,
 * celles de l'enfant tant qu'il est mineur ; un mineur ne voit pas la carte ;
 * personne ne voit ses propres lectures ni le dossier d'un autre.
 */
const schema = "healthmine_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
let club: string;
const u: Record<string, string> = {},
  f: Record<string, string> = {};
const principal = (userId: string) => ({ userId, sessionId: randomUUID() });

async function account(name: string) {
  const id = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [id, name, `${id}@example.test`]);
  const person = (await db.query("INSERT INTO person(user_id,identity_code) VALUES($1,$2) RETURNING id", [id, "PFM-" + randomBytes(5).toString("hex").toUpperCase()])).rows[0].id as string;
  return { id, person };
}
async function file(name: string, person: string | null, years: number) {
  const pid = person ?? (await db.query("INSERT INTO person(identity_code) VALUES($1) RETURNING id", ["PFM-" + randomBytes(5).toString("hex").toUpperCase()])).rows[0].id;
  return (await db.query("INSERT INTO club_person(organization_id,person_id,full_name,birth_date) VALUES($1,$2,$3,CURRENT_DATE-make_interval(years=>$4)) RETURNING id", [club, pid, name, years])).rows[0].id as string;
}
const read = (actor: string, profile: string, kind = "player_health") => db.query("INSERT INTO sensitive_access_log(organization_id,actor_id,profile_id,kind) VALUES($1,$2,$3,$4)", [club, actor, profile, kind]);

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const x of (await readdir("db/migrations")).filter((x) => x.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + x, "utf8"));
  club = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Dossier','club') RETURNING id")).rows[0].id;
  const adult = await account("Alice Majeure"),
    parent = await account("Paul Parent"),
    teen = await account("Théo Mineur"),
    coach = await account("Coach Carla"),
    support = await account("Sam Support");
  Object.assign(u, { adult: adult.id, parent: parent.id, teen: teen.id, coach: coach.id, support: support.id });
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'support')", [support.id]);
  f.adult = await file("Alice Majeure", adult.person, 30);
  f.parent = await file("Paul Parent", parent.person, 45);
  f.teen = await file("Théo Mineur", teen.person, 15);
  f.other = await file("Autre Joueur", null, 25);
  await db.query("INSERT INTO guardian_relationship(organization_id,guardian_profile_id,subject_profile_id,kind,can_view,authorization_note,verified_by) VALUES($1,$2,$3,'legal_verified',true,'Parent vérifié',$4)", [club, f.parent, f.teen, coach.id]);
  await read(coach.id, f.adult);
  await read(u.adult, f.adult); // sa propre lecture
  await read(coach.id, f.teen, "player_support");
  await read(support.id, f.teen, "support_masked");
  await read(coach.id, f.other);
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("le joueur majeur voit qui a lu sa santé, sans ses propres lectures", async () => {
  const v = await myHealthAccess(db, principal(u.adult));
  expect(v.files).toBe(1);
  expect(v.rows.map((r) => [r.actor, r.kind, r.own, r.club])).toEqual([["Coach Carla", "player_health", true, "Club Dossier"]]);
});

it("le représentant légal voit les lectures du dossier de l'enfant, équipe de la plateforme comprise", async () => {
  const v = await myHealthAccess(db, principal(u.parent));
  // Son propre dossier (majeur) et celui de l'enfant.
  expect(v.files).toBe(2);
  expect(v.rows.map((r) => [r.actor, r.kind, r.person, r.platform]).sort()).toEqual([
    ["Coach Carla", "player_support", "Théo Mineur", false],
    ["Sam Support", "support_masked", "Théo Mineur", true],
  ]);
  // Dans « Mes données » aussi.
  expect((await myDataExport(db, principal(u.parent))).healthAccess).toHaveLength(2);
});

it("un mineur ne voit pas la carte, et le représentant la perd à la majorité", async () => {
  expect(await myHealthAccess(db, principal(u.teen))).toEqual({ files: 0, rows: [] });
  expect(await myHealthAccess(db, principal(u.coach))).toEqual({ files: 0, rows: [] });
  await db.query("UPDATE club_person SET birth_date=CURRENT_DATE-interval '19 years' WHERE id=$1", [f.teen]);
  expect(await myHealthAccess(db, principal(u.parent))).toEqual({ files: 1, rows: [] });
  // Devenu majeur, Théo voit lui-même qui a lu son dossier.
  expect((await myHealthAccess(db, principal(u.teen))).rows).toHaveLength(2);
});
