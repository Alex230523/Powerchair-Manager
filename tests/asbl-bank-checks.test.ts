import { describe, expect, it } from "vitest";
import {
  FRESH_DAYS,
  freshness,
  probableTwins,
  type CheckLine,
  type CheckOperation,
} from "../src/domains/bank/checks";

const line = (over: Partial<CheckLine>): CheckLine => ({
  id: "a",
  bank_account_id: "acc",
  booked_on: "2026-11-03",
  amount_cents: 12000,
  counterparty_iban: "BE68539007547034",
  communication: "+++090/9337/55493+++",
  reference: "090933755493",
  status: "new",
  ...over,
});
const op = (over: Partial<CheckOperation>): CheckOperation => ({
  entry_no: 7,
  occurred_on: "2026-11-03",
  direction: "in",
  amount_cents: 12000,
  reference: "+++090/9337/55493+++",
  label: "Cotisation",
  ...over,
});

describe("bank statement checks (finances aux normes ASBL, étape 5)", () => {
  it("flags the same transfer read twice: same day, amount and communication", () => {
    const twins = probableTwins(
      [line({ id: "a", status: "matched" }), line({ id: "b" })],
      [],
    );
    expect(twins).toEqual({
      b: { kind: "line", id: "a", booked_on: "2026-11-03" },
    });
  });

  it("never accuses on two of the three, nor across accounts, nor without a communication", () => {
    expect(
      probableTwins(
        [line({ id: "a" }), line({ id: "b", booked_on: "2026-11-04" })],
        [],
      ),
    ).toEqual({});
    expect(
      probableTwins(
        [line({ id: "a" }), line({ id: "b", amount_cents: 12001 })],
        [],
      ),
    ).toEqual({});
    expect(
      probableTwins(
        [
          line({ id: "a" }),
          line({ id: "b", reference: "090933755590", communication: "x" }),
        ],
        [],
      ),
    ).toEqual({});
    expect(
      probableTwins(
        [line({ id: "a" }), line({ id: "b", bank_account_id: "other" })],
        [],
      ),
    ).toEqual({});
    const blank = { communication: "", reference: null };
    expect(
      probableTwins(
        [line({ id: "a", ...blank }), line({ id: "b", ...blank })],
        [],
      ),
    ).toEqual({});
  });

  it("does not point to a line already ignored, and does not flag lines already handled", () => {
    expect(
      probableTwins(
        [line({ id: "a", status: "ignored" }), line({ id: "b" })],
        [],
      ),
    ).toEqual({});
    expect(
      probableTwins(
        [line({ id: "a" }), line({ id: "b", status: "matched" })],
        [],
      ),
    ).toEqual({ a: { kind: "line", id: "b", booked_on: "2026-11-03" } });
  });

  it("compares free communications without spaces or case", () => {
    const twins = probableTwins(
      [
        line({ id: "a", reference: null, communication: "Stage été Lucas" }),
        line({ id: "b", reference: null, communication: "STAGE  ÉTÉ lucas" }),
      ],
      [],
    );
    expect(Object.keys(twins)).toEqual(["a", "b"]);
  });

  it("finds an operation already written by hand in the book", () => {
    expect(probableTwins([line({})], [op({})])).toEqual({
      a: { kind: "ledger", entry_no: 7, label: "Cotisation" },
    });
    expect(probableTwins([line({ amount_cents: -12000 })], [op({})])).toEqual(
      {},
    );
    expect(
      probableTwins(
        [line({ amount_cents: -12000 })],
        [op({ direction: "out" })],
      ),
    ).toEqual({ a: { kind: "ledger", entry_no: 7, label: "Cotisation" } });
    expect(probableTwins([line({})], [op({ reference: "" })])).toEqual({});
    expect(
      probableTwins([line({})], [op({ occurred_on: "2026-11-02" })]),
    ).toEqual({});
  });

  it("measures the age of the last statement read, and flags it after thirty days or when never read", () => {
    expect(
      freshness("acc", "2026-12-09", "2026-12-05", "2026-12-09"),
    ).toMatchObject({ days: 0, stale: false });
    expect(freshness("acc", "2026-11-09", null, "2026-12-09")).toMatchObject({
      days: FRESH_DAYS,
      stale: false,
    });
    expect(freshness("acc", "2026-11-08", null, "2026-12-09")).toMatchObject({
      days: 31,
      stale: true,
    });
    expect(freshness("acc", null, null, "2026-12-09")).toMatchObject({
      days: null,
      stale: true,
    });
  });
});
