import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { audit, AccessError, type Principal } from "../access/service";
import {
  peopleScope,
  peopleRecords,
  peopleVisibility,
} from "../people/service";
import { matchKinds } from "./schema";
import { manageable } from "./service";

/**
 * Sport Easy, step 6 (docs/SPORT-EASY.md): the club's book of opponents and
 * its list of competitions. A match points to them by id; its text columns
 * `opponent` and `competition` keep the displayed name, copied again on every
 * save and every rename, because some fifty screens read them. Two names that
 * differ only by case or spaces are the same record: typing « fc lions » in a
 * match form finds « FC Lions » instead of creating a second opponent.
 */
type Db = Pool | PoolClient;
const id = z.uuid();
const text = (n: number) => z.string().trim().max(n);

/** The key two spellings share: trimmed, single spaces, lower case. Pure. */
export const nameKey = (name: string) =>
  name.trim().replace(/\s+/g, " ").toLowerCase();
/** The spelling kept: trimmed, single spaces. Pure. */
export const cleanName = (name: string) => name.trim().replace(/\s+/g, " ");
const KEY = "lower(regexp_replace(trim(name), '\\s+', ' ', 'g'))";

/** Finds the opponent under this name, or files it; an archived one comes back. */
export async function resolveOpponent(c: Db, org: string, name: string) {
  const found = (
    await c.query(
      `SELECT id,name,archived FROM club_opponent WHERE organization_id=$1 AND ${KEY}=$2`,
      [org, nameKey(name)],
    )
  ).rows[0];
  if (found) {
    if (found.archived)
      await c.query("UPDATE club_opponent SET archived=false WHERE id=$1", [
        found.id,
      ]);
    return { id: found.id as string, name: found.name as string };
  }
  const row = (
    await c.query(
      "INSERT INTO club_opponent(organization_id,name) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING id,name",
      [org, cleanName(name)],
    )
  ).rows[0];
  // A second save at the same instant filed it first.
  return (row ??
    (
      await c.query(
        `SELECT id,name FROM club_opponent WHERE organization_id=$1 AND ${KEY}=$2`,
        [org, nameKey(name)],
      )
    ).rows[0]) as { id: string; name: string };
}

/** The same for a competition; an empty name is « no competition ». */
export async function resolveCompetition(
  c: Db,
  org: string,
  name: string,
  kind: (typeof matchKinds)[number],
) {
  if (cleanName(name).length < 2) return null;
  const found = (
    await c.query(
      `SELECT id,name,archived FROM club_competition WHERE organization_id=$1 AND ${KEY}=$2`,
      [org, nameKey(name)],
    )
  ).rows[0];
  if (found) {
    if (found.archived)
      await c.query("UPDATE club_competition SET archived=false WHERE id=$1", [
        found.id,
      ]);
    return { id: found.id as string, name: found.name as string };
  }
  const row = (
    await c.query(
      "INSERT INTO club_competition(organization_id,name,kind) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id,name",
      [org, cleanName(name), kind],
    )
  ).rows[0];
  return (row ??
    (
      await c.query(
        `SELECT id,name FROM club_competition WHERE organization_id=$1 AND ${KEY}=$2`,
        [org, nameKey(name)],
      )
    ).rows[0]) as { id: string; name: string };
}

const target = z.enum(["opponent", "competition"]);
export const registryCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("opponent"),
    id,
    name: text(120).min(2),
    city: text(120).default(""),
    contactName: text(120).default(""),
    contactEmail: z.union([z.literal(""), z.email().max(200)]).default(""),
    contactPhone: text(40).default(""),
    notes: text(1000).default(""),
  }),
  z.object({
    action: z.literal("competition"),
    id,
    name: text(120).min(2),
    kind: z.enum(matchKinds),
  }),
  z.object({ action: z.literal("archive"), target, id, archived: z.boolean() }),
  /** Two records for the same club or cup: the matches of `from` move to `into`, and `from` goes. */
  z.object({ action: z.literal("merge"), target, from: id, into: id }),
]);
export type RegistryCommand = z.infer<typeof registryCommand>;

