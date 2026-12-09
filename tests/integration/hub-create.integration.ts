import { beforeAll, afterAll, it, expect } from "vitest";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { execute, type Principal } from "../../src/domains/access/service";
import {
  acceptInvitation,
  type InvitationRow,
} from "../../src/domains/access/invite";
import {
  consoleCommand,
  consoleCreateOptions,
  consoleExecute,
  consoleOrganization,
} from "../../src/domains/console/service";
import { federationClubsExecute } from "../../src/domains/federation/clubs";
import { unlockHub } from "./hub-unlock";

/**
 * Hub, step 2 (06/12/2026), on the real database: owner and support create a
 * federation or a club from the screen and invite its first president;
 * finance and read only cannot. A club put in a federation is only a request
 * the federation decides. The hub never names a president over a sitting
 * one, at the invitation and again at the acceptance.
 */
const schema = "hubcreate_" + randomUUID().replaceAll("-", ""),
  root = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = new Pool({
    connectionString: process.env.DATABASE_URL,
    options: `-c search_path=${schema},public`,
  });
let owner: Principal,
  support: Principal,
  finance: Principal,
  readonly: Principal;

async function user(name: string, email = `${randomUUID()}@example.test`) {
  const userId = randomUUID(),
    sessionId = randomUUID();
  await db.query(
    'INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)',
    [userId, name, email],
  );
  await db.query("INSERT INTO person(user_id) VALUES($1)", [userId]);
  await db.query(
    'INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [sessionId, userId, randomUUID()],
  );
  return { userId, sessionId, email };
}
async function operator(name: string, role: string) {
  const p = await user(name);
  await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,$2)", [
    p.userId,
    role,
  ]);
  await unlockHub(db);
  return p;
}
async function accept(id: string, who: { userId: string; email: string }) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const row = (
      await c.query(
        "SELECT i.*,o.kind FROM invitation i JOIN organization o ON o.id=i.organization_id WHERE i.id=$1",
        [id],
      )
    ).rows[0] as InvitationRow;
    await acceptInvitation(c, row, { id: who.userId, email: who.email });
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
const create = (
  kind: "club" | "federation",
  name: string,
  email: string,
  federationId: string | null = null,
) =>
  consoleCommand.parse({
    action: "createOrganization",
    kind,
    name,
    countryCode: "BE",
    city: "Namur",
    contactEmail: "",
    federationId,
    president: { firstName: "Camille", lastName: "Test", email },
  });

