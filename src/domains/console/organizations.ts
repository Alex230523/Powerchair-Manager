import type { PoolClient } from "pg";
import { AccessError, audit } from "../access/service";
import { inviteProfile, resendInvitation } from "../access/invite";
import { notice } from "../notifications/notice";
import type { ConsoleCommand } from "./schema";
import { linkClient } from "./contacts";
import { DEFAULT_SPORT, isOpenSport } from "../sports/catalogue";

/**
 * Hub, step 2 (06/12/2026): the platform's team creates a federation or a
 * club from the screen and invites its first president; it follows that
 * invitation (resend, cancel) until someone accepts. Until then the script
 * scripts/bootstrap.ts was the only way, from a terminal.
 *
 * Three rules, written in docs/evolutions/2026-12-06-hub-etape-2-creer.md:
 * - the hub names only a FIRST president: never over a sitting presidency
 *   (acceptInvitation checks it again when the link is used);
 * - a club put in a federation is only an affiliation request, which the
 *   federation accepts or refuses in its Clubs screen, as when a club asks;
 * - every gesture goes to platform_action and to the organisation's journal.
 */
type Operator = { userId: string };
type Command = Extract<
  ConsoleCommand,
  {
    action:
      | "createOrganization"
      | "invitePresident"
      | "resendInvitation"
      | "cancelInvitation";
  }
>;

const presidentOf = (kind: string) =>
  kind === "federation" ? "federation_president" : "club_president";
const sitting = `r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())`;
const greeting = (p: { firstName: string; lastName: string }) =>
  `${p.firstName} ${p.lastName}`.trim();
const log = (
  c: PoolClient,
  operator: string,
  org: string,
  kind: string,
  payload: Record<string, unknown>,
) =>
  c.query(
    "INSERT INTO platform_action(operator_id,organization_id,kind,payload) VALUES($1,$2,$3,$4)",
    [operator, org, kind, JSON.stringify(payload)],
  );

/** The presidency invitations of the platform for this organisation, one still usable at a time. */
async function hasPresident(c: PoolClient, org: string, role: string) {
  return !!(
    await c.query(
      `SELECT 1 FROM role_assignment r WHERE r.organization_id=$1 AND r.role=$2 AND ${sitting}`,
      [org, role],
    )
  ).rowCount;
}
async function stopPending(c: PoolClient, org: string, role: string) {
  await c.query(
    "UPDATE invitation SET revoked_at=now() WHERE organization_id=$1 AND role=$2 AND issued_by_platform AND accepted_at IS NULL AND revoked_at IS NULL",
    [org, role],
  );
}

