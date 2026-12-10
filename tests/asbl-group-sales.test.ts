import { describe, expect, it } from "vitest";
import {
  allocationBalance,
  allocationBlocker,
  groupSaleCommand,
  returnBlocker,
  saleEntryLabel,
  saleSummary,
} from "../src/domains/group-sales/schema";

/** Finances aux normes ASBL, étape 7 : les calculs d'une vente groupée. */
const ret = (
  returned_quantity: number,
  paid_cents: number,
  cancelled_at: string | null = null,
) => ({ returned_quantity, paid_cents, cancelled_at });

describe("ventes groupées", () => {
  it("calcule le reste dû d'une part, sans compter les retours annulés", () => {
    expect(
      allocationBalance(
        { quantity: 20, returns: [ret(4, 5000), ret(10, 9999, "2026-12-01")] },
        500,
      ),
    ).toEqual({
      quantity: 20,
      returned: 4,
      kept: 16,
      paidCents: 5000,
      owedCents: 3000,
      overpaidCents: 0,
    });
  });
  it("dit un versement en trop plutôt qu'un reste dû négatif", () => {
    expect(
      allocationBalance({ quantity: 2, returns: [ret(0, 1200)] }, 500),
    ).toMatchObject({ owedCents: 0, overpaidCents: 200 });
  });
  it("résume la vente : stock, vendu, encaissé, bénéfice", () => {
    const sale = {
      total_quantity: 100,
      unit_price_cents: 500,
      unit_cost_cents: 200,
      supplier_invoice_cents: null,
      allocations: [
        { quantity: 30, returns: [ret(5, 10000)] },
        { quantity: 20, returns: [] },
      ],
    };
    expect(saleSummary(sale)).toEqual({
      totalQuantity: 100,
      allocated: 50,
      inStock: 55,
      returned: 5,
      sold: 45,
      collectedCents: 10000,
      owedCents: 2500 + 10000,
      costCents: 20000,
      profitCents: -10000,
    });
    expect(
      saleSummary({ ...sale, supplier_invoice_cents: 15000 }).costCents,
    ).toBe(15000);
    expect(
      saleSummary({ ...sale, unit_cost_cents: null }).profitCents,
    ).toBeNull();
  });
  it("refuse de rendre plus qu'en main ou de confier plus que le stock", () => {
    const b = allocationBalance({ quantity: 10, returns: [ret(3, 0)] }, 500);
    expect(returnBlocker(b, 7)).toBeNull();
    expect(returnBlocker(b, 8)).toBe("RETURN_TOO_MANY");
    const s = saleSummary({
      total_quantity: 10,
      unit_price_cents: 500,
      unit_cost_cents: null,
      supplier_invoice_cents: null,
      allocations: [{ quantity: 8, returns: [ret(2, 0)] }],
    });
    expect(allocationBlocker(s, 4)).toBeNull();
    expect(allocationBlocker(s, 5)).toBe("STOCK_TOO_SMALL");
  });
  it("nomme la recette au livre et borne son libellé", () => {
    expect(saleEntryLabel("Gaufres", "U15")).toBe("Gaufres — versement U15");
    expect(saleEntryLabel("x".repeat(200), "U15")).toHaveLength(160);
  });
  it("exige un détenteur unique et un retour non vide", () => {
    const base = {
      action: "allocate",
      saleId: crypto.randomUUID(),
      quantity: 1,
    };
    expect(
      groupSaleCommand.safeParse({ ...base, teamId: null, personId: null })
        .success,
    ).toBe(false);
    expect(
      groupSaleCommand.safeParse({
        ...base,
        teamId: crypto.randomUUID(),
        personId: crypto.randomUUID(),
      }).success,
    ).toBe(false);
    expect(
      groupSaleCommand.safeParse({
        ...base,
        teamId: crypto.randomUUID(),
        personId: null,
      }).success,
    ).toBe(true);
    expect(
      groupSaleCommand.safeParse({
        action: "return",
        allocationId: crypto.randomUUID(),
        returnedQuantity: 0,
        paidCents: 0,
        method: "cash",
        occurredOn: "2026-12-09",
        note: "",
      }).success,
    ).toBe(false);
  });
});
