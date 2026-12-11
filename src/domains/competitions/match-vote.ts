import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { audit, AccessError, type Principal } from "../access/service";
import {
  peopleScope,
  peopleRecords,
  peopleVisibility,
} from "../people/service";
import { manageable } from "./service";

/**
 * Sport Easy, step 4 (docs/SPORT-EASY.md): the man of the match and the
 * coach's marks. Each player of the line-up votes once for a teammate of the
 * same match (a parent votes for the child who played), never for himself,
 * while the match is played and for three days after kick-off; he may change
 * his vote until then. The tally is shown to the staff at once, to the
 * players when the vote closes. The coach marks each player from 1 to 10; a
 * player sees his own mark only.
 */
export const VOTE_DAYS = 3;
const id = z.uuid();
export const matchVoteCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("vote"),
    matchId: id,
    voterId: id,
    votedId: id,
  }),
  z.object({
    action: z.literal("rate"),
    matchId: id,
    ratings: z
      .array(
        z.object({
          profileId: id,
          rating: z.number().int().min(1).max(10).nullable(),
        }),
      )
      .min(1)
      .max(30),
  }),
]);
export type MatchVoteCommand = z.infer<typeof matchVoteCommand>;

/** When the vote closes: three days after kick-off. Pure. */
export function voteClosesAt(startsAt: Date | string) {
  return new Date(new Date(startsAt).getTime() + VOTE_DAYS * 86400000);
}
/** Open while the match is played and its window not over. Pure. */
export function voteOpen(
  m: { status: string; starts_at: Date | string },
  now: Date,
) {
  return m.status === "played" && now < voteClosesAt(m.starts_at);
}
/** The votes each player received, most first; the men of the match share the top (one vote at least). Pure. */
export function tallyVotes(votes: { voted_profile_id: string }[]) {
  const count = new Map<string, number>();
  for (const v of votes)
    count.set(v.voted_profile_id, (count.get(v.voted_profile_id) ?? 0) + 1);
  const top = Math.max(0, ...count.values());
  return {
    count,
    mvp: top > 0 ? [...count].filter(([, n]) => n === top).map(([k]) => k) : [],
  };
}

type Line = { profile_id: string; full_name: string; rating: number | null };
type MatchRow = {
  id: string;
  team_id: string;
  status: string;
  starts_at: Date;
};

async function context<T>(
  db: Pool,
  p: Principal,
  matchId: string,
  write: boolean,
  fn: (x: Ctx) => Promise<T>,
) {
  return peopleScope(db, p, write, async (s) => {
    const c = s.client,
      org = s.context.organization_id;
    const all = await peopleRecords(s),
      v = peopleVisibility(s, all);
    const m = (
      await c.query(
        "SELECT id,team_id,status,starts_at FROM match WHERE id=$1 AND organization_id=$2" +
          (write ? " FOR UPDATE" : ""),
        [matchId, org],
      )
    ).rows[0] as MatchRow | undefined;
    if (!m || !v.visibleTeams.has(m.team_id))
      throw new AccessError("NOT_FOUND", 404);
    const lineup = (
      await c.query(
        "SELECT mp.profile_id,cp.full_name,mp.rating FROM match_player mp JOIN club_person cp ON cp.id=mp.profile_id WHERE mp.match_id=$1 AND mp.organization_id=$2 ORDER BY cp.full_name",
        [matchId, org],
      )
    ).rows as Line[];
    // The player himself, and the children a parent may follow.
    const subjects = new Set([
      ...(v.own ? [v.own.id] : []),
      ...v.authorizedRelations.map((r) => r.subject_profile_id),
    ]);
    return fn({
      c,
      org,
      userId: s.p.userId,
      m,
      lineup,
      subjects,
      manage: manageable(s, v.visibleTeams).has(m.team_id),
    });
  });
}
type Ctx = {
  c: PoolClient;
  org: string;
  userId: string;
  m: MatchRow;
  lineup: Line[];
  subjects: Set<string>;
  manage: boolean;
};

