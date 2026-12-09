import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { AccessError, audit, type Principal } from "../access/service";
import { may, operatorScope } from "./service";
import { classesOf, isSportCode, sportCodes, sportOf } from "../sports/catalogue";

/**
 * Multi-sport, step 7 (docs/MULTI-SPORT.md §5.3): the sports in the hub.
 *
 * - « Pays et sports »: the catalogue as it is written in the code (rules,
 *   classification, countries where a sport opens, options of the doubt rule)
 *   and how many clubs and federations play each sport. A sport « en
 *   préparation » is listed here and hidden from the sign-up.
 * - Changing an organisation's sport after something was played (§5.1 bis):
 *   only the platform's team, with a reason kept in the journal. A club in a
 *   federation plays the federation's sport, so it is the federation that
 *   changes, its clubs with it. Matches and classifications already entered
 *   keep their rows; the options of the former sport are removed.
 */
export const sportChangeCommand = z.object({
  action: z.literal("changeSport"),
  organizationId: z.uuid(),
  sport: z.string().regex(/^[a-z][a-z_]{1,39}$/),
  reason: z.string().trim().min(5).max(500),
});
export type SportChangeCommand = z.infer<typeof sportChangeCommand>;

export type SportRow = {
  code: string;
  name: string;
  governingBody: string;
  classification: string;
  classes: string;
  playersOnField: number;
  periods: string;
  speedLimitKmh: number | null;
  open: boolean;
  countries: readonly string[] | null;
  doubtOptions: readonly string[];
  audit: string;
  clubs: number;
  federations: number;
};

export async function consoleSports(db: Pool, p: Principal, locale: "fr" | "nl" | "en" = "fr") {
  return operatorScope(
    db,
    p,
    async (c) => {
      const counts = new Map(
        (await c.query("SELECT sport,count(*) FILTER (WHERE kind='club')::int AS clubs,count(*) FILTER (WHERE kind='federation')::int AS federations FROM organization GROUP BY sport")).rows.map((r) => [r.sport as string, r as { clubs: number; federations: number }]),
      );
      const rows: SportRow[] = sportCodes.map((code) => {
        const sp = sportOf(code);
        return {
          code,
          name: sp.name[locale],
          governingBody: sp.governingBody,
          classification: sp.classification.family,
          classes: classesOf(code).join(", "),
          playersOnField: sp.playersOnField,
          periods: `${sp.periods} × ${sp.periodMinutes}`,
          speedLimitKmh: sp.speedLimitKmh,
          open: sp.openForSignup,
          countries: sp.countries,
          doubtOptions: sp.doubtOptions,
          audit: sp.audit,
          clubs: counts.get(code)?.clubs ?? 0,
          federations: counts.get(code)?.federations ?? 0,
        };
      });
      // A code in the database the catalogue no longer knows: shown so that it is seen, never hidden.
      const unknown = [...counts.keys()].filter((code) => !isSportCode(code)).map((code) => ({ code, clubs: counts.get(code)!.clubs, federations: counts.get(code)!.federations }));
      return { sports: rows, unknown };
    },
    "countries",
  );
}

/** The sport block of an organisation's page in the hub. */
export async function consoleOrganizationSport(db: Pool, p: Principal, id: string) {
  z.uuid().parse(id);
  return operatorScope(
    db,
    p,
    async (c, o) => {
      const org = (await c.query("SELECT id,kind,sport,federation_id FROM organization WHERE id=$1", [id])).rows[0] as { id: string; kind: string; sport: string; federation_id: string | null } | undefined;
      if (!org) throw new AccessError("NOT_FOUND", 404);
      const clubs = org.kind === "federation" ? ((await c.query("SELECT count(*)::int AS n FROM organization WHERE federation_id=$1 AND kind='club'", [id])).rows[0].n as number) : 0;
      return {
        sport: org.sport,
        /** A club in a federation changes with its federation. */
        fromFederation: org.kind === "club" && !!org.federation_id,
        clubs,
        choices: [...sportCodes],
        canChange: may(o, "organizations", "write"),
      };
    },
    "organizations",
  );
}

