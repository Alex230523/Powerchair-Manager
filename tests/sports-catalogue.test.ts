import { describe, expect, it } from "vitest";
import { sportsCopy } from "../src/components/console/sports-copy";
import { classesOf, fieldCheck, formatOf, formatsOf, isFormatOf, scoreOf, scoringKindsOf, classLabelOf, pointsRangeOf, liveEventsOf, DEFAULT_SPORT, everyClassLabel, isOpenSport, openSportsFor, sportOptionsOf, exerciseSuitsOf, isExerciseSuitOf, matchSpeedOf, isClassOf, isSportCode, lineupCheck, profileClassificationsOf, shownClassOf, sportCodes, sportName, sportOf, sports } from "../src/domains/sports/catalogue";
import { proposedFor } from "../src/domains/guide/by-sport";
import { suitLabel } from "../src/components/exercises-copy";
import { pitch } from "../src/domains/exercises/drawing";
import { MAX_MATCH_SPEED_KMH, overMatchSpeed } from "../src/domains/equipment/schema";
import { speedState } from "../src/domains/equipment/workshop";
import { defaultRules, readRules, rulesFor } from "../src/domains/tournaments/schema";
import { liveKinds, tally } from "../src/domains/competitions/journey";

// Multi-sport, step 1: the catalogue only moves values the code already uses.
// If one of these fails, a powerchair constant changed without the catalogue.
describe("catalogue des sports", () => {
  const pf = sports.powerchair_football;

  it("reprend les valeurs du powerchair déjà dans le code", () => {
    expect(pf.speedLimitKmh).toBe(MAX_MATCH_SPEED_KMH);
    expect(pf.periods).toBe(defaultRules.halves);
    expect(pf.periodMinutes).toBe(defaultRules.halfMinutes);
    expect(pf.standings).toEqual({ win: defaultRules.win, draw: defaultRules.draw, loss: defaultRules.loss });
    expect(pf.classification).toMatchObject({ family: "classes", values: ["PF1", "PF2"] });
    // db/migrations/0115_corners_lineup_reveal.sql
    expect([...pf.liveEvents].sort()).toEqual(
      ["goal", "goal_against", "assist", "yellow", "red", "sub_in", "sub_out", "timeout", "corner", "corner_against"].sort(),
    );
  });

  it("a un nom dans les trois langues et un code conforme à la colonne", () => {
    for (const code of sportCodes) {
      const s = sports[code];
      expect(s.code).toBe(code);
      expect(code).toMatch(/^[a-z][a-z_]{1,39}$/);
      for (const l of ["fr", "nl", "en"] as const) expect(s.name[l].length).toBeGreaterThan(1);
    }
  });

  it("retombe sur le sport par défaut pour un code inconnu", () => {
    expect(DEFAULT_SPORT).toBe("powerchair_football");
    expect(isSportCode("powerchair_football")).toBe(true);
    expect(isSportCode("curling")).toBe(false);
    expect(sportOf("curling").code).toBe(DEFAULT_SPORT);
    expect(sportOf(null).code).toBe(DEFAULT_SPORT);
    expect(sportName("powerchair_football", "nl")).toBe("Powerchair football");
  });
});

// Step 2: the classification helpers give powerchair's answers unchanged,
// and work for the other two families the catalogue will hold.
describe("classification selon le sport", () => {
  it("garde PF1, PF2 et la limite de PF2 du powerchair", () => {
    expect(classesOf("powerchair_football")).toEqual(["PF1", "PF2"]);
    expect(profileClassificationsOf("powerchair_football")).toEqual(["PF1", "PF2", "pending", "not_classified"]);
    expect(isClassOf("powerchair_football", "PF2")).toBe(true);
    expect(isClassOf("powerchair_football", "pending")).toBe(false);
    expect(isClassOf("powerchair_football", "BC3")).toBe(false);
    expect(shownClassOf("powerchair_football", "pending")).toBe("pending");
    expect(shownClassOf("powerchair_football", "2.5")).toBe("not_classified");
    expect(shownClassOf("powerchair_football", null)).toBe("not_classified");
    // Same answers as the former pf2Allowed: no limit when the team sets none.
    expect(lineupCheck("powerchair_football", ["PF2", "PF1", "PF2"], 2)).toEqual({ count: 2, ok: true });
    expect(lineupCheck("powerchair_football", ["PF2", "PF2", "PF2"], 2)).toEqual({ count: 3, ok: false });
    expect(lineupCheck("powerchair_football", ["PF2", "PF2", "PF2"], null)).toEqual({ count: 3, ok: true });
  });
  it("sait compter des points et une éligibilité", () => {
    const points = { family: "points", min: 0.5, max: 4.5, step: 0.5, capOnField: 12 } as const;
    const original = sports.powerchair_football.classification;
    // A points sport, the shape the hockey (step 8) will use, tried on a copy of the entry.
    (sports.powerchair_football as { classification: unknown }).classification = points;
    try {
      expect(classesOf("powerchair_football")).toEqual(["0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4", "4.5"]);
      expect(lineupCheck("powerchair_football", ["4.5", "4", "3.5", "0.5"], 12)).toEqual({ count: 12.5, ok: false });
      expect(lineupCheck("powerchair_football", ["4.5", "4", "3"], 12)).toEqual({ count: 11.5, ok: true });
      (sports.powerchair_football as { classification: unknown }).classification = { family: "eligibility" };
      expect(classesOf("powerchair_football")).toEqual(["eligible"]);
      expect(lineupCheck("powerchair_football", ["eligible"], 1).ok).toBe(true);
    } finally {
      (sports.powerchair_football as { classification: unknown }).classification = original;
    }
  });
});