export async function matchVoteView(db: Pool, p: Principal, matchId: string) {
  return context(
    db,
    p,
    matchId,
    false,
    async ({ c, org, m, lineup, subjects, manage }) => {
      const votes = (
        await c.query(
          "SELECT voter_profile_id,voted_profile_id FROM match_vote WHERE match_id=$1 AND organization_id=$2",
          [matchId, org],
        )
      ).rows as {
        voter_profile_id: string;
        voted_profile_id: string;
      }[];
      const open = voteOpen(m, new Date()),
        played = m.status === "played",
        shown = manage || (played && !open),
        { count, mvp } = tallyVotes(votes);
      return {
        played,
        open,
        closesAt: voteClosesAt(m.starts_at).toISOString(),
        manage,
        candidates: lineup.map(({ profile_id, full_name }) => ({
          profile_id,
          full_name,
        })),
        // The players this account votes for: himself, or the children who played.
        voters: lineup
          .filter((x) => subjects.has(x.profile_id))
          .map(({ profile_id, full_name }) => ({
            profile_id,
            full_name,
            voted:
              votes.find((v) => v.voter_profile_id === profile_id)
                ?.voted_profile_id ?? null,
          })),
        cast: votes.length,
        results: shown
          ? lineup
              .filter((x) => count.has(x.profile_id))
              .map(({ profile_id, full_name }) => ({
                profile_id,
                full_name,
                votes: count.get(profile_id) as number,
              }))
              .sort(
                (a, b) =>
                  b.votes - a.votes || a.full_name.localeCompare(b.full_name),
              )
          : null,
        mvp: shown ? mvp : [],
        // The staff mark everyone; a player or a parent reads his own marks only.
        ratings: lineup.filter((x) => manage || subjects.has(x.profile_id)),
      };
    },
  );
}

export async function matchVoteExecute(
  db: Pool,
  p: Principal,
  cmd: MatchVoteCommand,
) {
  return context(
    db,
    p,
    cmd.matchId,
    true,
    async ({ c, org, userId, m, lineup, subjects, manage }) => {
      const inLineup = new Set(lineup.map((x) => x.profile_id));
      if (cmd.action === "vote") {
        if (!voteOpen(m, new Date())) throw new AccessError("VOTE_CLOSED", 409);
        if (!subjects.has(cmd.voterId) || !inLineup.has(cmd.voterId))
          throw new AccessError("FORBIDDEN", 403);
        if (!inLineup.has(cmd.votedId) || cmd.votedId === cmd.voterId)
          throw new AccessError("INVALID_VOTE", 400);
        await c.query(
          "INSERT INTO match_vote(match_id,organization_id,voter_profile_id,voted_profile_id,voted_by) VALUES($1,$2,$3,$4,$5) ON CONFLICT (match_id,voter_profile_id) DO UPDATE SET voted_profile_id=EXCLUDED.voted_profile_id,voted_by=EXCLUDED.voted_by,updated_at=now()",
          [m.id, org, cmd.voterId, cmd.votedId, userId],
        );
        // The journal names the match only: who voted for whom stays out of it.
        await audit(c, org, userId, "match.vote", m.id);
        return { ok: true };
      }
      if (!manage) throw new AccessError("FORBIDDEN", 403);
      if (m.status !== "played") throw new AccessError("MATCH_NOT_PLAYED", 409);
      for (const r of cmd.ratings) {
        if (!inLineup.has(r.profileId))
          throw new AccessError("INVALID_INPUT", 400);
        await c.query(
          "UPDATE match_player SET rating=$1 WHERE match_id=$2 AND organization_id=$3 AND profile_id=$4",
          [r.rating, m.id, org, r.profileId],
        );
      }
      await audit(c, org, userId, "match.rate", m.id);
      return { ok: true };
    },
  );
}
