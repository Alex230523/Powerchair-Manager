/**
 * Multi-sport, step 1 (docs/MULTI-SPORT.md §4.2, ticket #189): the catalogue
 * of the sports the platform knows. Pure module, no database: every screen and
 * service that depends on the sport will read its values here instead of a
 * constant written for powerchair football.
 *
 * Step 1 only adds the catalogue and `organization.sport`; nothing reads it
 * yet to change a behaviour. The powerchair values below are the ones the code
 * already uses (tests/sports-catalogue.test.ts checks they stay equal), so the
 * later steps can move each screen onto the catalogue without changing it.
 *
 * A sport is added only after its full audit (docs/sports/<sport>.md, §7 bis):
 * a value no rulebook confirms is left out and offered as an option.
 */
import type { Locale } from "@/lib/locale";

export const sportCodes = ["powerchair_football", "powerchair_hockey"] as const;
export type SportCode = (typeof sportCodes)[number];
/** Every organization that existed before the catalogue plays this sport. */
export const DEFAULT_SPORT: SportCode = "powerchair_football";

export type Classification =
  /** Classes, with a limit on some of them on the field (powerchair, boccia). */
  | { family: "classes"; values: readonly string[]; maxOnField: Readonly<Record<string, number>> }
  /** Points per player, with a cap for the players on the field (hockey, basketball, rugby). */
  | { family: "points"; min: number; max: number; step: number; capOnField: number }
  /** Eligible or not, nothing more (para ice hockey). */
  | { family: "eligibility" };

/** A court with a goal at each end (powerchair football, hockey). */
export type Court = { length: number; width: number; goalWidth: number; goalAreaDepth: number; goalAreaWidth: number; centreRadius: number };

/**
 * Step 8c bis: what a competition asks of a team on the field. A sport has at
 * least one; the first is the default. Hockey's Super League and its lower
 * divisions do not field the same number of players, nor allow the same
 * sticks, nor play as long (G-sport Vlaanderen rulebook, 15/09/2026).
 */
export type MatchFormat = {
  code: string;
  /** Players on the field, goalkeeper included. */
  playersOnField: number;
  /** Most points on the field (points family); null for no cap. */
  capOnField: number | null;
  /** Most hand sticks on the field at once; null when the sport has no stick rule. */
  maxHandSticks: number | null;
  periods: number;
  periodMinutes: number;
  /** Most players on the match sheet; null when no rulebook sets it. */
  sheetMax: number | null;
};

export type Sport = {
  code: SportCode;
  name: Record<Locale, string>;
  /** The international federation whose rules the catalogue follows. */
  governingBody: string;
  playersOnField: number;
  goalkeeper: boolean;
  classification: Classification;
  periods: number;
  periodMinutes: number;
  standings: { win: number; draw: number; loss: number };
  /** A knockout draw is settled by a shootout (otherwise by the competition's own rule, written by the organizer). */
  shootout: boolean;
  /** Live match events (match_live_event.kind) the sport records. */
  liveEvents: readonly string[];
  /**
   * Step 8c: what each scoring event is worth, and for whom. Powerchair: a
   * goal is one point. Hockey: a goal by a T-stick player is two (G-sport
   * Vlaanderen rulebook, IWAS).
   */
  goalPoints: Readonly<Record<string, { side: "ours" | "theirs"; points: number }>>;
  /** Step 8c: the cards a referee shows, mildest first. */
  cards: readonly string[];
  /** Step 8c: players hold a stick, hand or T (hockey); the profile records which. */
  sticks: boolean;
  /**
   * Step 8c ter: penalty points instead of a count of yellows (hockey: a
   * yellow is one point, a direct red two, and a suspension each time the
   * total reaches an odd number from 3). Null: the federation's yellow
   * threshold, as for powerchair football.
   */
  penaltyPoints: { yellow: number; red: number; from: number } | null;
  /** Step 8c ter: a player plays competition for one club per season (hockey, save an exemption). */
  oneClubPerSeason: boolean;
  /** Step 8c ter: minutes a player sits out after a card on the sideline clock; empty when the sport has none. */
  penaltyMinutes: Readonly<Record<string, number>>;
  /** Step 8c bis: the formats a team can be entered in, the first being the default. */
  formats: readonly MatchFormat[];
  /** Speed a chair must not exceed in play; null when the sport has none. */
  speedLimitKmh: number | null;
  /**
   * Step 5: the playing area drawn on the tactical board, in metres (exercise
   * sheets, match tactics). Positions saved in a drawing are metres from the
   * top left corner, so a sport keeps the drawings made on its own court.
   */
  court: Court;
  /** Offered when a club or federation is created (step 6 onwards). */
  openForSignup: boolean;
  /** Step 6: the countries where it is offered (ISO codes); null for everywhere. */
  countries: readonly string[] | null;
  /**
   * Step 6, doubt rule (§7 bis): the powerchair functions no rulebook of this
   * sport confirms. Off by default, offered as options the club may switch
   * on, each with « Demander une adaptation ». Empty for powerchair football.
   */
  doubtOptions: readonly string[];
  /** Where its audit is written down. */
  audit: string;
};