// Step 3: tournaments and the live sideline start from the sport.
describe("matchs et tournois selon le sport", () => {
  it("donne au powerchair les mêmes règles de tournoi et événements qu'avant", () => {
    expect(rulesFor("powerchair_football")).toEqual(defaultRules);
    expect(readRules({})).toEqual(defaultRules);
    expect(readRules({ halfMinutes: 25 }, "powerchair_football").halfMinutes).toBe(25);
    expect([...liveKinds]).toEqual([...sports.powerchair_football.liveEvents]);
  });
});

// Step 4: speed checks only where the sport has a speed limit.
describe("matériel selon le sport", () => {
  it("garde la vitesse du powerchair et n'en impose aucune à un sport sans limite", () => {
    expect(overMatchSpeed(10.4)).toBe(true);
    expect(overMatchSpeed(9.5)).toBe(false);
    expect(overMatchSpeed(10.4, sports.powerchair_football.speedLimitKmh)).toBe(true);
    expect(overMatchSpeed(30, null)).toBe(false);
    expect(speedState(null, { limit: 10, days: 180 }, "2026-12-07")).toBe("missing");
    expect(speedState(null, { limit: null, days: 180 }, "2026-12-07")).toBe("ok");
    expect(speedState({ speed: 25, on: "2020-01-01" }, { limit: null, days: 180 }, "2026-12-07")).toBe("ok");
  });
});

describe("mots selon le sport", () => {
  it("garde « PF1, PF2, PF1 et PF2 » pour les exercices du powerchair", () => {
    expect(exerciseSuitsOf("powerchair_football")).toEqual(["PF1", "PF2", "both"]);
    expect(isExerciseSuitOf("powerchair_football", "PF3")).toBe(false);
    expect(everyClassLabel("powerchair_football", "et")).toBe("PF1 et PF2");
    expect(suitLabel("fr", "both", "powerchair_football")).toBe("PF1 et PF2");
    expect(suitLabel("nl", "both", "powerchair_football")).toBe("PF1 en PF2");
    expect(suitLabel("en", "PF2", "powerchair_football")).toBe("PF2");
  });
  it("dessine le terrain du powerchair et lit la vitesse de ses règles", () => {
    expect(pitch).toEqual({ length: 28, width: 15, goalWidth: 6, goalAreaDepth: 5, goalAreaWidth: 8, centreRadius: 1.8 });
    expect(matchSpeedOf("powerchair_football")).toEqual({ limit: MAX_MATCH_SPEED_KMH, body: "FIPFA" });
  });
});

describe("parcours selon le sport", () => {
  it("ouvre le powerchair partout, sans option du doute", () => {
    expect(openSportsFor()).toEqual(["powerchair_football", "powerchair_hockey"]);
    expect(openSportsFor("BE")).toEqual(["powerchair_football", "powerchair_hockey"]);
    expect(isOpenSport("powerchair_football", "US")).toBe(true);
    expect(isOpenSport("wheelchair_basketball", "BE")).toBe(false);
    expect(sportOf("powerchair_football").doubtOptions).toEqual([]);
    expect(sportOptionsOf("powerchair_football", ["speed_check"])).toEqual([]);
  });
});

describe("sports dans le hub", () => {
  it("a tous ses textes en trois langues, sans tiret", () => {
    const keys = (o: object): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k])).sort();
    expect(keys(sportsCopy.nl)).toEqual(keys(sportsCopy.fr));
    expect(keys(sportsCopy.en)).toEqual(keys(sportsCopy.fr));
    expect(JSON.stringify(sportsCopy)).not.toMatch(/[—–]/);
  });
});

