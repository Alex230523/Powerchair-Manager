import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { openText, parseDataKey, sealText, sealedFingerprint } from "../../src/domains/notifications/crypto";
import { checkDataKeys, rekey } from "../../src/domains/notifications/data-key-check";
import { healthTextAad, openSupport, sealSupport } from "../../src/domains/notifications/health-text";

/**
 * docs/CHIFFREMENT-SANTE.md, étape 3 : les besoins d'accompagnement et les
 * consignes de sécurité s'écrivent chiffrés ; un texte d'avant (en clair) se
 * lit encore, `key:rekey` le chiffre, et le vide reste vide. Un texte copié
 * dans la ligne d'un autre joueur ne se lit pas.
 */
const schema = "healthtext_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c search_path=${schema},public` });
const saved = { key: process.env.PFM_DATA_KEY, previous: process.env.PFM_DATA_KEY_PREVIOUS };
const key = randomBytes(32).toString("base64");
let org: string;
const players: Record<string, string> = {};
const files: Record<string, string> = {};

async function player(name: string) {
  const person = (await db.query("INSERT INTO person(identity_code) VALUES($1) RETURNING id", ["PFM-" + randomBytes(5).toString("hex").toUpperCase()])).rows[0].id;
  return (await db.query("INSERT INTO club_person(organization_id,person_id,full_name) VALUES($1,$2,$3) RETURNING id", [org, person, name])).rows[0].id as string;
}
const support = async (id: string) =>
  (await db.query("SELECT support_needs,safety_notes FROM player_support_profile WHERE profile_id=$1", [id])).rows[0] as { support_needs: string; safety_notes: string };

beforeAll(async () => {
  process.env.PFM_DATA_KEY = key;
  delete process.env.PFM_DATA_KEY_PREVIOUS;
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations")).filter((f) => f.endsWith(".sql")).sort()) await db.query(await readFile("db/migrations/" + f, "utf8"));
  org = (await db.query("INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id")).rows[0].id;
  players.before = await player("Avant l'étape 3");
  players.after = await player("Après l'étape 3");
  players.other = await player("Autre joueur");
  // Écrit avant l'étape 3 : en clair, et un champ vide.
  await db.query("INSERT INTO player_support_profile(profile_id,organization_id,support_needs,safety_notes) VALUES($1,$2,'Aspiration toutes les 2 h','')", [players.before, org]);
  // Écrit par l'application depuis l'étape 3, au plus long que permet l'écran.
  const long = "é".repeat(2000);
  const sealed = sealSupport(players.after, long, "Risque de crise");
  await db.query("INSERT INTO player_support_profile(profile_id,organization_id,support_needs,safety_notes) VALUES($1,$2,$3,$4)", [players.after, org, sealed.supportNeeds, sealed.safetyNotes]);
  // Étape 3b : deux fichiers déposés avant, l'un d'un document sensible, l'autre non.
  const user = "u-" + randomUUID();
  await db.query(`INSERT INTO "user"(id,name,email) VALUES($1,'Test',$2)`, [user, user + "@example.test"]);
  const season = (await db.query("INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-2027','2026-07-01','2027-06-30') RETURNING id", [org])).rows[0].id;
  for (const [kind, sensitive, filename] of [
    ["medical", true, "certificat_epilepsie.pdf"],
    ["plain", false, "carte_identite.pdf"],
  ] as const) {
    const doc = (await db.query("INSERT INTO club_document(organization_id,profile_id,season_id,name,category,sensitive) VALUES($1,$2,$3,'Certificat','identity',$4) RETURNING id", [org, players.before, season, sensitive])).rows[0].id;
    files[kind] = (await db.query("INSERT INTO document_version(document_id,sequence,filename,media_type,content_ciphertext,sha256,uploaded_by) VALUES($1,1,$2,'application/pdf','x','x',$3) RETURNING id", [doc, filename, user])).rows[0].id;
  }
});
afterAll(async () => {
  for (const [name, value] of [
    ["PFM_DATA_KEY", saved.key],
    ["PFM_DATA_KEY_PREVIOUS", saved.previous],
  ] as const) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("écrit chiffré, lit en clair, et refuse un texte copié dans une autre ligne", async () => {
  const row = await support(players.after);
  expect(row.support_needs.startsWith("pfm2.")).toBe(true);
  expect(row.support_needs).not.toContain("é");
  expect(openSupport(players.after, row)).toEqual({ support_needs: "é".repeat(2000), safety_notes: "Risque de crise" });
  expect(() => openText(row.safety_notes, healthTextAad.safetyNotes(players.other))).toThrow();
  expect(() => openText(row.safety_notes, healthTextAad.supportNeeds(players.after))).toThrow();
});

it("lit encore un texte d'avant, et le compte comme en clair", async () => {
  expect(openSupport(players.before, await support(players.before))).toEqual({ support_needs: "Aspiration toutes les 2 h", safety_notes: "" });
  const report = await checkDataKeys((sql) => db.query(sql));
  // Le texte d'avant et le nom du fichier sensible ; jamais celui d'un document ordinaire.
  expect(report.counts.clear).toBe(2);
  expect(report.counts[parseDataKey(key).fingerprint]).toBe(2);
  expect(report.unknown).toEqual([]);
});

it("key:rekey chiffre le texte d'avant, laisse le vide vide, et ne refait rien à la relance", async () => {
  const before = await support(players.after);
  const client = await db.connect();
  try {
    expect((await rekey(client, 1)).resealed).toEqual({ "player_support_profile.support_needs": 1, "document_version.filename": 1 });
    expect((await rekey(client)).resealed).toEqual({});
  } finally {
    client.release();
  }
  const row = await support(players.before);
  expect(sealedFingerprint(row.support_needs)).toBe(parseDataKey(key).fingerprint);
  expect(row.safety_notes).toBe("");
  expect(openSupport(players.before, row).support_needs).toBe("Aspiration toutes les 2 h");
  expect(await support(players.after)).toEqual(before);
  expect(sealText("", "x")).toBe("");
  const filename = async (id: string) => (await db.query("SELECT filename FROM document_version WHERE id=$1", [id])).rows[0].filename as string;
  expect(openText(await filename(files.medical), healthTextAad.documentFilename(files.medical))).toBe("certificat_epilepsie.pdf");
  expect(await filename(files.medical)).not.toContain("epilepsie");
  expect(await filename(files.plain)).toBe("carte_identite.pdf");
});
