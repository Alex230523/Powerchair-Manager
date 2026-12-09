import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import { duesExecute, duesView } from "../../src/domains/dues/service";
import {
  NEUTRAL_REASON,
  solidarityExecute,
  solidarityView,
} from "../../src/domains/dues/solidarity";

/**
 * Finances aux normes ASBL, étape 6 : une famille demande une aide sur une
 * cotisation, sans justificatif ; seule la présidence la lit ; le message est
 * chiffré puis effacé ; la réduction accordée porte un motif neutre.
 */
const schema = "asblsolid_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let club: string,
  other: string,
  president: Principal,
  presidentB: Principal,
  treasurer: Principal,
  coach: Principal,
  parent: Principal,
  stranger: Principal;
let fee: string, otherFee: string;

async function actor(org: string, role: string, grants: string[] = []) {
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
      "INSERT INTO role_assignment(organization_id,user_id,role,grants) VALUES($1,$2,$3,$4) RETURNING id",
      [org, userId, role, grants],
    )
  ).rows[0].id;
  const p = { userId, sessionId };
  await execute(db, p, { action: "context", mandateId });
  return p;
}
async function child(name: string, guardian: Principal) {
  const person = (
    await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")
  ).rows[0].id;
  const id = (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name,birth_date,directory_roles) VALUES($1,$2,$3,'2014-05-05','{player}') RETURNING id",
      [club, person, name],
    )
  ).rows[0].id as string;
  const g = (
    await db.query(
      "INSERT INTO club_person(organization_id,person_id,full_name) SELECT $1,id,$2 FROM person WHERE user_id=$3 RETURNING id",
      [club, "Parent de " + name, guardian.userId],
    )
  ).rows[0].id;
  await db.query(
    "INSERT INTO guardian_relationship(organization_id,guardian_profile_id,subject_profile_id,kind,can_view,can_edit,authorization_note,verified_by) VALUES($1,$2,$3,'legal_verified',true,false,'Vérifié pour le test',$4)",
    [club, g, id, president.userId],
  );
  return id;
}
const dues = (p: Principal, cmd: Record<string, unknown>) =>
  duesExecute(db, p, cmd as never, club) as Promise<Record<string, unknown>>;
const solid = (p: Principal, cmd: Record<string, unknown>, org = club) =>
  solidarityExecute(db, p, cmd as never, org) as Promise<
    Record<string, unknown>
  >;

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  club = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club A','club') RETURNING id",
    )
  ).rows[0].id;
  other = (
    await db.query(
      "INSERT INTO organization(name,kind) VALUES('Club B','club') RETURNING id",
    )
  ).rows[0].id;
  president = await actor(club, "club_president");
  presidentB = await actor(other, "club_president");
  treasurer = await actor(club, "coach", ["dues.manage"]);
  coach = await actor(club, "coach");
  parent = await actor(club, "guardian");
  stranger = await actor(club, "guardian");
  const season = (
    await db.query(
      "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
      [club],
    )
  ).rows[0].id;
  const lea = await child("Léa Martin", parent);
  const tom = await child("Tom Leroy", stranger);
  const plan = (
    await dues(president, {
      action: "plan",
      seasonId: season,
      category: "Joueur",
      amountCents: 24000,
      maxInstallments: 4,
      firstDue: "2026-11-01",
    })
  ).id;
  for (const who of [lea, tom])
    await dues(president, {
      action: "issueMany",
      planId: plan,
      target: { kind: "person", profileId: who },
      installments: 3,
      firstDue: "2026-11-01",
      exemptions: [],
      excluded: [],
      notify: false,
    });
  fee = (
    await db.query("SELECT id FROM dues_receivable WHERE profile_id=$1", [lea])
  ).rows[0].id;
  otherFee = (
    await db.query("SELECT id FROM dues_receivable WHERE profile_id=$1", [tom])
  ).rows[0].id;
  // Un premier versement de 40 € : l'aide ne peut porter que sur les 200 € restants.
  const v = (
    await db.query("SELECT version FROM dues_receivable WHERE id=$1", [fee])
  ).rows[0].version;
  await dues(president, {
    action: "pay",
    id: fee,
    version: v,
    amountCents: 4000,
    occurredOn: "2026-11-02",
    method: "transfer",
    reference: "",
  });
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