describe("hockey en fauteuil électrique (étape 8)", () => {
  it("suit l'audit refait le 09/12/2026, ouvert à l'inscription le 09/12/2026", () => {
    const h = sportOf("powerchair_hockey");
    expect(h.code).toBe("powerchair_hockey");
    expect(h.governingBody).toBe("IWAS");
    expect(h.playersOnField).toBe(5);
    expect(h.classification).toEqual({ family: "points", min: 0.5, max: 4.5, step: 0.5, capOnField: 12 });
    expect([h.periods, h.periodMinutes]).toEqual([2, 20]);
    expect(h.speedLimitKmh).toBe(15);
    expect(h.court.length).toBe(26);
    expect(h.liveEvents).not.toContain("corner");
    expect(h.openForSignup).toBe(true);
    expect(openSportsFor("BE")).toEqual(["powerchair_football", "powerchair_hockey"]);
    expect(isOpenSport("powerchair_hockey", "BE")).toBe(true);
    expect(sportName("powerchair_hockey", "fr")).toBe("Hockey en fauteuil électrique");
  });
  it("compte des points avec un plafond de 12", () => {
    expect(classesOf("powerchair_hockey")).toEqual(["0.5", "1", "1.5", "2", "2.5", "3", "3.5", "4", "4.5"]);
    expect(isClassOf("powerchair_hockey", "PF2")).toBe(false);
    expect(lineupCheck("powerchair_hockey", ["4.5", "4", "3", "0.5"], sportOf("powerchair_hockey").classification.family === "points" ? 12 : null)).toEqual({ count: 12, ok: true });
    expect(exerciseSuitsOf("powerchair_hockey")).toEqual(["both"]);
    expect(everyClassLabel("powerchair_hockey", "et")).toBeNull();
    expect(matchSpeedOf("powerchair_hockey")).toEqual({ limit: 15, body: "IWAS" });
  });
  it("garde les corners en option seulement", () => {
    expect(liveEventsOf("powerchair_hockey")).not.toContain("corner");
    expect(liveEventsOf("powerchair_hockey", ["corners"])).toEqual(expect.arrayContaining(["corner", "corner_against", "goal"]));
    expect(sportOptionsOf("powerchair_hockey", ["corners", "speed_check"])).toEqual(["corners"]);
    // Powerchair football: its own list, options ignored.
    expect(liveEventsOf("powerchair_football", ["corners"])).toEqual(sports.powerchair_football.liveEvents);
  });
});

describe("textes selon le sport (étape 8b)", () => {
  it("écrit les points avec la virgule de la langue, et laisse les classes telles quelles", () => {
    expect(classLabelOf("powerchair_hockey", "2.5", "fr")).toBe("2,5");
    expect(classLabelOf("powerchair_hockey", "2.5", "nl")).toBe("2,5");
    expect(classLabelOf("powerchair_hockey", "2.5", "en")).toBe("2.5");
    expect(classLabelOf("powerchair_football", "PF2", "fr")).toBe("PF2");
    expect(classLabelOf("powerchair_hockey", "pending", "fr")).toBe("pending");
    expect(pointsRangeOf("powerchair_hockey", "fr")).toEqual({ min: "0,5", max: "4,5", cap: "12" });
    expect(pointsRangeOf("powerchair_football", "fr")).toBeNull();
  });
  it("ne propose le Guide du powerchair qu'au powerchair", () => {
    expect(proposedFor("powerchair_football").chapters.length).toBe(7);
    expect(proposedFor("powerchair_hockey")).toEqual({ chapters: [], terms: [] });
  });
});

describe("règles de match du hockey (étape 8c)", () => {
  it("compte un but en T pour deux points, et un but pour un joueur", () => {
    const events = [{ kind: "goal" }, { kind: "goal_t_stick" }, { kind: "goal_against_t_stick" }, { kind: "assist" }, { kind: "green" }];
    expect(scoreOf("powerchair_hockey", events)).toEqual({ ours: 3, theirs: 2 });
    // Powerchair football ignores kinds it does not have.
    expect(scoreOf("powerchair_football", events)).toEqual({ ours: 1, theirs: 0 });
    expect(scoringKindsOf("powerchair_hockey", "ours")).toEqual(["goal", "goal_t_stick"]);
    const t = tally(
      [
        { kind: "goal_t_stick", profile_id: "a", cancelled_at: null },
        { kind: "goal", profile_id: "a", cancelled_at: null },
        { kind: "green", profile_id: "b", cancelled_at: null },
        { kind: "goal_t_stick", profile_id: "a", cancelled_at: "2026-12-09" },
      ],
      "powerchair_hockey",
    );
    expect([t.ours, t.theirs, t.per.get("a")?.goals, t.per.get("b")?.green]).toEqual([3, 0, 2, 1]);
  });
  it("donne au hockey le carton vert et la crosse", () => {
    expect(sportOf("powerchair_hockey").cards).toEqual(["green", "yellow", "red"]);
    expect(sportOf("powerchair_hockey").sticks).toBe(true);
    expect(sportOf("powerchair_football").sticks).toBe(false);
    expect(sportOf("powerchair_football").cards).toEqual(["yellow", "red"]);
  });
});

