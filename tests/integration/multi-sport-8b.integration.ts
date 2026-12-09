import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { guideExecute, guideIndex } from "../../src/domains/guide/service";
import { playerProfileExecute, playerProfileView } from "../../src/domains/player-profile/service";
import { knowledgeView } from "../../src/domains/guide/knowledge";
import {
  classificationTextsView,
  classificationView,
} from "../../src/domains/classification/service";

/**
 * Multi-sport, step 8b: the texts follow the sport. A hockey federation is
 * offered none of the powerchair guide's chapters nor its lexicon; its
 * classification days decide points; the badges learn the sport. A
 * powerchair federation keeps everything as before.
 */
const schema = "ms8b_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let hockey: string,
  football: string,
  hockeyClub: string,
  hockeyPresident: Principal,
  footballPresident: Principal,
  clubPresident: Principal;

async function member(org: string, role: string, name: string) {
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
  ).rows[0].id as string;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  hockey = (
    await db.query(
      "INSERT INTO organization(name,kind,sport) VALUES('Fédération de hockey','federation','powerchair_hockey') RETURNING id",
    )
  ).rows[0].id;
  football = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Fédération de powerchair','federation') RETURNING id",
    )
  ).rows[0].id;
  hockeyClub = (
    await db.query(
      "INSERT INTO organization(name,kind,federation_id,sport) VALUES('Club de hockey','club',$1,'powerchair_hockey') RETURNING id",
      [hockey],
    )
  ).rows[0].id;
  hockeyPresident = await member(
    hockey,
    "federation_president",
    "Présidente hockey",
  );
  footballPresident = await member(
    football,
    "federation_president",
    "Président powerchair",
  );
  clubPresident = await member(
    hockeyClub,
    "club_president",
    "Président du club",
  );
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("proposes the powerchair guide and lexicon to a powerchair federation only", async () => {
  expect((await guideIndex(db, hockeyPresident, "fr")).proposed).toBe(0);
  expect(
    await guideExecute(db, hockeyPresident, { action: "adopt" }, hockey),
  ).toEqual({ id: hockey, added: 0 });
  expect(
    Number(
      (
        await db.query(
          "SELECT count(*) AS n FROM guide_term WHERE federation_id=$1",
          [hockey],
        )
      ).rows[0].n,
    ),
  ).toBe(0);
  expect(
    (await knowledgeView(db, hockeyPresident, "lexicon", "fr")).proposedTerms,
  ).toBe(0);
  // Powerchair football: as before.
  expect((await guideIndex(db, footballPresident, "fr")).proposed).toBe(7);
  expect(
    (await knowledgeView(db, footballPresident, "lexicon", "fr")).proposedTerms,
  ).toBeGreaterThan(0);
  expect(
    (
      (await guideExecute(
        db,
        footballPresident,
        { action: "adopt" },
        football,
      )) as { added: number }
    ).added,
  ).toBe(7);
});

it("decides points on a hockey classification day, and tells the badges the sport", async () => {
  const v = await classificationView(db, hockeyPresident);
  expect(v.sport).toBe("powerchair_hockey");
  expect(v.decisions).toEqual([
    "0.5",
    "1",
    "1.5",
    "2",
    "2.5",
    "3",
    "3.5",
    "4",
    "4.5",
    "review",
  ]);
  expect((await classificationTextsView(db, clubPresident)).sport).toBe(
    "powerchair_hockey",
  );
  const f = await classificationView(db, footballPresident);
  expect(f.decisions).toEqual(["PF1", "PF2", "review"]);
});

it("keeps a hockey player's stick (step 8c), and none in powerchair", async () => {
  const person = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
  const player = (await db.query("INSERT INTO club_person(organization_id,person_id,full_name,directory_roles) VALUES($1,$2,'Joueuse','{player}') RETURNING id", [hockeyClub, person])).rows[0].id as string;
  await playerProfileExecute(db, clubPresident, { action: "sport", id: player, version: 0, classification: "2.5", classificationValidUntil: null, control: "chin", stick: "t_stick", sportNotes: "" }, hockeyClub);
  const v = await playerProfileView(db, clubPresident, player);
  expect(v.sport.stick).toBe("t_stick");
  expect(v.sportRules).toMatchObject({ code: "powerchair_hockey", sticks: true });
  await expect(playerProfileExecute(db, clubPresident, { action: "sport", id: player, version: 1, classification: "PF2", classificationValidUntil: null, control: "chin", stick: null, sportNotes: "" }, hockeyClub)).rejects.toMatchObject({ code: "INVALID_INPUT" });
});
