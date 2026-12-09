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

export const sportCodes = ["powerchair_football"] as const;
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
  /** Speed a chair must not exceed in play; null when the sport has none. */
  speedLimitKmh: number | null;
  /** Offered when a club or federation is created (step 6 onwards). */
  openForSignup: boolean;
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
    speedLimitKmh: 10,
    openForSignup: true,
    audit: "docs/MULTI-SPORT.md",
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