describe("formats de compétition et composition (étape 8c bis)", () => {
  it("donne au hockey la Super League et les divisions, au powerchair un seul format", () => {
    expect(formatsOf("powerchair_hockey").map((f) => f.code)).toEqual(["super_league", "division"]);
    expect(formatsOf("powerchair_football").map((f) => f.code)).toEqual(["standard"]);
    expect(isFormatOf("powerchair_hockey", "division")).toBe(true);
    expect(isFormatOf("powerchair_football", "division")).toBe(false);
    // An unknown or empty format falls back to the sport's default.
    expect(formatOf("powerchair_hockey", null).code).toBe("super_league");
    expect(formatOf("powerchair_hockey", "nope").code).toBe("super_league");
    // The sport's own values stay those of its default format (tournaments read them).
    for (const code of sportCodes) {
      const [first] = formatsOf(code);
      expect([first.playersOnField, first.periods, first.periodMinutes]).toEqual([sportOf(code).playersOnField, sportOf(code).periods, sportOf(code).periodMinutes]);
    }
    expect(formatOf("powerchair_hockey", "division")).toMatchObject({ playersOnField: 4, capOnField: null, maxHandSticks: 2, periodMinutes: 10, sheetMax: 8 });
  });
  it("compte les points et les crosses à main des titulaires au hockey", () => {
    const five = [
      { classification: "4.5", stick: "hand" },
      { classification: "3", stick: "hand" },
      { classification: "2", stick: "hand" },
      { classification: "1.5", stick: "t_stick" },
      { classification: "1", stick: "t_stick" },
    ];
    expect(fieldCheck("powerchair_hockey", "super_league", five)).toMatchObject({ starters: 5, points: 12, cap: 12, handSticks: 3, maxHandSticks: 3, problems: [] });
    const over = [...five.slice(0, 4), { classification: "2", stick: "hand" }];
    expect(fieldCheck("powerchair_hockey", "super_league", over).problems).toEqual(["pointsOver", "handSticks"]);
    // Division: four on the field, no points cap, two hand sticks.
    expect(fieldCheck("powerchair_hockey", "division", five).problems).toEqual(["tooMany", "handSticks"]);
    expect(fieldCheck("powerchair_hockey", "division", five.slice(2)).problems).toEqual([]);
    expect(fieldCheck("powerchair_hockey", null, [{ classification: "not_classified", stick: null }]).problems).toEqual(["unclassified"]);
  });
  it("garde au powerchair la limite de deux PF2, sans points ni crosses", () => {
    const three = [{ classification: "PF2" }, { classification: "PF2" }, { classification: "PF2" }];
    expect(fieldCheck("powerchair_football", null, three)).toMatchObject({ points: null, handSticks: null, problems: ["classLimit"] });
    expect(fieldCheck("powerchair_football", "standard", three.slice(1)).problems).toEqual([]);
    expect(fieldCheck("powerchair_football", null, [...three, { classification: "PF1" }, { classification: "PF1" }]).problems).toEqual(["tooMany", "classLimit"]);
  });
});

describe("discipline et transferts du hockey (étape 8c ter)", () => {
  it("donne au hockey ses points de pénalité, ses minutes de pénalité et un club par saison", () => {
    expect(sportOf("powerchair_hockey")).toMatchObject({ penaltyPoints: { yellow: 1, red: 2, from: 3 }, penaltyMinutes: { yellow: 2, red: 5 }, oneClubPerSeason: true });
    // Powerchair football keeps the federation's yellow threshold and nothing else.
    expect(sportOf("powerchair_football")).toMatchObject({ penaltyPoints: null, penaltyMinutes: {}, oneClubPerSeason: false });
  });
});

describe("total de points affiché (étape 8d)", () => {
  it("écrit un total avec la virgule de la langue, même au-delà d'une classe", async () => {
    const { pointsLabel } = await import("../src/domains/sports/catalogue");
    expect([pointsLabel(5.5, "fr"), pointsLabel(5.5, "nl"), pointsLabel(5.5, "en"), pointsLabel(12, "fr")]).toEqual(["5,5", "5,5", "5.5", "12"]);
  });
});
