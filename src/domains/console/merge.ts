import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { AccessError, audit, type Principal } from "../access/service";
import { publish } from "../notifications/queue";
import { brusselsToday } from "../people/service";
import { addDays } from "./home-rules";
import { FRESH_MS, exportOf, orgOf, archivable, readyExport, sameName, startArchive, type Org } from "./archive";
import { may, operatorScope, presidencyOf, requireAccess } from "./service";

/**
 * Hub, step 10b (11/12/2026): merge a club into another (docs/HUB-PLATEFORME.md §4,
 * « Actions destructrices »). Owners only.
 *
 * What moves: the people of the absorbed club (their sheet, without health
 * data nor consents, which were given to the other club) and the accounts of
 * its players, parents and coaches. A person already in the receiving club,
 * or a probable duplicate (same name and birth date), is linked, not copied.
 *
 * What stays: seasons, teams, matches, money and documents, in the absorbed
 * club, archived for 90 days: two ASBL keep two sets of books, and a team of
 * one club is not a team of the other. Its presidency and the coaches of one
 * team are not carried over: the receiving club invites them if it wants.
 */
export const mergeCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("preview"), absorbedId: z.uuid(), targetId: z.uuid() }),
  z.object({
    action: z.literal("merge"),
    absorbedId: z.uuid(),
    targetId: z.uuid(),
    reason: z.string().trim().min(5).max(400),
    confirmName: z.string().trim().min(2).max(120),
    agreedOn: z.iso.date(),
    /** The number of people the preview showed: if it changed meanwhile, the preview is shown again. */
    expectedPeople: z.number().int().min(0),
  }),
]);
export type MergeCommand = z.infer<typeof mergeCommand>;

/** Roles carried over as they are. A club's presidency, or a coach of one team only, are not. */
const MOVED_ROLES = ["player", "guardian", "coach"];
const current = "r.revoked_at IS NULL AND r.valid_from<=now() AND (r.valid_until IS NULL OR r.valid_until>now())";

type Pair = { absorbed: Org & { sport: string; federation_id: string | null }; target: Org & { sport: string; federation_id: string | null } };
async function pairOf(c: PoolClient, absorbedId: string, targetId: string, lock = false): Promise<Pair> {
  if (absorbedId === targetId) throw new AccessError("MERGE_SAME", 400);
  const extra = async (org: Org) => ({ ...org, ...((await c.query("SELECT sport,federation_id FROM organization WHERE id=$1", [org.id])).rows[0] as { sport: string; federation_id: string | null }) });
  const absorbed = await extra(await orgOf(c, absorbedId, lock)),
    target = await extra(await orgOf(c, targetId, lock));
  for (const org of [absorbed, target]) {
    archivable(org);
    if (org.archived_at) throw new AccessError("ALREADY_ARCHIVED", 409);
  }
  // A club plays one sport: its players would land in a club whose screens do not know theirs.
  if (absorbed.sport !== target.sport) throw new AccessError("MERGE_SPORT", 409);
  return { absorbed, target };
}

/** The counts of what moves and what stays, the same query for the preview and the merge. */
async function plan(c: PoolClient, { absorbed, target }: Pair) {
  const people = (
    await c.query(
      `SELECT p.id,p.person_id,
              (SELECT t.id FROM club_person t WHERE t.organization_id=$2 AND t.person_id=p.person_id) AS same,
              (SELECT t.id FROM club_person t WHERE t.organization_id=$2 AND lower(trim(t.full_name))=lower(trim(p.full_name)) AND t.birth_date IS NOT DISTINCT FROM p.birth_date) AS twin
         FROM club_person p WHERE p.organization_id=$1 AND p.status IN ('active','inactive') AND p.anonymized_at IS NULL AND p.merged_into IS NULL`,
      [absorbed.id, target.id],
    )
  ).rows as { id: string; person_id: string; same: string | null; twin: string | null }[];
  const roles = (
    await c.query(
      `SELECT r.user_id,r.role,r.team_id,r.grants,
              EXISTS(SELECT 1 FROM role_assignment t WHERE t.organization_id=$2 AND t.user_id=r.user_id AND t.role=r.role AND t.team_id IS NULL AND ${current.replaceAll("r.", "t.")}) AS has
         FROM role_assignment r JOIN "user" u ON u.id=r.user_id AND u.active WHERE r.organization_id=$1 AND ${current}`,
      [absorbed.id, target.id],
    )
  ).rows as { user_id: string; role: string; team_id: string | null; grants: string[]; has: boolean }[];
  const moving = roles.filter((r) => MOVED_ROLES.includes(r.role) && !r.team_id);
  const count = async (sql: string) => Number((await c.query(sql, [absorbed.id])).rows[0].n);
  return {
    people,
    moving,
    counts: {
      people: people.length,
      newPeople: people.filter((p) => !p.same && !p.twin).length,
      linked: people.filter((p) => p.same).length,
      duplicates: people.filter((p) => !p.same && p.twin).length,
      accounts: new Set(moving.filter((r) => !r.has).map((r) => r.user_id)).size,
      presidency: roles.filter((r) => r.role === "club_president").length,
      teamCoaches: roles.filter((r) => r.role === "coach" && r.team_id).length,
      // What stays in the archived club, readable for 90 days.
      seasons: await count("SELECT count(*)::int AS n FROM season WHERE organization_id=$1"),
      teams: await count("SELECT count(*)::int AS n FROM team WHERE organization_id=$1"),
      transactions: await count("SELECT count(*)::int AS n FROM finance_transaction WHERE organization_id=$1"),
      invoices: await count("SELECT count(*)::int AS n FROM billing_invoice WHERE organization_id=$1"),
    },
    warnings: [...(absorbed.federation_id !== target.federation_id ? ["federation"] : []), ...((await presidencyOf(c, target.id)).length ? [] : ["noPresidency"])],
  };
}

