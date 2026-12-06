import { describe, it, expect } from "vitest";
import {
  defaultDropoutRules,
  dropoutOf,
  dropoutRules,
} from "../src/domains/attendance/dropout";
import { sourceKinds } from "../src/domains/tasks/sources";
import { todoCopy, fill } from "../src/components/todo-copy";

const m = (actual: string, i: number) => ({
  day: `2026-10-${String(i + 1).padStart(2, "0")}`,
  actual,
});
const marks = (...a: string[]) => a.map(m);

/** 06/12/2026: a player who drifts away becomes a task for the coaches. */
describe("player drop-off", () => {
  it("sees a streak of absences, from its first one", () => {
    expect(
      dropoutOf(
        marks("present", "absent", "absent", "absent"),
        defaultDropoutRules,
      ),
    ).toEqual({ reason: "streak", n: 3, since: "2026-10-02" });
    expect(
      dropoutOf(marks("absent", "absent", "present"), defaultDropoutRules),
    ).toBeNull();
  });
  it("does not count an excused absence, and counts late or early as present", () => {
    expect(
      dropoutOf(marks("absent", "excused", "absent"), defaultDropoutRules),
    ).toBeNull();
    expect(
      dropoutOf(
        marks("absent", "absent", "excused", "absent"),
        defaultDropoutRules,
      )?.reason,
    ).toBe("streak");
    expect(
      dropoutOf(
        marks("late", "early", "absent", "absent", "present", "late"),
        defaultDropoutRules,
      ),
    ).toBeNull();
  });
  it("reads the rate only after enough sessions", () => {
    expect(
      dropoutOf(
        marks("absent", "present", "absent", "present", "absent"),
        defaultDropoutRules,
      ),
    ).toBeNull();
    expect(
      dropoutOf(
        marks(
          "absent",
          "present",
          "absent",
          "absent",
          "present",
          "absent",
          "present",
        ),
        defaultDropoutRules,
      ),
    ).toEqual({ reason: "rate", rate: 43, n: 7 });
  });
  it("is silent when the club turned it off, and fills missing settings with the defaults", () => {
    expect(
      dropoutOf(marks("absent", "absent", "absent"), {
        ...defaultDropoutRules,
        on: false,
      }),
    ).toBeNull();
    expect(dropoutRules({})).toEqual(defaultDropoutRules);
    expect(dropoutRules({ streak: 4 })).toEqual({
      ...defaultDropoutRules,
      streak: 4,
    });
    expect(dropoutRules({ streak: 99 })).toEqual(defaultDropoutRules);
  });
  it("has a title in every language for each new automatic task", () => {
    const added = [
      "registrationsReview",
      "documentsReview",
      "registerClose",
      "minorsGuardian",
      "equipmentWish",
      "playerDropoutStreak",
      "playerDropoutRate",
    ];
    for (const k of added) {
      expect(sourceKinds).toContain(k);
      for (const l of ["fr", "nl", "en"] as const)
        expect(todoCopy[l].sources[k], `${l} ${k}`).toBeTruthy();
    }
    expect(
      fill(todoCopy.fr.sources.playerDropoutStreak, {
        about: "Lou · U15",
        n: 3,
      }),
    ).toBe("Prendre des nouvelles de Lou · U15 : 3 absences d'affilée");
  });
});
