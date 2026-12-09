import { beforeAll, afterAll, beforeEach, it, expect, vi } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import {
  clubExecute,
  clubView,
  commandSchema,
} from "../../src/domains/club/service";

/** Refonte étape 3 : la couleur du club (ou de la fédération) est enregistrée par qui gère l'organisation, chez elle seulement, avec une ligne d'audit. */
const schema = "w15pa_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let clubA: string,
  clubB: string,
  fed: string,
  presidentA: Principal,
  coachA: Principal,
  presidentB: Principal,
  presidentF: Principal;

async function actor(org: string, role: string) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified","twoFactorEnabled") VALUES($1,$2,$3,true,true)',
    [userId, "Test " + role, userId + "@example.test"],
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
const look = async (org: string) =>
  (
    await db.query(
      "SELECT theme_accent,theme_tint FROM organization WHERE id=$1",
      [org],
    )
  ).rows[0];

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
  presidentA = await actor(clubA, "club_president");
  coachA = await actor(clubA, "coach");
  presidentB = await actor(clubB, "club_president");
  fed = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Fédération F','federation') RETURNING id",
    )
  ).rows[0].id;
  presidentF = await actor(fed, "federation_president");
});
beforeEach(() => {
  vi.stubEnv("PFM_MFA_SUSPENDED", "false");
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("starts without a club colour, on a light tint", async () => {
  expect(await look(clubA)).toEqual({
    theme_accent: null,
    theme_tint: "light",
  });
});

it("saves the colour of the active club only, with an audit line", async () => {
  await clubExecute(
    db,
    presidentA,
    commandSchema.parse({
      action: "appearance",
      accent: "#e8631a",
      tint: "strong",
    }),
    clubA,
  );
  expect(await look(clubA)).toEqual({
    theme_accent: "#e8631a",
    theme_tint: "strong",
  });
  expect(await look(clubB)).toEqual({
    theme_accent: null,
    theme_tint: "light",
  });
  expect(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM audit_log WHERE action='organization.appearance' AND organization_id=$1",
        [clubA],
      )
    ).rows[0].n,
  ).toBe(1);
  expect(await clubView(db, presidentA)).toMatchObject({
    organization: { theme_accent: "#e8631a", theme_tint: "strong" },
  });
});

it("lets a club go back to no colour", async () => {
  await clubExecute(
    db,
    presidentB,
    commandSchema.parse({
      action: "appearance",
      accent: "#2e7d32",
      tint: "neutral",
    }),
    clubB,
  );
  await clubExecute(
    db,
    presidentB,
    commandSchema.parse({
      action: "appearance",
      accent: null,
      tint: "neutral",
    }),
    clubB,
  );
  expect(await look(clubB)).toEqual({
    theme_accent: null,
    theme_tint: "neutral",
  });
});

it("lets a federation choose its colour", async () => {
  await clubExecute(
    db,
    presidentF,
    commandSchema.parse({
      action: "appearance",
      accent: "#1f5fbf",
      tint: "light",
    }),
    fed,
  );
  expect(await look(fed)).toEqual({
    theme_accent: "#1f5fbf",
    theme_tint: "light",
  });
});

it("refuses another club, a coach and a malformed colour", async () => {
  await expect(
    clubExecute(
      db,
      presidentB,
      commandSchema.parse({
        action: "appearance",
        accent: "#4d3828",
        tint: "neutral",
      }),
      clubA,
    ),
  ).rejects.toMatchObject({ code: "CONTEXT_CHANGED" });
  await expect(
    clubExecute(
      db,
      coachA,
      commandSchema.parse({
        action: "appearance",
        accent: "#4d3828",
        tint: "neutral",
      }),
      clubA,
    ),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  for (const accent of ["red", "#E8631A", "#e8631", "#e8631a;}", "url(x)"])
    expect(() =>
      commandSchema.parse({ action: "appearance", accent, tint: "light" }),
    ).toThrow();
  expect(await look(clubA)).toEqual({
    theme_accent: "#e8631a",
    theme_tint: "strong",
  });
});

it("refuses a malformed colour in the database too", async () => {
  await expect(
    db.query("UPDATE organization SET theme_accent='red' WHERE id=$1", [clubB]),
  ).rejects.toThrow();
});