export async function hubOrganizationExecute(
  c: PoolClient,
  o: Operator,
  command: Command,
) {
  if (command.action === "createOrganization") {
    // The same name, kind and country is almost always the same organisation entered twice.
    const twin = (
      await c.query(
        "SELECT id FROM organization WHERE lower(name)=lower($1) AND kind=$2 AND country_code=$3 LIMIT 1",
        [command.name, command.kind, command.countryCode],
      )
    ).rows[0];
    if (twin) throw new AccessError("NAME_TAKEN", 409);
    if (
      !(
        await c.query("SELECT 1 FROM country WHERE code=$1", [
          command.countryCode,
        ])
      ).rowCount
    )
      throw new AccessError("COUNTRY_UNKNOWN", 400);
    let federation: { id: string; name: string; sport: string } | null = null;
    if (command.federationId) {
      federation =
        (
          await c.query(
            "SELECT id,name,sport FROM organization WHERE id=$1 AND kind='federation' AND suspended_at IS NULL",
            [command.federationId],
          )
        ).rows[0] ?? null;
      if (!federation) throw new AccessError("NOT_FOUND", 404);
    }
    // Multi-sport, step 6: one sport per organisation; a club in a federation plays the federation's.
    const sport = command.sport ?? federation?.sport ?? DEFAULT_SPORT;
    if (federation && sport !== federation.sport)
      throw new AccessError("SPORT_MISMATCH", 400);
    if (!federation && !isOpenSport(sport, command.countryCode))
      throw new AccessError("SPORT_NOT_OPEN", 400);
    const id = (
      await c.query(
        // 21: a club waits for its president's acceptance of the processing agreement, as every club.
        `INSERT INTO organization(name,kind,city,country_code,contact_email,dpa_required,federation_request_id,federation_requested_at,federation_requested_by,sport)
         VALUES($1,$2,$3,$4,$5,$6,$7,CASE WHEN $7::uuid IS NULL THEN NULL ELSE now() END,CASE WHEN $7::uuid IS NULL THEN NULL ELSE $8 END,$9) RETURNING id`,
        [
          command.name,
          command.kind,
          command.city,
          command.countryCode,
          command.contactEmail || null,
          command.kind === "club",
          federation?.id ?? null,
          o.userId,
          sport,
        ],
      )
    ).rows[0].id as string;
    const invitation = await inviteProfile(c, id, o.userId, {
      email: command.president.email,
      role: presidentOf(command.kind),
      profileId: null,
      greeting: greeting(command.president),
      issuedByPlatform: true,
    });
    await log(c, o.userId, id, "organization.created", {
      kind: command.kind,
      sport,
      country: command.countryCode,
      federationRequest: federation?.id ?? null,
      invitation: invitation.id,
    });
    await audit(c, id, o.userId, "organization.created_by_platform", id, {
      kind: command.kind,
    });
    if (command.contactId) await linkClient(c, command.contactId, id);
    if (federation) {
      await audit(c, id, o.userId, "club.federation_requested", federation.id);
      await audit(c, federation.id, o.userId, "federation.club_requested", id);
      await notice(
        c,
        federation.id,
        (
          await c.query(
            `SELECT DISTINCT u.id AS user_id,u.email,u.name,pe.locale FROM role_assignment r JOIN "user" u ON u.id=r.user_id AND u.active LEFT JOIN person pe ON pe.user_id=u.id WHERE r.organization_id=$1 AND r.role='federation_president' AND ${sitting}`,
            [federation.id],
          )
        ).rows,
        {
          fr: {
            title: "Demande d'affiliation",
            message: `Le club ${command.name} demande à rejoindre votre fédération. Acceptez ou refusez dans Clubs.`,
          },
          nl: {
            title: "Aansluitingsaanvraag",
            message: `De club ${command.name} vraagt uw federatie te vervoegen. Aanvaard of weiger in Clubs.`,
          },
          en: {
            title: "Affiliation request",
            message: `The club ${command.name} asks to join your federation. Accept or refuse in Clubs.`,
          },
        },
        "/federation/clubs",
        `affiliation_request:${id}:${Date.now()}`,
        "administrative",
      );
    }
    return { ok: true as const, id, invitation: invitation.id };
  }
  if (command.action === "invitePresident") {
    const org = (
      await c.query(
        "SELECT id,kind FROM organization WHERE id=$1 AND kind IN ('club','federation') FOR UPDATE",
        [command.organizationId],
      )
    ).rows[0] as { id: string; kind: string } | undefined;
    if (!org) throw new AccessError("NOT_FOUND", 404);
    const role = presidentOf(org.kind);
    // A sitting presidency hands over by its own succession; the hub does not choose for it.
    if (await hasPresident(c, org.id, role))
      throw new AccessError("PRESIDENT_IN_OFFICE", 409);
    await stopPending(c, org.id, role);
    const invitation = await inviteProfile(c, org.id, o.userId, {
      email: command.email,
      role,
      profileId: null,
      greeting: greeting(command),
      issuedByPlatform: true,
    });
    await log(c, o.userId, org.id, "president.invited", {
      invitation: invitation.id,
    });
    await audit(
      c,
      org.id,
      o.userId,
      "platform.president_invited",
      invitation.id,
    );
    return { ok: true as const, id: invitation.id };
  }
  // Resend and cancel: only the platform's own presidency invitations, never one a club or a federation sent.
  const inv = (
    await c.query(
      "SELECT i.id,i.organization_id,i.role FROM invitation i WHERE i.id=$1 AND i.issued_by_platform AND i.role IN ('club_president','federation_president') AND i.accepted_at IS NULL FOR UPDATE",
      [command.id],
    )
  ).rows[0] as
    { id: string; organization_id: string; role: string } | undefined;
  if (!inv) throw new AccessError("NOT_FOUND", 404);
  if (command.action === "resendInvitation") {
    if (await hasPresident(c, inv.organization_id, inv.role))
      throw new AccessError("PRESIDENT_IN_OFFICE", 409);
    const again = await resendInvitation(
      c,
      inv.organization_id,
      o.userId,
      inv.id,
    );
    await log(c, o.userId, inv.organization_id, "president.resent", {
      invitation: again.id,
      from: inv.id,
    });
    return { ok: true as const, id: again.id };
  }
  await c.query(
    "UPDATE invitation SET revoked_at=COALESCE(revoked_at,now()) WHERE id=$1",
    [inv.id],
  );
  await log(c, o.userId, inv.organization_id, "president.cancelled", {
    invitation: inv.id,
  });
  await audit(c, inv.organization_id, o.userId, "invitation.revoked", inv.id);
  return { ok: true as const };
}

export type PresidencyInvitation = {
  id: string;
  email: string | null;
  role: string;
  state: "pending" | "expired" | "revoked" | "accepted";
  created_at: string;
  expires_at: string;
  by_platform: boolean;
};

/** The presidency invitations of an organisation, newest first; the address only for who can act. */
export async function presidencyInvitations(
  c: PoolClient,
  org: string,
  withEmail: boolean,
) {
  return (
    await c.query(
      `SELECT i.id,${withEmail ? "i.email" : "NULL"} AS email,i.role,i.created_at,i.expires_at,i.issued_by_platform AS by_platform,
              CASE WHEN i.accepted_at IS NOT NULL THEN 'accepted' WHEN i.revoked_at IS NOT NULL THEN 'revoked' WHEN i.expires_at<now() THEN 'expired' ELSE 'pending' END AS state
         FROM invitation i WHERE i.organization_id=$1 AND i.role IN ('club_president','federation_president') AND NOT EXISTS(SELECT 1 FROM invitation n WHERE n.resent_from=i.id)
        ORDER BY i.created_at DESC LIMIT 8`,
      [org],
    )
  ).rows as PresidencyInvitation[];
}

/** What the « Créer une organisation » form offers: the countries, and the federations a club may ask to join. */
export async function createOptions(c: PoolClient) {
  const countries = (
    await c.query(
      "SELECT code,name_fr,name_nl,name_en FROM country ORDER BY sort,code",
    )
  ).rows as {
    code: string;
    name_fr: string;
    name_nl: string;
    name_en: string;
  }[];
  const federations = (
    await c.query(
      "SELECT id,name,country_code AS country FROM organization WHERE kind='federation' AND suspended_at IS NULL ORDER BY lower(name)",
    )
  ).rows as { id: string; name: string; country: string }[];
  return { countries, federations };
}
