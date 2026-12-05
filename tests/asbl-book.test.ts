import { describe, it, expect } from "vitest";
import { book, lastMonthEnd, lockRefusal, treasuryOf, type BookEntry } from "../src/domains/accounts/book";
import { bookCopy } from "../src/components/book-copy";
import { errors } from "../src/components/access-copy";
import { financeGuard } from "../src/lib/finance-guard";

/** Finances aux normes ASBL, étape 1 : règles pures du livre et de la clôture. */
const entry = (e: Partial<BookEntry>): BookEntry => ({
  entry_no: 1,
  occurred_on: "2026-01-01",
  label: "Opération",
  direction: "in",
  category: "dues",
  amount_cents: 1000,
  method: "transfer",
  counterparty: "",
  reference: "",
  cancelled_at: null,
  cancel_reason: "",
  deleted_at: null,
  receipts: 0,
  ...e,
});

describe("closing", () => {
  it("proposes the end of last month", () => {
    expect(lastMonthEnd("2026-12-05")).toBe("2026-11-30");
    expect(lastMonthEnd("2026-03-31")).toBe("2026-02-28");
    expect(lastMonthEnd("2026-01-15")).toBe("2025-12-31");
  });
  it("moves forward freely, back only with a reason and never before an approved year", () => {
    const base = { today: "2026-12-05", approvedThrough: null, reason: "" };
    expect(lockRefusal({ ...base, current: null, until: "2026-11-30" })).toBeNull();
    expect(lockRefusal({ ...base, current: "2026-10-31", until: "2026-11-30" })).toBeNull();
    expect(lockRefusal({ ...base, current: null, until: "2026-12-05" })).toBe("LOCK_IN_FUTURE");
    expect(lockRefusal({ ...base, current: "2026-10-31", until: "2026-10-31" })).toBe("INVALID_INPUT");
    expect(lockRefusal({ ...base, current: "2026-10-31", until: "2026-09-30" })).toBe("INVALID_INPUT");
    expect(lockRefusal({ ...base, current: "2026-10-31", until: "2026-09-30", reason: "Facture mal datée" })).toBeNull();
    expect(lockRefusal({ ...base, current: "2026-10-31", until: null, reason: "Facture mal datée", approvedThrough: "2025-12-31" })).toBe("LOCK_BEFORE_APPROVED");
    expect(lockRefusal({ ...base, current: "2026-10-31", until: "2026-01-31", reason: "Facture mal datée", approvedThrough: "2025-12-31" })).toBeNull();
  });
});

describe("book", () => {
  it("splits bank and cash like the legal model", () => {
    expect(["transfer", "card", "cash", "other"].map(treasuryOf)).toEqual(["bank", "bank", "cash", "other"]);
  });
  it("keeps every operation in date order, counts only the live ones and the missing receipts", () => {
    const b = book(
      [
        entry({ entry_no: 3, occurred_on: "2026-02-01", direction: "out", amount_cents: 400, method: "cash" }),
        entry({ entry_no: 1, occurred_on: "2026-02-01", amount_cents: 1000 }),
        entry({ entry_no: 2, occurred_on: "2026-01-15", amount_cents: 9999, cancelled_at: "2026-01-16", cancel_reason: "Doublon" }),
        entry({ entry_no: 4, occurred_on: "2026-03-01", direction: "out", amount_cents: 250, receipts: 1 }),
        entry({ entry_no: 5, occurred_on: "2026-03-02", direction: "out", amount_cents: 50, deleted_at: "2026-03-03" }),
      ],
      { bank: 500, cash: 100, other: 0 },
    );
    expect(b.rows.map((r) => r.entry_no)).toEqual([2, 1, 3, 4, 5]);
    expect(b.income).toEqual({ bank: 1000, cash: 0, other: 0 });
    expect(b.expenses).toEqual({ bank: 250, cash: 400, other: 0 });
    expect(b.closing).toEqual({ bank: 1250, cash: -300, other: 0 });
    expect(b.missingReceipts).toBe(1);
  });
});

describe("texts and errors", () => {
  it("has the same texts in three languages, without long dashes", () => {
    for (const l of ["nl", "en"] as const) expect(Object.keys(bookCopy[l])).toEqual(Object.keys(bookCopy.fr));
    for (const l of ["fr", "nl", "en"] as const) for (const t of Object.values(bookCopy[l])) expect(t).not.toMatch(/[–—]/);
    for (const code of ["PERIOD_CLOSED", "OPERATION_FIXED", "LOCK_BEFORE_APPROVED", "LOCK_IN_FUTURE"]) expect(errors[code]?.nl).toBeTruthy();
  });
  it("reads the codes the database raises, and only those", () => {
    expect(financeGuard({ code: "P0001", message: "FINANCE_PERIOD_CLOSED" })).toBe("PERIOD_CLOSED");
    expect(financeGuard({ code: "P0001", message: "FINANCE_NO_DELETE" })).toBe("OPERATION_FIXED");
    expect(financeGuard({ code: "23505", message: "FINANCE_PERIOD_CLOSED" })).toBeNull();
    expect(financeGuard(new Error("x"))).toBeNull();
  });
});