export const sports: Readonly<Record<SportCode, Sport>> = {
  powerchair_football: {
    code: "powerchair_football",
    name: { fr: "Powerchair football", nl: "Powerchair football", en: "Powerchair football" },
    governingBody: "FIPFA",
    playersOnField: 4,
    goalkeeper: true,
    // FIPFA Laws of the Game: at most two PF2 players on the field at once.
    classification: { family: "classes", values: ["PF1", "PF2"], maxOnField: { PF2: 2 } },
    periods: 2,
    periodMinutes: 20,
    standings: { win: 3, draw: 1, loss: 0 },
    shootout: true,
    liveEvents: ["goal", "goal_against", "assist", "yellow", "red", "sub_in", "sub_out", "timeout", "corner", "corner_against"],
    goalPoints: { goal: { side: "ours", points: 1 }, goal_against: { side: "theirs", points: 1 } },
    cards: ["yellow", "red"],
    sticks: false,
    penaltyPoints: null,
    penaltyMinutes: {},
    oneClubPerSeason: false,
    formats: [{ code: "standard", playersOnField: 4, capOnField: null, maxHandSticks: null, periods: 2, periodMinutes: 20, sheetMax: null }],
    speedLimitKmh: 10,
    // FIPFA laws as read for the tactical board (wave 4): basketball court
    // 28 x 15 m, goal 6 m wide, goal area 5 m deep and 8 m wide.
    court: { length: 28, width: 15, goalWidth: 6, goalAreaDepth: 5, goalAreaWidth: 8, centreRadius: 1.8 },
    openForSignup: true,
    countries: null,
    doubtOptions: [],
    audit: "docs/MULTI-SPORT.md",
  },
  /*
   * Step 8 (docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md, audit redone on
   * 09/12/2026): IWAS values, which are also the Belgian Super League's
   * (G-sport Vlaanderen rulebook of 15/09/2026). The lower divisions (three
   * field players, two halves of ten minutes) are a competition's format,
   * not the sport's. Closed to signup until its demo club and end-to-end
   * tests exist (§7); the platform's team may already move a pilot club.
   */
  powerchair_hockey: {
    code: "powerchair_hockey",
    name: { fr: "Hockey en fauteuil électrique", nl: "Powerchair hockey", en: "Powerchair hockey" },
    governingBody: "IWAS",
    playersOnField: 5,
    goalkeeper: true,
    // IWAS refined classification (2018): 0.5 to 4.5 by half points, 12 on the field.
    classification: { family: "points", min: 0.5, max: 4.5, step: 0.5, capOnField: 12 },
    periods: 2,
    periodMinutes: 20,
    standings: { win: 3, draw: 1, loss: 0 },
    shootout: true,
    // No corner in hockey: the corner buttons stay an option (doubt rule).
    // Step 8c: a T-stick goal counts two, and the green card warns.
    liveEvents: ["goal", "goal_t_stick", "goal_against", "goal_against_t_stick", "assist", "green", "yellow", "red", "sub_in", "sub_out", "timeout"],
    goalPoints: {
      goal: { side: "ours", points: 1 },
      goal_t_stick: { side: "ours", points: 2 },
      goal_against: { side: "theirs", points: 1 },
      goal_against_t_stick: { side: "theirs", points: 2 },
    },
    cards: ["green", "yellow", "red"],
    sticks: true,
    // Step 8c ter (rulebook §3.4): a yellow is 2 minutes off and 1 point; a red, 5 minutes a man short.
    penaltyPoints: { yellow: 1, red: 2, from: 3 },
    penaltyMinutes: { yellow: 2, red: 5 },
    oneClubPerSeason: true,
    // Step 8c bis: Super League 1 + 4, 12 points, 3 hand sticks, 2 x 20 min;
    // 1st and 2nd division 1 + 3, no cap in the rulebook, 2 hand sticks, 2 x 10 min.
    formats: [
      { code: "super_league", playersOnField: 5, capOnField: 12, maxHandSticks: 3, periods: 2, periodMinutes: 20, sheetMax: 10 },
      { code: "division", playersOnField: 4, capOnField: null, maxHandSticks: 2, periods: 2, periodMinutes: 10, sheetMax: 8 },
    ],
    speedLimitKmh: 15,
    // IPCH game rules 2018: 26 x 16 m, goal 2.5 m wide, goal area a half
    // circle of 1.75 m (drawn as its bounding box until the board draws arcs).
    court: { length: 26, width: 16, goalWidth: 2.5, goalAreaDepth: 1.75, goalAreaWidth: 3.5, centreRadius: 0 },
    // Opened by Alex on 09/12/2026, after the audit redone before opening (§0 bis).
    openForSignup: true,
    countries: null,
    doubtOptions: ["corners"],
    audit: "docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md",
  },
};

