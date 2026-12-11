import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ageBucket,
  billingCommand,
  daysLate,
  nextReminderOn,
  solidarityOf,
} from "../src/domains/billing/schema";
import { moneyCopy } from "../src/components/console/money-copy";
import { hubGroups, hubEntryOf } from "../src/components/console/hub-nav";

/** Hub, step 8 (09/12/2026, docs/HUB-PLATEFORME.md §3): « Argent ». */
describe("the hub's money pages", () => {
  it("takes the solidarity rate off what is left, never more", () => {
    expect(solidarityOf(9900, 50)).toBe(4950);
    expect(solidarityOf(9900, 100)).toBe(9900);
    expect(solidarityOf(0, 100)).toBe(0);
  });
  it("counts the days late and sorts them in three columns", () => {
    expect(daysLate("2026-12-01", "2026-12-09")).toBe(8);
    expect(daysLate("2026-12-10", "2026-12-09")).toBe(0);
    expect(ageBucket(30)).toBe("d30");
    expect(ageBucket(31)).toBe("d60");
    expect(ageBucket(61)).toBe("older");
  });
  it("gives the day of the next reminder step, none after the third", () => {
    expect(nextReminderOn("2026-12-01", 0)).toBe("2026-12-04");
    expect(nextReminderOn("2026-12-01", 2)).toBe("2026-12-21");
    expect(nextReminderOn("2026-12-01", 3)).toBeNull();
  });
  it("asks a reason and a rate from 10 to 100 %", () => {
    const base = {
      action: "solidarity",
      organizationId: "0b6f1c3e-1111-4c3e-9c3e-0b6f1c3e1111",
      startsOn: "2026-12-09",
      endsOn: "2027-06-30",
      reason: "Club en reconstruction",
    };
    expect(billingCommand.safeParse({ ...base, percent: 50 }).success).toBe(
      true,
    );
    expect(billingCommand.safeParse({ ...base, percent: 5 }).success).toBe(
      false,
    );
    expect(
      billingCommand.safeParse({ ...base, percent: 50, reason: "ok" }).success,
    ).toBe(false);
    expect(
      billingCommand.safeParse({
        action: "trial",
        subscriptionId: base.organizationId,
        endsOn: "2027-01-31",
        reason: "",
      }).success,
    ).toBe(false);
  });
  it("puts « Impayés » and « Remises et essais » under « Argent », each with its address and words", () => {
    const money = hubGroups.find((g) => g.id === "money")!;
    expect(money.items.map((i) => i.id)).toEqual([
      "billing",
      "unpaid",
      "discounts",
    ]);
    for (const i of money.items)
      expect(() =>
        readFileSync(`src/app/[locale]${i.href}/page.tsx`, "utf8"),
      ).not.toThrow();
    expect(hubEntryOf("/fr/console/unpaid")).toBe("unpaid");
    for (const l of ["fr", "nl", "en"] as const) {
      expect(Object.keys(moneyCopy[l]).sort()).toEqual(
        Object.keys(moneyCopy.fr).sort(),
      );
      expect(JSON.stringify(moneyCopy[l])).not.toMatch(/[—–]/);
    }
  });
  it("never shows the solidarity's reason to the club", () => {
    const src = readFileSync("src/domains/billing/service.ts", "utf8");
    expect(src).toContain(
      "SELECT percent,ends_on::text AS ends_on FROM billing_solidarity",
    );
  });
});