it("lets a family ask for its own fee only, once, and seals the message", async () => {
  expect(
    (await solidarityView(db, parent)).requestable.map((r) => r.id),
  ).toEqual([fee]);
  await expect(
    solid(parent, { action: "request", receivableId: otherFee, message: "" }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  await solid(parent, {
    action: "request",
    receivableId: fee,
    message: "Perte d'emploi ce mois-ci.",
  });
  await expect(
    solid(parent, { action: "request", receivableId: fee, message: "" }),
  ).rejects.toMatchObject({ code: "SOLIDARITY_PENDING" });
  const stored = (
    await db.query("SELECT message_sealed FROM solidarity_request")
  ).rows[0].message_sealed as string;
  expect(stored).not.toContain("emploi");
  const mine = await solidarityView(db, parent);
  expect(mine.mine).toHaveLength(1);
  expect(mine.requestable).toEqual([]);
  expect(mine.inbox).toEqual([]);
});

it("is read by the presidency alone", async () => {
  const v = await solidarityView(db, president);
  expect(v.inbox).toHaveLength(1);
  expect(v.inbox[0]).toMatchObject({
    person: "Léa Martin",
    leftCents: 20000,
    message: "Perte d'emploi ce mois-ci.",
  });
  for (const who of [treasurer, coach, stranger]) {
    const seen = await solidarityView(db, who);
    expect(seen.inbox).toEqual([]);
    expect(seen.mine).toEqual([]);
  }
  expect((await solidarityView(db, presidentB)).inbox).toEqual([]);
  const id = v.inbox[0].id;
  await expect(
    solid(treasurer, { action: "grant", id, amountCents: 1000, answer: "" }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    solid(
      presidentB,
      { action: "grant", id, amountCents: 1000, answer: "" },
      other,
    ),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});

it("grants at most what is left, as a neutral discount, and erases the message", async () => {
  const id = (await solidarityView(db, president)).inbox[0].id;
  await expect(
    solid(president, { action: "grant", id, amountCents: 20001, answer: "" }),
  ).rejects.toMatchObject({ code: "SOLIDARITY_TOO_MUCH" });
  await solid(president, {
    action: "grant",
    id,
    amountCents: 12000,
    answer: "Le club prend la moitié en charge.",
  });
  const d = (
    await db.query(
      "SELECT gross_cents,discount_cents,net_cents,reason FROM dues_receivable WHERE id=$1",
      [fee],
    )
  ).rows[0];
  expect(d).toMatchObject({
    gross_cents: 24000,
    discount_cents: 12000,
    net_cents: 12000,
    reason: NEUTRAL_REASON,
  });
  expect(
    (
      await db.query(
        "SELECT sum(amount_cents)::int AS n FROM dues_installment WHERE receivable_id=$1",
        [fee],
      )
    ).rows[0].n,
  ).toBe(12000);
  expect(
    (
      await db.query(
        "SELECT message_sealed,status FROM solidarity_request WHERE id=$1",
        [id],
      )
    ).rows[0],
  ).toEqual({ message_sealed: null, status: "granted" });
  // Le trésorier voit une réduction au motif neutre, rien d'autre.
  const seen = (await duesView(db, treasurer)).debts.find(
    (x: { id: string }) => x.id === fee,
  );
  expect(seen.reason).toBe(NEUTRAL_REASON);
  expect(JSON.stringify(seen)).not.toMatch(/emploi|solidari/i);
  // La famille lit la réponse.
  expect((await solidarityView(db, parent)).mine[0]).toMatchObject({
    status: "granted",
    grantedCents: 12000,
    answer: "Le club prend la moitié en charge.",
    message: null,
  });
  expect((await solidarityView(db, president)).granted).toEqual({
    count: 1,
    cents: 12000,
  });
});

it("lets a family withdraw, and the presidency decline", async () => {
  const a = (
    await solid(stranger, {
      action: "request",
      receivableId: otherFee,
      message: "",
    })
  ).id;
  await expect(
    solid(parent, { action: "withdraw", id: a }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
  await solid(stranger, { action: "withdraw", id: a });
  await expect(
    solid(president, { action: "decline", id: a, answer: "" }),
  ).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
  const b = (
    await solid(stranger, {
      action: "request",
      receivableId: otherFee,
      message: "Merci",
    })
  ).id;
  await solid(president, {
    action: "decline",
    id: b,
    answer: "Parlons-en au prochain entraînement.",
  });
  expect(
    (
      await db.query("SELECT discount_cents FROM dues_receivable WHERE id=$1", [
        otherFee,
      ])
    ).rows[0].discount_cents,
  ).toBe(0);
  expect(
    (await solidarityView(db, stranger)).mine.map((r) => r.status),
  ).toEqual(["declined", "withdrawn"]);
});
