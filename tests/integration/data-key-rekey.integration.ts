import { afterAll, beforeAll, expect, it } from "vitest";
import { Pool } from "pg";
import { randomBytes, randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import {
  parseDataKey,
  seal,
  sealedFingerprint,
  unseal,
} from "../../src/domains/notifications/crypto";
import {
  checkDataKeys,
  rekey,
  rekeyTick,
} from "../../src/domains/notifications/data-key-check";
import { nationalHash } from "../../src/domains/tax/identity";
import { legacySeal } from "../support/legacy-seal";

/**
 * docs/CHIFFREMENT-SANTE.md, étape 2 : l'ancien format et l'ancienne clé
 * passent à PFM_DATA_KEY, ligne par ligne, sans perdre ni changer le contenu ;
 * une valeur illisible est laissée telle quelle et signalée ; la relance ne
 * refait rien ; les empreintes des numéros nationaux suivent la clé.
 */
const schema = "datakey_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
const saved = {
  key: process.env.PFM_DATA_KEY,
  previous: process.env.PFM_DATA_KEY_PREVIOUS,
};
const oldKey = randomBytes(32).toString("base64"),
  newKey = randomBytes(32).toString("base64"),
  strayKey = randomBytes(32).toString("base64");
let org: string;
const ids: Record<string, string> = {};

async function donor(
  name: string,
  national: string,
  sealWith: string | undefined,
) {
  const id = randomUUID();
  if (sealWith !== undefined) process.env.PFM_DATA_KEY = sealWith;
  // Étape 6 : l'application n'écrit plus l'ancien format ; le test le fabrique.
  const sealed = sealWith === undefined ? legacySeal(national, "tax-donor:" + id) : seal(national, "tax-donor:" + id);
  await db.query(
    "INSERT INTO tax_donor(id,organization_id,kind,name,national_sealed,national_hash) VALUES($1,$2,'person',$3,$4,'ancienne-empreinte')",
    [id, org, name, sealed],
  );
  return id;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  org = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id",
    )
  ).rows[0].id;
  ids.legacy = await donor("Ancien format", "85073003328", undefined);
  ids.previous = await donor("Ancienne clé", "90010100123", oldKey);
  ids.current = await donor("Déjà à jour", "75120512345", newKey);
  ids.stray = await donor("Clé perdue", "80020212345", strayKey);
  process.env.PFM_DATA_KEY = newKey;
  process.env.PFM_DATA_KEY_PREVIOUS = oldKey;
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

const row = async (id: string) =>
  (
    await db.query(
      "SELECT national_sealed,national_hash FROM tax_donor WHERE id=$1",
      [id],
    )
  ).rows[0] as { national_sealed: string; national_hash: string };

it("repère la clé absente avant toute écriture", async () => {
  const report = await checkDataKeys((sql) => db.query(sql));
  expect(report.unknown).toEqual([parseDataKey(strayKey).fingerprint]);
  expect(report.counts.legacy).toBe(1);
});

it("s'arrête entre deux lots quand le délai est passé, sans rien écrire à moitié (étape 5)", async () => {
  const before = await row(ids.previous);
  const client = await db.connect();
  try {
    const report = await rekey(client, 1, parseDataKey(newKey), Date.now() - 1);
    expect(report).toEqual({ resealed: {}, rehashed: 0, failed: [], done: false });
  } finally {
    client.release();
  }
  expect(await row(ids.previous)).toEqual(before);
});

it("rechiffre l'ancien format et l'ancienne clé, sans toucher au contenu, et recalcule les empreintes", async () => {
  const before = await row(ids.current);
  const client = await db.connect();
  try {
    const report = await rekey(client, 1);
    expect(report.resealed.tax_donor).toBe(2);
    expect(report.failed).toEqual([`tax_donor:${ids.stray}`]);
    expect(report.rehashed).toBe(3);
  } finally {
    client.release();
  }
  const fp = parseDataKey(newKey).fingerprint;
  for (const [id, national] of [
    [ids.legacy, "85073003328"],
    [ids.previous, "90010100123"],
    [ids.current, "75120512345"],
  ]) {
    const r = await row(id);
    expect(sealedFingerprint(r.national_sealed)).toBe(fp);
    expect(unseal<string>(r.national_sealed, "tax-donor:" + id)).toBe(national);
    expect(r.national_hash).toBe(nationalHash(org, national));
  }
  // Déjà à la bonne clé : le chiffré ne bouge pas, seule l'empreinte du numéro suit.
  expect((await row(ids.current)).national_sealed).toBe(before.national_sealed);
  // Illisible : laissé tel quel.
  expect(sealedFingerprint((await row(ids.stray)).national_sealed)).toBe(
    parseDataKey(strayKey).fingerprint,
  );
});

it("ne refait rien à la relance, et l'ancienne clé n'est plus nécessaire", async () => {
  const client = await db.connect();
  try {
    const again = await rekey(client);
    expect(again.resealed).toEqual({});
    expect(again.rehashed).toBe(0);
  } finally {
    client.release();
  }
  delete process.env.PFM_DATA_KEY_PREVIOUS;
  expect(
    unseal<string>(
      (await row(ids.previous)).national_sealed,
      "tax-donor:" + ids.previous,
    ),
  ).toBe("90010100123");
});

it("la tâche planifiée ne rend que des nombres, et ne fait rien sans clé (étape 5)", async () => {
  expect(await rekeyTick(db, { PFM_DATA_KEY: newKey })).toEqual({ resealed: 0, rehashed: 0, failed: 1, done: 1 });
  expect(await rekeyTick(db, {})).toEqual({ skipped: 1 });
});