export function isSportCode(value: unknown): value is SportCode {
  return typeof value === "string" && (sportCodes as readonly string[]).includes(value);
}

/**
 * The sport of an organization. An unknown code (a row written by a newer
 * version, a typo in a script) falls back to the default rather than breaking
 * a page: the column itself only accepts a well-formed code.
 */
export function sportOf(code: string | null | undefined): Sport {
  return sports[isSportCode(code) ? code : DEFAULT_SPORT];
}

export function sportName(code: string | null | undefined, locale: Locale): string {
  return sportOf(code).name[locale];
}

/**
 * Step 2 (docs/MULTI-SPORT.md §5.4): the classification of a sport, read by
 * the services and screens instead of the PF1/PF2 lists written for
 * powerchair football. Two states exist in every sport besides its classes:
 * « pending » (assessment requested) and « not_classified ».
 */
export const classificationStates = ["pending", "not_classified"] as const;

/** The classes a player can be given in the sport, in display order. */
export function classesOf(code: string | null | undefined): readonly string[] {
  const c = sportOf(code).classification;
  if (c.family === "classes") return c.values;
  if (c.family === "eligibility") return ["eligible"];
  const out: string[] = [];
  // Points kept as text with a dot (« 2.5 »): the same value in every language and in the database.
  for (let v = c.min; v <= c.max + 1e-9; v += c.step) out.push(String(Math.round(v * 10) / 10));
  return out;
}
/** A decided class of the sport (not a state). */
export function isClassOf(code: string | null | undefined, value: unknown): value is string {
  return typeof value === "string" && classesOf(code).includes(value);
}
/** What a player's sport profile may hold: a class of the sport or one of the two states. */
export function profileClassificationsOf(code: string | null | undefined): readonly string[] {
  return [...classesOf(code), ...classificationStates];
}
/** The value shown for a profile: its class, a state, or « not_classified » for anything else. */
export function shownClassOf(code: string | null | undefined, value: string | null | undefined): string {
  return value && (isClassOf(code, value) || value === "pending") ? value : "not_classified";
}

/**
 * Whether players with these classes respect the sport's composition rule.
 * `limit` replaces the catalogue's limit (a federation's national team sets
 * its own, national_team.max_pf2): null keeps no limit at all, as before.
 * For classes, `count` is the number of players of the limited class; for
 * points, the total.
 */
