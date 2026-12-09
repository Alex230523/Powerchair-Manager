import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { applicationStep } from "../src/components/application-steps";
import { applicationStepsCopy } from "../src/components/application-steps-copy";
import { daysBetween, runningTrial } from "../src/components/trial-card";
import { trialCardCopy } from "../src/components/trial-card-copy";
import { joinCopy } from "../src/components/join-copy";
import { helpFor, helpSheets } from "../src/domains/guide/help";

/** Aide intégrée, étape 4 (09/12/2026): the journeys from A to Z. */
describe("journeys from A to Z", () => {
  it("places every status of an application on its step", () => {
    expect(applicationStep("draft")).toBe(0);
    expect(applicationStep("incomplete")).toBe(0);
    expect(applicationStep("submitted")).toBe(1);
    expect(applicationStep("review")).toBe(2);
    for (const s of ["accepted", "waiting", "refused"])
      expect(applicationStep(s)).toBe(3);
    expect(applicationStep("withdrawn")).toBe(-1);
    expect(applicationStep("unknown")).toBe(-1);
  });

  it("says what comes next for every status, in three languages, short and without a long dash", () => {
    for (const l of ["fr", "nl", "en"] as const) {
      const t = applicationStepsCopy[l];
      expect(Object.keys(t.next).sort()).toEqual(
        Object.keys(applicationStepsCopy.fr.next).sort(),
      );
      for (const text of [...Object.values(t.next), ...t.steps, t.title]) {
        expect(text.length).toBeLessThanOrEqual(200);
        expect(text).not.toMatch(/[–—]/);
      }
    }
  });

  it("shows the trial only while it runs", () => {
    const sub = (trial: string | null, ended: string | null = null) =>
      ({
        subscription: {
          trial_ends_on: trial,
          ended_on: ended,
          amount_cents: 9900,
          period: "year",
        },
      }) as never;
    expect(daysBetween("2026-12-09", "2027-01-08")).toBe(30);
    expect(runningTrial(sub("2027-01-08"), "2026-12-09")).toMatchObject({
      days: 30,
      amount: 9900,
      period: "year",
    });
    expect(runningTrial(sub("2026-12-09"), "2026-12-09")?.days).toBe(0);
    expect(runningTrial(sub("2026-12-08"), "2026-12-09")).toBeNull();
    expect(
      runningTrial(sub("2027-01-08", "2026-12-20"), "2026-12-09"),
    ).toBeNull();
    expect(runningTrial(sub(null), "2026-12-09")).toBeNull();
    expect(runningTrial(null, "2026-12-09")).toBeNull();
    for (const l of ["nl", "en"] as const)
      expect(Object.keys(trialCardCopy[l])).toEqual(
        Object.keys(trialCardCopy.fr),
      );
  });

  it("numbers each way in, in three languages", () => {
    for (const l of ["fr", "nl", "en"] as const)
      for (const k of [
        "playerSteps",
        "presidentSteps",
        "independentSteps",
        "federationSteps",
        "invitedSteps",
      ] as const) {
        expect(joinCopy[l][k].length).toBe(joinCopy.fr[k].length);
        for (const s of joinCopy[l][k])
          expect(s.length).toBeLessThanOrEqual(160);
      }
  });

  it("gives the new journeys their how-to sheet", () => {
    expect(helpFor("/fr/registrations/mine", "player")?.id).toBe(
      "follow-application",
    );
    // « Ma famille » keeps « Répondre à une invitation » behind « Aide »; the new sheet is in the index.
    expect(helpSheets.find((s) => s.id === "several-children")?.route).toBe("/family");
    expect(helpFor("/en/referee", "referee")?.id).toBe("decline-assignment");
    expect(helpFor("/fr/players", "president")?.id).toBe("invite-member");
    expect(helpFor("/fr/join/club", "president")?.id).toBe("open-club");
  });

  it("keeps the journeys written for the team", () => {
    expect(existsSync("docs/PARCOURS.md")).toBe(true);
    const doc = readFileSync("docs/PARCOURS.md", "utf8");
    for (const f of [
      "src/components/application-steps.tsx",
      "src/components/trial-card.tsx",
      "src/components/join-copy.ts",
      "src/domains/guide/help.ts",
    ]) {
      expect(doc).toContain(f);
      expect(existsSync(f)).toBe(true);
    }
  });
});