beforeAll(async () => {
  await root.query(`CREATE SCHEMA ${schema}`);
  for (const f of (await readdir("db/migrations"))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await db.query(await readFile("db/migrations/" + f, "utf8"));
  owner = await operator("Alex", "owner");
  support = await operator("Sam Support", "support");
  finance = await operator("Fin", "finance");
  readonly = await operator("Lou", "readonly");
});
afterAll(async () => {
  await db.end();
  await root.query(`DROP SCHEMA ${schema} CASCADE`);
  await root.end();
});

let federation: string, club: string;

it("creates a federation and invites its first president, who takes office", async () => {
  await expect(
    consoleExecute(
      db,
      finance,
      create("federation", "Fédération Test", "fed@example.test"),
    ),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    consoleExecute(
      db,
      readonly,
      create("federation", "Fédération Test", "fed@example.test"),
    ),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  const out = (await consoleExecute(
    db,
    owner,
    create("federation", "Fédération Test", "fed@example.test"),
  )) as { id: string; invitation: string };
  federation = out.id;
  // The same name, kind and country again: refused.
  await expect(
    consoleExecute(
      db,
      support,
      create("federation", "fédération test", "other@example.test"),
    ),
  ).rejects.toMatchObject({ code: "NAME_TAKEN" });
  const view = await consoleOrganization(db, support, federation);
  expect(
    view.invitations.map((i) => [i.email, i.role, i.state, i.by_platform]),
  ).toEqual([["fed@example.test", "federation_president", "pending", true]]);
  expect(view.canInvitePresident).toBe(true);
  // The read only operator sees the invitation, not the address.
  expect(
    (await consoleOrganization(db, readonly, federation)).invitations[0].email,
  ).toBeNull();
  await accept(out.invitation, await user("Camille Fed", "fed@example.test"));
  const after = await consoleOrganization(db, support, federation);
  expect(after.officers.map((o) => o.role)).toEqual(["federation_president"]);
  expect(after.canInvitePresident).toBe(false);
  // Written in the organisation's journal and in the platform's actions.
  expect(
    (
      await db.query(
        "SELECT action FROM audit_log WHERE organization_id=$1 AND action='organization.created_by_platform'",
        [federation],
      )
    ).rowCount,
  ).toBe(1);
  expect(
    (
      await db.query(
        "SELECT kind FROM platform_action WHERE organization_id=$1",
        [federation],
      )
    ).rows.map((r) => r.kind),
  ).toContain("organization.created");
});

it("puts a club in a federation only as a request the federation decides", async () => {
  const opts = await consoleCreateOptions(db, support);
  expect(opts.federations.map((f) => f.id)).toContain(federation);
  const out = (await consoleExecute(
    db,
    support,
    create("club", "Club des Roues", "club@example.test", federation),
  )) as { id: string; invitation: string };
  club = out.id;
  const row = (
    await db.query(
      "SELECT federation_id,federation_request_id,dpa_required FROM organization WHERE id=$1",
      [club],
    )
  ).rows[0];
  expect(row).toMatchObject({
    federation_id: null,
    federation_request_id: federation,
    dpa_required: true,
  });
  // The federation president accepts in Clubs.
  const fedPresident = (
    await db.query(
      "SELECT r.id,r.user_id FROM role_assignment r WHERE r.organization_id=$1 AND r.role='federation_president'",
      [federation],
    )
  ).rows[0];
  const fp = {
    userId: fedPresident.user_id as string,
    sessionId: randomUUID(),
  };
  await db.query(
    'INSERT INTO session(id,"userId",token,"expiresAt") VALUES($1,$2,$3,now()+interval \'1 day\')',
    [fp.sessionId, fp.userId, randomUUID()],
  );
  await execute(db, fp, { action: "context", mandateId: fedPresident.id });
  await federationClubsExecute(db, fp, { action: "acceptClub", clubId: club });
  expect(
    (
      await db.query("SELECT federation_id FROM organization WHERE id=$1", [
        club,
      ])
    ).rows[0].federation_id,
  ).toBe(federation);
  // The first president still takes office: nobody held the presidency.
  await accept(out.invitation, await user("Camille Club", "club@example.test"));
  expect(
    (await consoleOrganization(db, support, club)).officers.map((o) => o.role),
  ).toEqual(["club_president"]);
});

it("resends and cancels its own invitation; never names a president over a sitting one", async () => {
  const out = (await consoleExecute(
    db,
    owner,
    create("club", "Club Sans Réponse", "silent@example.test"),
  )) as { id: string; invitation: string };
  const resent = (await consoleExecute(db, support, {
    action: "resendInvitation",
    id: out.invitation,
  })) as { id: string };
  expect(resent.id).not.toBe(out.invitation);
  // The old link no longer works; the list shows only the live one.
  const revoked = async (id: string) =>
    (
      await db.query(
        "SELECT revoked_at IS NOT NULL AS r FROM invitation WHERE id=$1",
        [id],
      )
    ).rows[0].r as boolean;
  expect(await revoked(out.invitation)).toBe(true);
  expect(
    (await consoleOrganization(db, support, out.id)).invitations.map(
      (i) => i.state,
    ),
  ).toEqual(["pending"]);
  await consoleExecute(db, support, {
    action: "cancelInvitation",
    id: resent.id,
  });
  expect(
    (await consoleOrganization(db, support, out.id)).invitations.map(
      (i) => i.state,
    ),
  ).toEqual(["revoked"]);
  // A new first president, then a second one while the first one is still pending: the earlier link stops.
  const a = (await consoleExecute(
    db,
    support,
    consoleCommand.parse({
      action: "invitePresident",
      organizationId: out.id,
      firstName: "A",
      lastName: "A",
      email: "a@example.test",
    }),
  )) as { id: string };
  const b = (await consoleExecute(
    db,
    support,
    consoleCommand.parse({
      action: "invitePresident",
      organizationId: out.id,
      firstName: "B",
      lastName: "B",
      email: "b@example.test",
    }),
  )) as { id: string };
  expect(await revoked(a.id)).toBe(true);
  await accept(b.id, await user("B", "b@example.test"));
  // Now in office: the hub refuses to invite, and an older platform link cannot take over.
  await expect(
    consoleExecute(
      db,
      support,
      consoleCommand.parse({
        action: "invitePresident",
        organizationId: out.id,
        firstName: "C",
        lastName: "C",
        email: "c@example.test",
      }),
    ),
  ).rejects.toMatchObject({ code: "PRESIDENT_IN_OFFICE" });
  await expect(
    consoleExecute(
      db,
      support,
      consoleCommand.parse({
        action: "invitePresident",
        organizationId: club,
        firstName: "C",
        lastName: "C",
        email: "c@example.test",
      }),
    ),
  ).rejects.toMatchObject({ code: "PRESIDENT_IN_OFFICE" });
  const forged = (
    await db.query(
      "INSERT INTO invitation(organization_id,email,role,token_hash,expires_at,created_by,issued_by_platform) VALUES($1,'d@example.test','club_president',$2,now()+interval '7 days',$3,true) RETURNING id",
      [out.id, randomUUID(), support.userId],
    )
  ).rows[0].id as string;
  await expect(
    accept(forged, await user("D", "d@example.test")),
  ).rejects.toMatchObject({ code: "INVITATION_INVALID" });
  // Finance cannot resend or cancel.
  await expect(
    consoleExecute(db, finance, { action: "cancelInvitation", id: forged }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
});

it("refuses a federation for a federation, and an unknown federation", async () => {
  expect(() =>
    consoleCommand.parse({
      action: "createOrganization",
      kind: "federation",
      name: "Fédé B",
      countryCode: "BE",
      federationId: federation,
      president: { firstName: "x", lastName: "y", email: "x@example.test" },
    }),
  ).toThrow();
  await expect(
    consoleExecute(
      db,
      owner,
      create("club", "Club Perdu", "lost@example.test", randomUUID()),
    ),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});

it("gives the new organisation its sport: open in its country, the federation's for a club in one (multi-sport, step 6)", async () => {
  const fed = (await consoleExecute(db, owner, create("federation", "Fédé Sport", "fed-sport@example.test"))) as { id: string };
  expect((await db.query("SELECT sport FROM organization WHERE id=$1", [fed.id])).rows[0].sport).toBe("powerchair_football");
  // A sport the catalogue does not open is refused.
  await expect(consoleExecute(db, owner, consoleCommand.parse({ ...create("club", "Club Basket", "basket@example.test"), sport: "wheelchair_basketball" }))).rejects.toMatchObject({ code: "SPORT_NOT_OPEN" });
  // A federation of another sport (written by hand here): its club takes its sport, another one is refused.
  const other = (await db.query("INSERT INTO organization(name,kind,sport) VALUES('Fédé Hockey','federation','powerchair_hockey') RETURNING id")).rows[0].id as string;
  await expect(consoleExecute(db, owner, consoleCommand.parse({ ...create("club", "Club Mêlé", "mix@example.test", other), sport: "powerchair_football" }))).rejects.toMatchObject({ code: "SPORT_MISMATCH" });
  const club = (await consoleExecute(db, owner, create("club", "Club Hockey", "hockey@example.test", other))) as { id: string };
  expect((await db.query("SELECT sport FROM organization WHERE id=$1", [club.id])).rows[0].sport).toBe("powerchair_hockey");
});
