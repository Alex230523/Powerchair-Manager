import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { pageTourFor, pageTours } from "../src/components/page-tours";
import { tutorialCopy } from "../src/components/tutorial-copy";
import { helpTips, roleTip } from "../src/components/help-tips-copy";
import {
  pageTourId,
  tutorialAudiences,
  tutorialCommand,
} from "../src/domains/tutorial/schema";
import { roles } from "../src/domains/access/policy";

const locales = ["fr", "nl", "en"] as const;

describe("05/12/2026: guided tours for every role, page by page", () => {
  it("has a welcome tour for every audience, the same steps in the three languages", () => {
    for (const a of tutorialAudiences) {
      const fr = tutorialCopy.fr.steps[a];
      expect(fr, a).toBeDefined();
      for (const l of locales)
        expect(tutorialCopy[l].steps[a]!.map((s) => s.target)).toEqual(
          fr!.map((s) => s.target),
        );
    }
  });
  it("points at marked elements, never at the place of an entry in the menu", () => {
    const targets = [
      ...Object.values(tutorialCopy.fr.steps).flatMap((s) =>
        s!.map((x) => x.target),
      ),
      ...pageTours.flatMap((t) => t.steps.map((s) => s.target)),
    ];
    for (const t of targets) expect(t).not.toMatch(/^nav a/);
    for (const t of pageTours.flatMap((x) => x.steps.map((s) => s.target)))
      expect(t).toMatch(/^\[data-tour="[a-z0-9-]+"\]$/);
  });
  it("keeps each page tour short, written in the three languages, with a valid id", () => {
    expect(new Set(pageTours.map((t) => t.id)).size).toBe(pageTours.length);
    for (const t of pageTours) {
      expect(pageTourId.safeParse(t.id).success).toBe(true);
      expect(t.steps.length).toBeGreaterThanOrEqual(2);
      expect(t.steps.length).toBeLessThanOrEqual(5);
      for (const s of t.steps)
        for (const l of locales) {
          expect(s.title[l].trim(), `${t.id} ${l}`).not.toBe("");
          // Short sentences for people who are not at ease with screens.
          expect(s.text[l].length, `${t.id} ${l}`).toBeLessThanOrEqual(160);
          expect(s.text[l]).not.toMatch(/[–—]/);
        }
    }
  });
  it("finds the tour of a page by its address, in any language, for its audiences only", () => {
    expect(pageTourFor("/fr/documents", "parent")?.id).toBe("documents");
    expect(pageTourFor("/nl/documents", "coach")?.id).toBe("documents");
    expect(pageTourFor("/fr/documents/abc", "coach")).toBeNull();
    expect(pageTourFor("/fr/documents", null)).toBeNull();
  });
  it("accepts only the known commands", () => {
    expect(
      tutorialCommand.safeParse({ action: "pageSeen", tour: "documents" })
        .success,
    ).toBe(true);
    expect(
      tutorialCommand.safeParse({ action: "pageSeen", tour: "../x" }).success,
    ).toBe(false);
    expect(
      tutorialCommand.safeParse({ action: "toursOff", off: true }).success,
    ).toBe(true);
    expect(tutorialCommand.safeParse({ action: "toursOff" }).success).toBe(
      false,
    );
  });
});

describe("05/12/2026: « (i) », one catalogue of explanations", () => {
  it("has every explanation in the three languages, short, with a spoken label", () => {
    const ids = Object.keys(helpTips.fr).sort();
    for (const l of locales) {
      expect(Object.keys(helpTips[l]).sort()).toEqual(ids);
      for (const tip of Object.values(helpTips[l])) {
        expect(tip.label).toMatch(/\?$/);
        expect(tip.text.length).toBeLessThanOrEqual(200);
        expect(tip.text).not.toMatch(/[–—]/);
      }
    }
  });
  it("explains every role an invitation can give", () => {
    for (const r of roles) expect(roleTip[r], r).toBeDefined();
  });
  it("places every explanation somewhere (aide intégrée, étape 2)", () => {
    const code = readdirSync("src/components")
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => readFileSync(`src/components/${f}`, "utf8"))
      .join("\n");
    const unused = Object.keys(helpTips.fr).filter(
      (id) => !code.includes(`"${id}"`) && !Object.values(roleTip).includes(id as never),
    );
    expect(unused).toEqual([]);
  });
});