export function lineupCheck(code: string | null | undefined, classes: readonly (string | null | undefined)[], limit: number | null): { count: number; ok: boolean } {
  const c = sportOf(code).classification;
  if (c.family === "classes") {
    const limited = Object.keys(c.maxOnField)[0];
    const count = limited ? classes.filter((x) => x === limited).length : 0;
    return { count, ok: limit === null || count <= limit };
  }
  if (c.family === "points") {
    const count = Math.round(classes.reduce((sum, x) => sum + (Number.isFinite(Number(x)) && isClassOf(code, x) ? Number(x) : 0), 0) * 10) / 10;
    return { count, ok: limit === null || count <= limit };
  }
  return { count: 0, ok: true };
}

/**
 * Step 5 (docs/MULTI-SPORT.md §6): what an exercise can be « suited to ».
 * A sport with classes offers each class, plus « both » (every class); a
 * sport with points or eligibility only offers « both », since a drill is
 * not written for a number of points.
 */
export function exerciseSuitsOf(code: string | null | undefined): readonly string[] {
  const c = sportOf(code).classification;
  return c.family === "classes" ? [...c.values, "both"] : ["both"];
}
export function isExerciseSuitOf(code: string | null | undefined, value: unknown): value is string {
  return typeof value === "string" && exerciseSuitsOf(code).includes(value);
}
/** « PF1 et PF2 » for the « both » option of a sport with classes; null when the screen's own word (« tous ») fits. */
export function everyClassLabel(code: string | null | undefined, and: string): string | null {
  const c = sportOf(code).classification;
  if (c.family !== "classes" || c.values.length < 2) return null;
  return `${c.values.slice(0, -1).join(", ")} ${and} ${c.values[c.values.length - 1]}`;
}

/** Step 5: the speed limit of the sport's laws and whose laws they are, for the chair screens; limit null when the sport has none. */
export function matchSpeedOf(code: string | null | undefined): { limit: number | null; body: string } {
  const sp = sportOf(code);
  return { limit: sp.speedLimitKmh, body: sp.governingBody };
}

/** Step 6: the sports a new club or federation of this country may choose, in catalogue order. */
export function openSportsFor(country?: string | null): SportCode[] {
  return sportCodes.filter((code) => {
    const sp = sports[code];
    return sp.openForSignup && (!sp.countries || !country || sp.countries.includes(country));
  });
}
export function isOpenSport(value: unknown, country?: string | null): value is SportCode {
  return isSportCode(value) && openSportsFor(country).includes(value);
}
/** Live events kept only as an option of a sport that has no corner (doubt rule). */
const optionEvents: Readonly<Record<string, readonly string[]>> = { corners: ["corner", "corner_against"] };
/**
 * Step 8: the live events a club records: its sport's, plus those of the
 * options it switched on. Powerchair football has no option, so its list
 * stays the catalogue's.
 */
export function liveEventsOf(code: string | null | undefined, options: readonly string[] = []): readonly string[] {
  const extra = sportOptionsOf(code, options).flatMap((k) => optionEvents[k] ?? []);
  const own = sportOf(code).liveEvents;
  return extra.length ? [...own, ...extra.filter((k) => !own.includes(k))] : own;
}

/** Step 6: the options a club of the sport may switch on (the doubt rule); unknown keys are dropped. */
export function sportOptionsOf(code: string | null | undefined, chosen: readonly string[]): string[] {
  const allowed = sportOf(code).doubtOptions;
  return [...new Set(chosen)].filter((k) => allowed.includes(k));
}

/**
 * Step 8b: a class as people read it. Points take the language's decimal
 * comma (« 2,5 » in French and Dutch); a class keeps its name (« PF2 »).
 * The stored value never changes (« 2.5 »).
 */