const texts = {
  target: {
    fr: (from: string, n: string) => ({ title: "Un club vous a rejoint", message: `${from} a rejoint votre club : ${n} personnes ont été ajoutées à vos membres, sans équipe. Rangez-les dans vos équipes depuis la liste des membres.` }),
    nl: (from: string, n: string) => ({ title: "Een club heeft zich bij u aangesloten", message: `${from} heeft zich bij uw club aangesloten: ${n} personen werden aan uw leden toegevoegd, zonder ploeg. Deel ze in bij uw ploegen vanuit de ledenlijst.` }),
    en: (from: string, n: string) => ({ title: "A club joined yours", message: `${from} joined your club: ${n} people were added to your members, without a team. Place them in your teams from the member list.` }),
  },
};

export async function mergeExecute(db: Pool, p: Principal, input: MergeCommand) {
  return operatorScope(db, p, async (c, o) => {
    requireAccess(o, "organizations", "write");
    if (o.role !== "owner") throw new AccessError("FORBIDDEN");
    if (input.action === "preview") {
      const pair = await pairOf(c, input.absorbedId, input.targetId);
      const r = await plan(c, pair);
      const state = async (org: string) => {
        const x = await exportOf(c, org);
        return x ? { status: x.status, ready_at: x.ready_at, fresh: x.status === "ready" && !!x.ready_at && Date.now() - new Date(x.ready_at).getTime() <= FRESH_MS } : null;
      };
      return { absorbed: pair.absorbed.name, target: pair.target.name, counts: r.counts, warnings: r.warnings, exports: { absorbed: await state(pair.absorbed.id), target: await state(pair.target.id) } };
    }
    const pair = await pairOf(c, input.absorbedId, input.targetId, true);
    const { absorbed, target } = pair;
    if (!sameName(input.confirmName, absorbed.name)) throw new AccessError("NAME_MISMATCH", 400);
    // The agreement of both presidencies: written, dated, within the last year, never in the future.
    if (input.agreedOn > brusselsToday() || input.agreedOn < addDays(brusselsToday(), -365)) throw new AccessError("MERGE_AGREEMENT_DATE", 400);
    // Both clubs' data leave before anything moves.
    const exported = await readyExport(c, absorbed.id);
    await readyExport(c, target.id);
    const r = await plan(c, pair);
    if (r.counts.people !== input.expectedPeople) throw new AccessError("MERGE_CHANGED", 409);

    // The people: linked to the sheet the receiving club already has, or copied without health nor consent.
    for (const person of r.people) {
      const into =
        person.same ??
        person.twin ??
        ((
          await c.query(
            `INSERT INTO club_person(organization_id,person_id,full_name,birth_date,email,phone,joined_on,postal_address)
               SELECT $2,person_id,full_name,birth_date,email,phone,CURRENT_DATE,postal_address FROM club_person WHERE id=$1 RETURNING id`,
            [person.id, target.id],
          )
        ).rows[0].id as string);
      await c.query("UPDATE club_person SET status='transferred',merged_into=$2,updated_at=now(),version=version+1 WHERE id=$1", [person.id, into]);
    }
    // The parents' links, between two people who both moved.
    await c.query(
      `INSERT INTO guardian_relationship(organization_id,guardian_profile_id,subject_profile_id,kind,can_view,can_edit,starts_on,ends_on,authorization_note,verified_by)
         SELECT $2,g.merged_into,s.merged_into,r.kind,r.can_view,r.can_edit,CURRENT_DATE,r.ends_on,r.authorization_note,r.verified_by
           FROM guardian_relationship r JOIN club_person g ON g.id=r.guardian_profile_id JOIN club_person s ON s.id=r.subject_profile_id
          WHERE r.organization_id=$1 AND r.revoked_at IS NULL AND (r.ends_on IS NULL OR r.ends_on>=CURRENT_DATE)
            AND g.merged_into IS NOT NULL AND s.merged_into IS NOT NULL AND g.merged_into<>s.merged_into
         ON CONFLICT DO NOTHING`,
      [absorbed.id, target.id],
    );
    // The accounts: the same role in the receiving club, the same delegated rights.
    for (const role of r.moving.filter((x) => !x.has)) {
      await c.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2) ON CONFLICT (organization_id,user_id) DO UPDATE SET active=true", [target.id, role.user_id]);
      await c.query("INSERT INTO role_assignment(organization_id,user_id,role,grants,created_by) VALUES($1,$2,$3,$4,$5)", [target.id, role.user_id, role.role, role.grants, o.userId]);
    }
    const base = process.env.BETTER_AUTH_URL ?? "";
    const reason = `Fusionné dans ${target.name} : ${input.reason}`.slice(0, 400);
    const archive = await startArchive(c, o.userId, absorbed, exported.id, reason, base, ["merged", target.name]);
    const id = (
      await c.query("INSERT INTO hub_merge(absorbed_id,target_id,archive_id,reason,agreed_on,merged_by,counts) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id", [
        absorbed.id,
        target.id,
        archive.id,
        input.reason,
        input.agreedOn,
        o.userId,
        JSON.stringify(r.counts),
      ])
    ).rows[0].id as string;
    // The journal keeps the counts, never the people.
    for (const [org, kind] of [
      [absorbed.id, "merge.absorbed"],
      [target.id, "merge.target"],
    ] as const)
      await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,$3,$4,$5)", [o.userId, org, kind, input.reason, JSON.stringify({ mergeId: id, counts: r.counts, agreedOn: input.agreedOn })]);
    await audit(c, target.id, o.userId, "platform.merge_received", id, { people: r.counts.people });
    for (const pres of await presidencyOf(c, target.id)) {
      const l = pres.locale === "nl" || pres.locale === "en" ? pres.locale : "fr";
      const t = texts.target[l](absorbed.name, String(r.counts.newPeople + r.counts.duplicates + r.counts.linked));
      await publish(c, {
        organizationId: target.id,
        userId: pres.user_id,
        email: pres.email,
        kind: "platform_announcement",
        category: "security",
        eventKey: `merge:${id}:target`,
        resourceType: "organization",
        resourceId: id,
        locale: l,
        variables: { name: pres.name, organization: "", url: `${base}/${l}/people`, title: t.title, message: t.message },
      });
    }
    return { ok: true as const, id, archiveId: archive.id, until: archive.until, counts: r.counts };
  });
}