export async function consoleSportExecute(db: Pool, p: Principal, command: SportChangeCommand) {
  return operatorScope(
    db,
    p,
    async (c, o) => {
      if (!isSportCode(command.sport)) throw new AccessError("SPORT_UNKNOWN", 400);
      const org = (await c.query("SELECT id,kind,sport,federation_id FROM organization WHERE id=$1 FOR UPDATE", [command.organizationId])).rows[0] as
        | { id: string; kind: string; sport: string; federation_id: string | null }
        | undefined;
      if (!org) throw new AccessError("NOT_FOUND", 404);
      if (org.kind === "club" && org.federation_id) throw new AccessError("SPORT_FROM_FEDERATION", 409);
      if (org.sport === command.sport) return { ok: true as const, changed: 0 };
      return { ok: true as const, changed: (await moveSport(c, o.userId, org, command.sport, command.reason)).length };
    },
    "organizations",
    "write",
  );
}

/**
 * Moves an organisation (a federation with its clubs) to another sport, with
 * the reason in platform_action and each organisation's journal. Exported for
 * the tests, which need a second sport the catalogue does not open yet.
 */
export async function moveSport(c: PoolClient, operatorId: string, org: { id: string; kind: string; sport: string }, sport: string, reason: string) {
  // The federation and its clubs move together: one federation, one sport.
  const ids = (
    await c.query("UPDATE organization SET sport=$2,sport_options='{}' WHERE id=$1 OR (federation_id=$1 AND kind='club' AND $3) RETURNING id", [org.id, sport, org.kind === "federation"])
  ).rows.map((r) => r.id as string);
  // A pending affiliation request between two sports no longer fits: it is withdrawn.
  await c.query(
    "UPDATE organization o SET federation_request_id=NULL,federation_requested_at=NULL,federation_requested_by=NULL WHERE o.federation_request_id IS NOT NULL AND (o.id=ANY($1::uuid[]) OR o.federation_request_id=ANY($1::uuid[])) AND o.sport<>(SELECT f.sport FROM organization f WHERE f.id=o.federation_request_id)",
    [ids],
  );
  for (const id of ids) {
    await c.query("INSERT INTO platform_action(operator_id,organization_id,kind,reason,payload) VALUES($1,$2,'organization.sport_changed',$3,$4)", [
      operatorId,
      id,
      reason,
      JSON.stringify({ from: org.sport, to: sport, via: id === org.id ? null : org.id }),
    ]);
    await audit(c, id, operatorId, "organization.sport_changed_by_platform", id, { from: org.sport, to: sport });
  }
  return ids;
}

export type SportFigures = { code: string; known: boolean; clubs: number; federations: number; players: number; matches30: number; requestsOpen: number };
/**
 * Multi-sport, step 8d (§5.3, « indicateurs de l'accueil par sport »): the
 * hub's home figures per sport. Organisations, active players, matches
 * played in the last 30 days and open « Demander une adaptation » requests
 * (support category « sport »). Counts only; a sport no club plays yet is
 * shown with zeros, a code the catalogue no longer knows is listed after.
 */
export async function sportFigures(c: PoolClient): Promise<SportFigures[]> {
  const rows = (
    await c.query(
      `SELECT o.sport AS code,
              count(*) FILTER (WHERE o.kind='club')::int AS clubs,
              count(*) FILTER (WHERE o.kind='federation')::int AS federations,
              COALESCE(sum((SELECT count(*) FROM club_person cp WHERE cp.organization_id=o.id AND cp.status='active' AND 'player'=ANY(cp.directory_roles))),0)::int AS players,
              COALESCE(sum((SELECT count(*) FROM match m WHERE m.organization_id=o.id AND m.status='played' AND m.starts_at>now()-interval '30 days')),0)::int AS matches30,
              COALESCE(sum((SELECT count(*) FROM support_ticket t WHERE t.organization_id=o.id AND t.category='sport' AND t.state='open')),0)::int AS "requestsOpen"
         FROM organization o GROUP BY o.sport`,
    )
  ).rows as Omit<SportFigures, "known">[];
  const by = new Map(rows.map((r) => [r.code, r]));
  const zero = { clubs: 0, federations: 0, players: 0, matches30: 0, requestsOpen: 0 };
  return [
    ...sportCodes.map((code) => ({ ...zero, ...by.get(code), code, known: true })),
    ...rows.filter((r) => !isSportCode(r.code)).map((r) => ({ ...r, known: false })),
  ];
}
