import { describe, expect, it } from "vitest";
import { capLevel, kmAmountCents, legalSignals, legalValueAt, legalValueKeys, legalValues, volunteerLimits } from "../src/domains/legal-values/values";
import { claimInput, regimeBlocker, volunteerClaim, type YearUsage } from "../src/domains/expenses/schema";
import { statementLines } from "../src/domains/expenses/statement";
import { pdfDocument } from "../src/lib/pdf";
import { errors } from "../src/components/access-copy";

/** Finances aux normes ASBL, étape 3 : valeurs légales datées et défraiement des volontaires. */
describe("legal values", () => {
  it("never overlap for one key, and each has a source and a known key", () => {
    for (const key of legalValueKeys) {
      const rows = legalValues.filter((v) => v.key === key).sort((a, b) => a.from.localeCompare(b.from));
      expect(rows.length, key).toBeGreaterThan(0);
      for (let i = 1; i < rows.length; i++) expect(rows[i - 1].to !== null && rows[i - 1].to! < rows[i].from, `${key} ${rows[i].from}`).toBe(true);
    }
    for (const v of legalValues) {
      expect(legalValueKeys).toContain(v.key);
      expect(v.source).toMatch(/^https:\/\//);
      expect(v.to === null || v.from <= v.to).toBe(true);
    }
  });

  it("gives the value in force on a day, and nothing for a day it does not cover", () => {
    expect(legalValueAt("carKmRate", "2026-03-31")?.value).toBe(4326);
    expect(legalValueAt("carKmRate", "2026-04-01")).toMatchObject({ value: 4327, confirmed: false });
    expect(legalValueAt("carKmRate", "2026-12-31")?.value).toBe(4452);
    expect(legalValueAt("carKmRate", "2025-12-31")).toBeNull();
    expect(legalValueAt("volunteerYearCents", "2027-01-01")).toBeNull();
    expect(legalValueAt("nanoReceiptsCents", "2030-06-30")?.value).toBe(39_100_000);
    expect(volunteerLimits(2026)).toMatchObject({ daily: { value: 4402 }, year: { value: 176083 }, sport: { value: 323391 }, carKm: { value: 2000 } });
    expect(volunteerLimits(2025).daily).toBeNull();
  });

  it("rounds a trip to the cent", () => {
    expect(kmAmountCents(100, 4326)).toBe(4326);
    expect(kmAmountCents(1, 4326)).toBe(43);
    expect(kmAmountCents(3, 3700)).toBe(111);
  });

  it("measures a cap: 80 % warns, 100 % is reached, unknown without a value", () => {
    expect(capLevel(0, 100)).toBe("ok");
    expect(capLevel(80, 100)).toBe("near");
    expect(capLevel(100, 100)).toBe("reached");
    expect(capLevel(10, null)).toBe("unknown");
  });

  it("flags the simplified accounting threshold and sponsorship under VAT", () => {
    expect(legalSignals({ receiptsCents: 1_000_000, sponsorCents: 0, day: "2026-12-31" })).toMatchObject({ size: { level: "ok" }, vat: { level: "none" } });
    expect(legalSignals({ receiptsCents: 32_000_000, sponsorCents: 300_000, day: "2026-12-31" })).toMatchObject({ size: { level: "near" }, vat: { level: "ok" } });
    expect(legalSignals({ receiptsCents: 40_000_000, sponsorCents: 2_600_000, day: "2026-12-31" })).toMatchObject({ size: { level: "reached" }, vat: { level: "reached" } });
    // Avant 2025, PCM ne connaît pas le seuil de la franchise : il le dit.
    expect(legalSignals({ receiptsCents: 0, sponsorCents: 100, day: "2024-12-31" }).vat.level).toBe("unknown");
  });
});

describe("volunteer allowance", () => {
  const none: YearUsage = { flatCents: 0, carKm: 0, actualCount: 0, flatCount: 0 };
  const rates = { daily: 4402, yearCap: 176083, carKmCap: 2000, kmRate: 4326 };
  const actual = { regime: "actual" as const, sport: false },
    flat = { regime: "flat" as const, sport: false };

  it("never mixes flat allowance and actual costs in a year", () => {
    expect(volunteerClaim({ kind: "actual", amountCents: 1000 }, flat, none, rates)).toEqual({ blocker: "VOLUNTEER_FLAT_REGIME" });
    expect(volunteerClaim({ kind: "flat", days: 1 }, actual, none, rates)).toEqual({ blocker: "VOLUNTEER_ACTUAL_REGIME" });
    expect(volunteerClaim({ kind: "actual", amountCents: 1000 }, actual, none, rates)).toEqual({ amountCents: 1000, rate: null });
    expect(regimeBlocker("flat", { ...none, actualCount: 1 })).toBe("REGIME_LOCKED");
    expect(regimeBlocker("actual", { ...none, flatCount: 2 })).toBe("REGIME_LOCKED");
    expect(regimeBlocker("flat", { ...none, flatCount: 2 })).toBeNull();
  });

  it("prices a flat allowance by the day and refuses to cross the yearly cap", () => {
    expect(volunteerClaim({ kind: "flat", days: 3 }, flat, none, rates)).toEqual({ amountCents: 13206, rate: 4402 });
    expect(volunteerClaim({ kind: "flat", days: 1 }, flat, { ...none, flatCents: 176083 - 4402 }, rates)).toEqual({ amountCents: 4402, rate: 4402 });
    expect(volunteerClaim({ kind: "flat", days: 1 }, flat, { ...none, flatCents: 176083 - 4401 }, rates)).toEqual({ blocker: "VOLUNTEER_CAP" });
    expect(volunteerClaim({ kind: "flat", days: 1 }, flat, none, { ...rates, daily: null })).toEqual({ blocker: "LEGAL_VALUE_MISSING" });
  });

  it("adds car kilometres to the flat allowance within 2,000 km, and prices them at the legal rate", () => {
    expect(volunteerClaim({ kind: "mileage", km: 120, vehicle: "car" }, flat, none, rates)).toEqual({ amountCents: 5191, rate: 4326 });
    expect(volunteerClaim({ kind: "mileage", km: 101, vehicle: "car" }, flat, { ...none, carKm: 1900 }, rates)).toEqual({ blocker: "VOLUNTEER_KM_CAP" });
    // Aux frais réels, le trajet est lui-même un frais réel : pas de limite des 2 000 km.
    expect(volunteerClaim({ kind: "mileage", km: 101, vehicle: "car" }, actual, { ...none, carKm: 1900 }, rates)).toMatchObject({ rate: 4326 });
    expect(volunteerClaim({ kind: "mileage", km: 10, vehicle: "bike" }, flat, { ...none, carKm: 2000 }, { ...rates, kmRate: 3700 })).toEqual({ amountCents: 370, rate: 3700 });
    expect(volunteerClaim({ kind: "mileage", km: 10, vehicle: "car" }, flat, none, { ...rates, kmRate: null })).toEqual({ blocker: "LEGAL_VALUE_MISSING" });
  });

  it("reads each kind of claim from the form, and needs its own fields", () => {
    const base = { spentOn: "2026-05-02", label: "Tournoi", category: "travel", payeeName: "Zoé Lefèvre", payeeIban: "BE71 0961 2345 6769" };
    expect(claimInput.parse({ ...base, amountCents: "1250" })).toMatchObject({ kind: "actual", amountCents: 1250 });
    expect(claimInput.parse({ ...base, kind: "flat", days: "2", amountCents: "" })).toMatchObject({ kind: "flat", days: 2 });
    expect(claimInput.parse({ ...base, kind: "mileage", km: "45", vehicle: "bike" })).toMatchObject({ kind: "mileage", km: 45, vehicle: "bike" });
    expect(claimInput.safeParse({ ...base, kind: "flat" }).success).toBe(false);
    expect(claimInput.safeParse({ ...base, kind: "mileage", km: "45" }).success).toBe(false);
    expect(claimInput.safeParse(base).success).toBe(false);
  });

  it("writes the statement that stands as the receipt of an allowance, in each language", () => {
    const input = { club: "Tigers ASBL", volunteer: "Zoé Lefèvre", spentOn: "2026-05-02", label: "Tournoi", kind: "mileage" as const, days: null, km: 120, vehicle: "car" as const, rate: 4326, amountCents: 5191, approvedBy: "Marc Dubois", paidOn: "2026-05-10", batch: "NDF-20260510-ABCDEF" };
    const fr = statementLines(input, "fr").map((l) => l.text);
    expect(fr).toContain("Kilomètres en voiture : 120 km à 0,4326 € par km");
    expect(fr).toContain("Montant : 51,91 €");
    expect(statementLines({ ...input, kind: "flat", days: 2, km: null, vehicle: null, rate: 4402, amountCents: 8804 }, "nl").map((l) => l.text)).toContain("Forfait: 2 dag(en) aan 44,02 € per dag");
    const pdf = new TextDecoder().decode(pdfDocument(statementLines(input, "en"), "x"));
    expect(pdf.startsWith("%PDF-")).toBe(true);
  });

  it("explains every new refusal in each language", () => {
    for (const code of ["VOLUNTEER_FLAT_REGIME", "VOLUNTEER_ACTUAL_REGIME", "LEGAL_VALUE_MISSING", "VOLUNTEER_CAP", "VOLUNTEER_KM_CAP", "REGIME_LOCKED"]) {
      for (const l of ["fr", "nl", "en"] as const) expect(errors[code]?.[l], `${code} ${l}`).toBeTruthy();
    }
  });
});