/** Who keeps the book: whoever may edit the club's matches. */
async function keeper<T>(
  db: Pool,
  p: Principal,
  write: boolean,
  run: (c: PoolClient, org: string, teams: string[]) => Promise<T>,
) {
  return peopleScope(db, p, write, async (s) => {
    const all = await peopleRecords(s),
      v = peopleVisibility(s, all);
    const can = manageable(s, v.visibleTeams);
    if (!can.size) throw new AccessError("FORBIDDEN");
    return run(s.client, s.context.organization_id, [...v.visibleTeams]);
  });
}

const RECORD = `count(*) FILTER (WHERE x.played)::int AS played,
  count(*) FILTER (WHERE x.played AND x.our_score>x.their_score)::int AS won,
  count(*) FILTER (WHERE x.played AND x.our_score=x.their_score)::int AS drawn,
  count(*) FILTER (WHERE x.played AND x.our_score<x.their_score)::int AS lost,
  COALESCE(sum(x.our_score) FILTER (WHERE x.played),0)::int AS goals_for,
  COALESCE(sum(x.their_score) FILTER (WHERE x.played),0)::int AS goals_against`;
const PLAYED = `(m.status='played' AND m.score_status<>'proposed') AS played`;

export async function registryView(db: Pool, p: Principal) {
  return keeper(db, p, false, async (c, org, teams) => {
    const opponents = (
      await c.query(
        `SELECT o.id,o.name,o.city,o.contact_name,o.contact_email,o.contact_phone,o.notes,o.archived,${RECORD},
                to_char(max(x.starts_at) FILTER (WHERE x.played) AT TIME ZONE 'Europe/Brussels','YYYY-MM-DD') AS last_played,
                to_char(min(x.starts_at) FILTER (WHERE x.status='scheduled' AND x.starts_at>=now()) AT TIME ZONE 'Europe/Brussels','YYYY-MM-DD') AS next_match
           FROM club_opponent o
           LEFT JOIN LATERAL (SELECT m.starts_at,m.status,m.our_score,m.their_score,${PLAYED} FROM match m
                               WHERE m.opponent_id=o.id AND m.organization_id=o.organization_id AND m.team_id=ANY($2::uuid[])) x ON true
          WHERE o.organization_id=$1
          GROUP BY o.id ORDER BY o.archived, lower(o.name)`,
        [org, teams],
      )
    ).rows;
    const competitions = (
      await c.query(
        `SELECT k.id,k.name,k.kind,k.archived,count(x.*)::int AS matches,${RECORD},
                max(x.matchday)::int AS last_matchday
           FROM club_competition k
           LEFT JOIN LATERAL (SELECT m.starts_at,m.status,m.our_score,m.their_score,m.matchday,${PLAYED} FROM match m
                               WHERE m.competition_id=k.id AND m.organization_id=k.organization_id AND m.team_id=ANY($2::uuid[])) x ON true
          WHERE k.organization_id=$1
          GROUP BY k.id ORDER BY k.archived, lower(k.name)`,
        [org, teams],
      )
    ).rows;
    return { organization_id: org, opponents, competitions };
  });
}

