import { describe, expect, it } from "vitest";
import { classesOf, DEFAULT_SPORT, isClassOf, isSportCode, lineupCheck, profileClassificationsOf, shownClassOf, sportCodes, sportName, sportOf, sports } from "../src/domains/sports/catalogue";
import { MAX_MATCH_SPEED_KMH, overMatchSpeed } from "../src/domains/equipment/schema";
import { speedState } from "../src/domains/equipment/workshop";
import { defaultRules, readRules, rulesFor } from "../src/domains/tournaments/schema";
import { liveKinds } from "../src/domains/competitions/journey";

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
