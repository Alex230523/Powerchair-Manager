import type { Pool } from "pg";
import {
  AccessError,
  account,
  active,
  type Principal,
} from "../access/service";
import { ownProfiles } from "../calendar/access";
import { seasonOptions } from "../scope/service";
import {
  outcome,
  playerLines,
  recordsBy,
  type Outcome,
  type PlayedMatch,
} from "./game-math";
import { MVP_JOIN } from "./game";

/**
 * Sport Easy, step 3 (docs/SPORT-EASY.md): « Mes statistiques ». A player sees
 * his own figures, a parent those of the children he may follow (the same
 * profiles as his calendar), season by season. Never anyone else's: the
 * club's table stays in the staff's Statistiques.
 */
export async function myStatistics(db: Pool, p: Principal, seasonId?: string) {
  const c = await db.connect();
  try {
    const a = await active(c, p);
    if (a.kind !== "club") throw new AccessError("CLUB_ONLY");
    const user = await account(c, p);
    const org = a.organization_id as string;
    const own = [
      ...(await ownProfiles(c, {
        ...a,
        twoFactorEnabled: !!user.twoFactorEnabled,
      })),
    ];
    const seasons = (await seasonOptions(c, org)).map((s) => ({
      id: s.id,
      name: s.name,
      starts_on: s.starts_on,
      ends_on: s.ends_on,
      current: s.current,
    }));
    const season =
      seasons.find((s) => s.id === seasonId) ??
      seasons.find((s) => s.current) ??
      seasons[0] ??
      null;
    const rows = season
      ? ((
          await c.query(
            `SELECT mp.profile_id,cp.full_name,t.name AS team,mp.starter,mp.minutes,mp.goals,mp.assists,mp.yellow_cards,mp.red_card,
                    x.id AS match_id,to_char(x.starts_at AT TIME ZONE 'Europe/Brussels','YYYY-MM-DD"T"HH24:MI') AS starts_at,x.our_score AS our,x.their_score AS their,
                    x.opponent,x.kind,x.home,x.competition,mp.rating,
                    (x.starts_at + interval '3 days' <= now() AND v.got > 0 AND v.got = v.top) AS mvp
               FROM match_player mp JOIN match x ON x.id=mp.match_id AND x.organization_id=mp.organization_id JOIN team t ON t.id=x.team_id
               JOIN club_person cp ON cp.id=mp.profile_id AND cp.organization_id=mp.organization_id
               ${MVP_JOIN}
              WHERE mp.organization_id=$1 AND mp.profile_id=ANY($2::uuid[]) AND x.status='played' AND x.score_status<>'proposed'
                AND x.starts_at>=$3::date AND x.starts_at<$4::date+1
              ORDER BY x.starts_at,x.id`,
            [org, own, season.starts_on, season.ends_on],
          )
        ).rows as {
          profile_id: string;
          full_name: string;
          team: string;
          starter: boolean;
          minutes: number;
          goals: number;
          assists: number;
          yellow_cards: number;
          red_card: boolean;
          match_id: string;
          starts_at: string;
          our: number;
          their: number;
          opponent: string;
          kind: string;
          home: boolean;
          competition: string;
          rating: number | null;
          mvp: boolean;
        }[])
      : [];
    const names = new Map(
      (
        await c.query(
          "SELECT id,full_name FROM club_person WHERE organization_id=$1 AND id=ANY($2::uuid[]) ORDER BY full_name",
          [org, own],
        )
      ).rows.map((r) => [r.id as string, r.full_name as string]),
    );
    const lines = new Map(playerLines(rows).map((l) => [l.profile, l]));
    return {
      seasons: seasons.map(({ id, name }) => ({ id, name })),
      season: season ? { id: season.id, name: season.name } : null,
      people: [...names].map(([profile, name]) => {
        const mine = rows.filter((r) => r.profile_id === profile);
        const matches: PlayedMatch[] = mine.map((r) => ({
          id: r.match_id,
          starts_at: r.starts_at,
          team: r.team,
          opponent: r.opponent,
          kind: r.kind,
          our: r.our,
          their: r.their,
        }));
        return {
          profile,
          name,
          line: lines.get(profile) ?? null,
          byKind: recordsBy(matches, (m) => m.kind),
          recent: mine
            .slice(-5)
            .reverse()
            .map((r) => ({
              id: r.match_id,
              starts_at: r.starts_at,
              team: r.team,
              opponent: r.opponent,
              home: r.home,
              competition: r.competition,
              our: r.our,
              their: r.their,
              outcome: outcome(r.our, r.their) as Outcome,
              goals: r.goals,
              assists: r.assists,
              minutes: r.minutes,
              // Sport Easy, step 4: his own mark and whether he was elected.
              rating: r.rating,
              mvp: r.mvp,
            })),
        };
      }),
    };
  } finally {
    c.release();
  }
}