export function classLabelOf(code: string | null | undefined, value: string, locale: Locale): string {
  if (sportOf(code).classification.family !== "points" || !isClassOf(code, value)) return value;
  return locale === "en" ? value : value.replace(".", ",");
}
/** Step 8d: a total of points (« 5,5 » in French and Dutch), which is no class, so classLabelOf keeps it as it is. */
export function pointsLabel(value: number, locale: Locale): string {
  const v = String(Math.round(value * 10) / 10);
  return locale === "en" ? v : v.replace(".", ",");
}
/** Step 8b: the range and cap of a points sport, for the texts that explain a class; null for the others. */
export function pointsRangeOf(code: string | null | undefined, locale: Locale): { min: string; max: string; cap: string } | null {
  const c = sportOf(code).classification;
  if (c.family !== "points") return null;
  const f = (n: number) => (locale === "en" ? String(n) : String(n).replace(".", ","));
  return { min: f(c.min), max: f(c.max), cap: f(c.capOnField) };
}

/** Step 8c: the kinds that score for us, as the player who scored is counted (a T-stick goal is one goal for the player). */
export function scoringKindsOf(code: string | null | undefined, side: "ours" | "theirs"): string[] {
  return Object.entries(sportOf(code).goalPoints)
    .filter(([, v]) => v.side === side)
    .map(([k]) => k);
}
/** Step 8c: the score of the live events of a match, as the sport counts it (cancelled events left out by the caller). Pure. */
export function scoreOf(code: string | null | undefined, events: readonly { kind: string }[]): { ours: number; theirs: number } {
  const points = sportOf(code).goalPoints;
  let ours = 0,
    theirs = 0;
  for (const e of events) {
    const v = points[e.kind];
    if (v?.side === "ours") ours += v.points;
    else if (v?.side === "theirs") theirs += v.points;
  }
  return { ours, theirs };
}

/** Step 8c bis: the formats of a sport, in catalogue order (the first is the default). */
export function formatsOf(code: string | null | undefined): readonly MatchFormat[] {
  return sportOf(code).formats;
}
export function isFormatOf(code: string | null | undefined, value: unknown): value is string {
  return typeof value === "string" && formatsOf(code).some((f) => f.code === value);
}
/** A team's format: the one it was entered in, or the sport's default (a team made before step 8c bis, or of another sport). */
export function formatOf(code: string | null | undefined, value: string | null | undefined): MatchFormat {
  const all = formatsOf(code);
  return all.find((f) => f.code === value) ?? all[0];
}

export type FieldProblem = "tooMany" | "classLimit" | "pointsOver" | "handSticks" | "unclassified";
/**
 * Step 8c bis: what the starters of a line-up add up to, and what breaks the
 * format's rules. Pure, a warning for the coach and never a refusal: the
 * referee decides, and a coach may start one short. An unclassified player
 * counts for nothing in the total but is named, since the competition
 * decides what he counts for (provisional class).
 */
export function fieldCheck(
  code: string | null | undefined,
  format: string | null | undefined,
  starters: readonly { classification: string | null | undefined; stick?: string | null }[],
): { format: string; starters: number; playersOnField: number; points: number | null; cap: number | null; handSticks: number | null; maxHandSticks: number | null; problems: FieldProblem[] } {
  const sp = sportOf(code),
    f = formatOf(code, format),
    c = sp.classification,
    problems: FieldProblem[] = [];
  if (starters.length > f.playersOnField) problems.push("tooMany");
  let points: number | null = null,
    cap: number | null = null;
  if (c.family === "classes") {
    for (const [klass, max] of Object.entries(c.maxOnField)) if (starters.filter((x) => x.classification === klass).length > max) problems.push("classLimit");
  } else if (c.family === "points") {
    points = lineupCheck(code, starters.map((x) => x.classification), null).count;
    cap = f.capOnField;
    if (cap !== null && points > cap) problems.push("pointsOver");
    if (starters.some((x) => !isClassOf(code, x.classification))) problems.push("unclassified");
  }
  const handSticks = sp.sticks ? starters.filter((x) => x.stick === "hand").length : null;
  if (handSticks !== null && f.maxHandSticks !== null && handSticks > f.maxHandSticks) problems.push("handSticks");
  return { format: f.code, starters: starters.length, playersOnField: f.playersOnField, points, cap, handSticks, maxHandSticks: sp.sticks ? f.maxHandSticks : null, problems };
}
