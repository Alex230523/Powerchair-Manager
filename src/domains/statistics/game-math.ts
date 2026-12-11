/**
 * Pure calculations of the « Jeu » tab (wave 16, S2): results, form, goal
 * difference, per-match averages and leaders. Only played matches reach
 * them; the service filters on status.
 */
export type Outcome = "W" | "D" | "L";
export type PlayedMatch = { id: string; starts_at: string; team: string; opponent: string; kind: string; our: number; their: number };

export const outcome = (our: number, their: number): Outcome => (our > their ? "W" : our < their ? "L" : "D");

/** Played, won, drawn, lost, goals for and against, difference, win rate and the last five results (oldest first). */
export function record(matches: PlayedMatch[]) {
  const sorted = [...matches].sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id));
  const r = { played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 };
  for (const m of sorted) {
    r.played++;
    r.goalsFor += m.our;
    r.goalsAgainst += m.their;
    const o = outcome(m.our, m.their);
    if (o === "W") r.won++;
    else if (o === "D") r.drawn++;
    else r.lost++;
  }
  return {
    ...r,
    difference: r.goalsFor - r.goalsAgainst,
    winRate: r.played ? Math.round((r.won / r.played) * 100) : null,
    form: sorted.slice(-5).map((m) => outcome(m.our, m.their)),
  };
}
/** A record per key (team, opponent, competition), sorted by name. */
export function recordsBy(matches: PlayedMatch[], key: (m: PlayedMatch) => string) {
  const groups = new Map<string, PlayedMatch[]>();
  for (const m of matches) groups.set(key(m), [...(groups.get(key(m)) ?? []), m]);
  return [...groups].map(([name, list]) => ({ name, ...record(list) })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Per match, two decimals; nothing without a match. */
export const perMatch = (total: number, matches: number) => (matches ? Math.round((total / matches) * 100) / 100 : null);

export type PlayerLine = {
  profile: string;
  name: string;
  team: string;
  matches: number;
  starts: number;
  minutes: number;
  goals: number;
  assists: number;
  yellow: number;
  red: number;
  /** Sport Easy, step 3: the results of the matches the player played, and the last five (oldest first). */
  won: number;
  drawn: number;
  lost: number;
  form: Outcome[];
  /** Sport Easy, step 4: times elected man of the match (closed votes only), and the coach's marks (1 to 10). */
  mvp: number;
  ratingAvg: number | null;
  ratingMax: number | null;
  ratingMin: number | null;
};
type PlayerRow = {
  profile_id: string;
  full_name: string;
  team: string;
  starter: boolean;
  minutes: number;
  goals: number;
  assists: number;
  yellow_cards: number;
  red_card: boolean;
  /** The match, to count results; without it, no result is counted. */
  match_id?: string;
  starts_at?: string;
  our?: number | null;
  their?: number | null;
  /** Sport Easy, step 4: elected man of this match, and the coach's mark. */
  mvp?: boolean;
  rating?: number | null;
};
/** Adds up a player's lines (one per match played), whatever the team. */
export function playerLines(rows: PlayerRow[]) {
  const by = new Map<string, Omit<PlayerLine, "form" | "ratingAvg" | "ratingMax" | "ratingMin"> & { teams: Set<string>; played: { at: string; id: string; o: Outcome }[]; ratings: number[] }>();
  for (const r of rows) {
    const p = by.get(r.profile_id) ?? { profile: r.profile_id, name: r.full_name, team: "", teams: new Set<string>(), played: [], ratings: [], mvp: 0, matches: 0, starts: 0, minutes: 0, goals: 0, assists: 0, yellow: 0, red: 0, won: 0, drawn: 0, lost: 0 };
    p.teams.add(r.team);
    p.matches++;
    if (r.starter) p.starts++;
    p.minutes += r.minutes;
    p.goals += r.goals;
    p.assists += r.assists;
    p.yellow += r.yellow_cards;
    if (r.red_card) p.red++;
    if (r.mvp) p.mvp++;
    if (r.rating != null) p.ratings.push(r.rating);
    if (r.match_id && r.our != null && r.their != null) {
      const o = outcome(r.our, r.their);
      if (o === "W") p.won++;
      else if (o === "D") p.drawn++;
      else p.lost++;
      p.played.push({ at: r.starts_at ?? "", id: r.match_id, o });
    }
    by.set(r.profile_id, p);
  }
  return [...by.values()].map(({ teams, played, ratings, ...p }) => ({
    ...p,
    ratingAvg: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10 : null,
    ratingMax: ratings.length ? Math.max(...ratings) : null,
    ratingMin: ratings.length ? Math.min(...ratings) : null,
    team: [...teams].sort().join(", "),
    form: played
      .sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
      .slice(-5)
      .map((x) => x.o),
  }));
}
/** Sport Easy, step 3: the players' table, by goals then assists then matches, ties by name. */
export function playerTable(lines: PlayerLine[]) {
  return [...lines].sort((a, b) => b.goals - a.goals || b.assists - a.assists || b.matches - a.matches || a.name.localeCompare(b.name));
}
/** The top `limit` by a count, ties by name; nobody at zero. */
export function leaders(lines: PlayerLine[], by: "goals" | "assists", limit = 10) {
  return lines
    .filter((l) => l[by] > 0)
    .sort((a, b) => b[by] - a[by] || a.name.localeCompare(b.name))
    .slice(0, limit)
    .map((l) => ({ ...l, total: l[by], average: perMatch(l[by], l.matches) }));
}