export async function registryExecute(
  db: Pool,
  p: Principal,
  command: RegistryCommand,
  expected: string,
) {
  return keeper(db, p, true, async (c, org) => {
    if (expected !== org) throw new AccessError("CONTEXT_CHANGED", 409);
    const table = (t: "opponent" | "competition") =>
      t === "opponent" ? "club_opponent" : "club_competition";
    const exists = async (t: "opponent" | "competition", rowId: string) => {
      const row = (
        await c.query(
          `SELECT name FROM ${table(t)} WHERE id=$1 AND organization_id=$2 FOR UPDATE`,
          [rowId, org],
        )
      ).rows[0];
      if (!row) throw new AccessError("NOT_FOUND", 404);
      return row.name as string;
    };
    const taken = async (
      t: "opponent" | "competition",
      rowId: string,
      name: string,
    ) => {
      const other = await c.query(
        `SELECT 1 FROM ${table(t)} WHERE organization_id=$1 AND id<>$2 AND ${KEY}=$3`,
        [org, rowId, nameKey(name)],
      );
      // The same name twice is one club: merge instead of renaming.
      if (other.rowCount) throw new AccessError("RECORD_NAME_TAKEN", 409);
    };
    const userId = p.userId;
    switch (command.action) {
      case "opponent": {
        await exists("opponent", command.id);
        await taken("opponent", command.id, command.name);
        const name = cleanName(command.name);
        await c.query(
          "UPDATE club_opponent SET name=$3,city=$4,contact_name=$5,contact_email=$6,contact_phone=$7,notes=$8 WHERE id=$1 AND organization_id=$2",
          [
            command.id,
            org,
            name,
            command.city,
            command.contactName,
            command.contactEmail,
            command.contactPhone,
            command.notes,
          ],
        );
        // The displayed name follows the record on every match.
        await c.query(
          "UPDATE match SET opponent=$3 WHERE opponent_id=$1 AND organization_id=$2 AND opponent<>$3",
          [command.id, org, name],
        );
        await audit(c, org, userId, "opponent.update", command.id);
        return { ok: true };
      }
      case "competition": {
        await exists("competition", command.id);
        await taken("competition", command.id, command.name);
        const name = cleanName(command.name);
        await c.query(
          "UPDATE club_competition SET name=$3,kind=$4 WHERE id=$1 AND organization_id=$2",
          [command.id, org, name, command.kind],
        );
        await c.query(
          "UPDATE match SET competition=$3 WHERE competition_id=$1 AND organization_id=$2 AND competition<>$3",
          [command.id, org, name],
        );
        await audit(c, org, userId, "competition.update", command.id);
        return { ok: true };
      }
      case "archive": {
        await exists(command.target, command.id);
        // The table comes from the enum, never from the text of the request.
        const archiveIn = table(command.target);
        await c.query(
          `UPDATE ${archiveIn} SET archived=$3 WHERE id=$1 AND organization_id=$2`,
          [command.id, org, command.archived],
        );
        await audit(
          c,
          org,
          userId,
          `${command.target}.${command.archived ? "archive" : "restore"}`,
          command.id,
        );
        return { ok: true };
      }
      case "merge": {
        if (command.from === command.into)
          throw new AccessError("SAME_RECORD", 400);
        await exists(command.target, command.from);
        const name = await exists(command.target, command.into);
        if (command.target === "opponent")
          await c.query(
            "UPDATE match SET opponent_id=$3,opponent=$4 WHERE opponent_id=$1 AND organization_id=$2",
            [command.from, org, command.into, name],
          );
        else
          await c.query(
            "UPDATE match SET competition_id=$3,competition=$4 WHERE competition_id=$1 AND organization_id=$2",
            [command.from, org, command.into, name],
          );
        const mergedIn = table(command.target);
        await c.query(
          `DELETE FROM ${mergedIn} WHERE id=$1 AND organization_id=$2`,
          [command.from, org],
        );
        await audit(c, org, userId, `${command.target}.merge`, command.into, {
          from: command.from,
        });
        return { ok: true };
      }
    }
  });
}

/**
 * Links a match written by another path (friendly between clubs, tournament
 * mirror) to its records, from the names it carries.
 */
export async function linkMatch(c: Db, matchId: string) {
  const m = (
    await c.query(
      "SELECT organization_id,opponent,competition,kind FROM match WHERE id=$1",
      [matchId],
    )
  ).rows[0];
  if (!m) return;
  const o = await resolveOpponent(c, m.organization_id, m.opponent),
    k = await resolveCompetition(c, m.organization_id, m.competition, m.kind);
  await c.query(
    "UPDATE match SET opponent_id=$2,opponent=$3,competition_id=$4,competition=$5 WHERE id=$1",
    [matchId, o.id, o.name, k?.id ?? null, k?.name ?? m.competition],
  );
}
