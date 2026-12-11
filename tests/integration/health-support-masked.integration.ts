import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { consoleExecute } from "../../src/domains/console/service";
import { playerProfileView } from "../../src/domains/player-profile/service";
import { privacyExport } from "../../src/domains/privacy/service";
import { sealSupport } from "../../src/domains/notifications/health-text";
import { unlockHub } from "./hub-unlock";

/**
 * docs/CHIFFREMENT-SANTE.md, étape 4 : pendant un accès de support du hub,
 * la santé ne se lit pas (fiche du joueur, export RGPD) et la tentative reste
 * au journal des accès santé ; hors accès de support, la lecture par le staff
 * et l'export laissent chacun leur ligne.
 */
const schema = "healthmask_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
const saved = process.env.PFM_DATA_KEY;
let club: string, player: string, president: Principal, support: Principal;

async function user(name: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query('INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)', [userId, name, `${userId}@example.test`]);
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query('INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')', [sessionId, userId, randomUUID()]);
  return { userId, sessionId };
}
const kinds = async () => (await db.query("SELECT kind,actor_id FROM sensitive_access_log WHERE profile_id=$1 ORDER BY created_at,kind", [player])).rows as { kind: string; actor_id: string }[];

beforeAll(async () => {
  process.env.PFM_DATA_KEY = randomBytes(32).toString("base64");
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = (await db.query("INSERT INTO organization(name,kind) VALUES('Club Santé','club') RETURNING id")).rows[0].id;
  president = await user("Présidente");
  await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, president.userId]);
  const mandateId = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [club, president.userId])).rows[0].id;
  await execute(db, president, { action: "context", mandateId });
  const person = (await db.query("INSERT INTO person(identity_code) VALUES($1) RETURNING id", ["PFM-" + randomBytes(5).toString("hex").toUpperCase()])).rows[0].id;
  player = (await db.query("INSERT INTO club_person(organization_id,person_id,full_name) VALUES($1,$2,'Joueur Test') RETURNING id", [club, person])).rows[0].id;
  const sealed = sealSupport(player, "Aspiration toutes les 2 h", "Risque de crise");
  await db.query("INSERT INTO player_support_profile(profile_id,organization_id,support_needs,safety_notes,emergency_contact) VALUES($1,$2,$3,$4,'Maman 0470 00 00 00')", [player, club, sealed.supportNeeds, sealed.safetyNotes]);
  support = await user("Sam Support");
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'support')", [support.userId]);
  await unlockHub(db);
});
afterAll(async () => {
  if (saved === undefined) delete process.env.PFM_DATA_KEY;
  else process.env.PFM_DATA_KEY = saved;
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("le staff lit les besoins d'accompagnement et exporte : deux lignes au journal", async () => {
  const view = await playerProfileView(db, president, player);
  expect(view.support).toMatchObject({ support_needs: "Aspiration toutes les 2 h", safety_notes: "Risque de crise" });
  const data = await privacyExport(db, president, player);
  expect(data.support).toMatchObject({ support_needs: "Aspiration toutes les 2 h" });
  expect((await kinds()).map((k) => k.kind)).toEqual(["player_support", "health_export"]);
});

it("pendant un accès de support, la santé est masquée et la tentative reste au journal", async () => {
  await db.query("DELETE FROM sensitive_access_log");
  const b = (await consoleExecute(db, support, { action: "borrow", organizationId: club, reason: "Question sur une fiche", minutes: 30, write: false, writeReason: "" })) as { mandateId: string };
  await execute(db, support, { action: "context", mandateId: b.mandateId });
  const view = await playerProfileView(db, support, player);
  expect(view.support).toBeNull();
  expect(view.care).toBeNull();
  expect(view.can).toMatchObject({ viewSupport: false, editSupport: false, viewConfidential: false, editConfidential: false });
  expect(JSON.stringify(view)).not.toContain("Aspiration");
  const logged = await kinds();
  expect(logged.map((k) => k.kind)).toEqual(["support_masked"]);
  expect(logged[0].actor_id).toBe(support.userId);
  // L'export RGPD fait pendant l'accès garde le contact d'urgence (non chiffré, décision d'Alex) mais pas la santé.
  const data = await privacyExport(db, support, player);
  expect(data.support).toEqual({ masked: true, emergency_contact: "Maman 0470 00 00 00" });
  expect(JSON.stringify(data)).not.toContain("Risque de crise");
  expect((await kinds()).map((k) => k.kind)).toEqual(["support_masked", "support_masked"]);
});
