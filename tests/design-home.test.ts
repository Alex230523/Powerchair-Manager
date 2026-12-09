import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { matchCopy } from "../src/components/home-match-copy";

/** Refonte du design, étape 4 : le prochain match et la forme, en trois langues. */
describe("home: next match and form", () => {
  it("has the same texts in the three languages", () => {
    const keys = (o: object): string[] =>
      Object.entries(o)
        .flatMap(([k, v]) =>
          v && typeof v === "object" ? keys(v).map((x) => `${k}.${x}`) : [k],
        )
        .sort();
    expect(keys(matchCopy.nl)).toEqual(keys(matchCopy.fr));
    expect(keys(matchCopy.en)).toEqual(keys(matchCopy.fr));
    for (const l of ["fr", "nl", "en"] as const)
      expect(new Set(Object.values(matchCopy[l].letters)).size).toBe(3);
  });
  it("puts the match in the club's colour, its text in the ink computed for it", () => {
    const css = readFileSync("src/app/design-home.css", "utf8");
    const hero = css.slice(
      css.indexOf(".match-hero {"),
      css.indexOf("}", css.indexOf(".match-hero {")),
    );
    expect(hero).toContain(
      "linear-gradient(135deg, var(--club), var(--club-deep))",
    );
    expect(hero).toContain("color: var(--on-club)");
    const home = readFileSync("src/components/home.tsx", "utf8");
    expect(home).toContain("<NextMatchCard");
    expect(home).toContain("<FormCard");
  });
});
