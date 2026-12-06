import { describe, expect, it } from "vitest";
import { DEFAULT_SPORT, isSportCode, sportCodes, sportName, sportOf, sports } from "../src/domains/sports/catalogue";
import { MAX_MATCH_SPEED_KMH } from "../src/domains/equipment/schema";
import { defaultRules } from "../src/domains/tournaments/schema";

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
