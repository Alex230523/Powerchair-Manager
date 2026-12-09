import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { addDays, alertOn, defaultThresholds, isSnoozed, nextMonday, snoozeAllowed, thresholdKeys, todoRuleKeys } from "../src/domains/console/home-rules";
import { homeCopy } from "../src/components/console/home-copy";
import { consoleCopy } from "../src/components/console-copy";

/** Hub, step 6 (09/12/2026): the rules of the home page. */
describe("hub home", () => {
  it("puts a line off to the next Monday, never today", () => {
    expect(nextMonday("2026-12-09")).toBe("2026-12-14"); // a Wednesday
    expect(nextMonday("2026-12-14")).toBe("2026-12-21"); // a Monday gives the one after
    expect(nextMonday("2026-12-13")).toBe("2026-12-14"); // a Sunday
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("puts off between tomorrow and 90 days, and brings the line back on its day", () => {
    expect(snoozeAllowed("2026-12-09", "2026-12-09")).toBe(false);
    expect(snoozeAllowed("2026-12-09", "2026-12-10")).toBe(true);
    expect(snoozeAllowed("2026-12-09", addDays("2026-12-09", 90))).toBe(true);
    expect(snoozeAllowed("2026-12-09", addDays("2026-12-09", 91))).toBe(false);
    expect(isSnoozed("2026-12-09", "2026-12-10")).toBe(true);
    expect(isSnoozed("2026-12-10", "2026-12-10")).toBe(false);
    expect(isSnoozed("2026-12-10", null)).toBe(false);
  });
  it("raises an alert from the threshold, never at zero", () => {
    expect(alertOn(1, 1)).toBe(true);
    expect(alertOn(0, 1)).toBe(false);
    expect(alertOn(99, 0)).toBe(false);
    expect(Object.keys(defaultThresholds).sort()).toEqual([...thresholdKeys].sort());
    // The database refuses any other key: the migration and the code say the same list.
    const sql = readFileSync("db/migrations/0164_hub_home.sql", "utf8");
    for (const k of thresholdKeys) expect(sql).toContain(`'${k}'`);
  });
  it("knows every line of « À faire » and names everything in three languages", () => {
    for (const l of ["fr", "nl", "en"] as const) {
      expect(Object.keys(consoleCopy[l].todoKeys).sort()).toEqual([...todoRuleKeys].sort());
      for (const k of thresholdKeys) expect(homeCopy[l].thresholds.keys[k].length).toBeGreaterThan(3);
      expect(consoleCopy[l].actionKinds["home.thresholds"]).toBeTruthy();
    }
  });
  it("never shows a ticket's subject nor a family's amount on the home", () => {
    const src = readFileSync("src/domains/console/home.ts", "utf8");
    expect(src).not.toMatch(/t\.subject/);
    expect(src).not.toMatch(/sum\(d\.net_cents|net_cents\)/);
  });
});