/** For the merge card: the clubs of the same sport one may merge into, and the merge already done, if any. */
export async function mergeView(db: Pool, p: Principal, organizationId: string) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const org = (await c.query("SELECT id,name,sport,kind='club' AND NOT is_demo AND archived_at IS NULL AND closed_at IS NULL AS mergeable FROM organization WHERE id=$1", [organizationId])).rows[0] as
        | { id: string; name: string; sport: string; mergeable: boolean }
        | undefined;
      if (!org) throw new AccessError("NOT_FOUND", 404);
      const done = (
        await c.query(
          `SELECT m.id,m.merged_at,m.agreed_on,m.counts,a.name AS absorbed,t.name AS target,m.absorbed_id,m.target_id FROM hub_merge m
             JOIN organization a ON a.id=m.absorbed_id JOIN organization t ON t.id=m.target_id WHERE m.absorbed_id=$1 OR m.target_id=$1 ORDER BY m.merged_at DESC LIMIT 5`,
          [org.id],
        )
      ).rows as { id: string; merged_at: string; agreed_on: string; counts: Record<string, number>; absorbed: string; target: string; absorbed_id: string; target_id: string }[];
      const canAct = may(o, "organizations", "write") && o.role === "owner";
      const targets =
        canAct && org.mergeable
          ? ((
            await c.query(
              "SELECT id,name FROM organization WHERE kind='club' AND sport=$2 AND id<>$1 AND NOT is_demo AND archived_at IS NULL AND closed_at IS NULL ORDER BY name LIMIT 500",
              [org.id, org.sport],
            )
          ).rows as { id: string; name: string }[])
        : [];
      return { name: org.name, mergeable: org.mergeable, canAct, targets, merges: done };
    },
    "organizations",
  );
}
