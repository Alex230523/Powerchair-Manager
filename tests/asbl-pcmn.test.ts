import { describe, expect, it } from "vitest";
import {
  accountOf,
  balanced,
  defaultAccount,
  isMappingKey,
  journalCsv,
  journalLines,
  mappingKeys,
  type LedgerRow,
} from "../src/domains/accounts/pcmn";
import { categories } from "../src/domains/finance/schema";
import { pcmnCopy } from "../src/components/pcmn-copy";

const row = (over: Partial<LedgerRow>): LedgerRow => ({
  entry_no: 1,
  occurred_on: "2026-02-01",
  label: "Cotisation",
  direction: "in",
  category: "dues",
  amount_cents: 12000,
  method: "transfer",
  counterparty: null,
  reference: null,
  ...over,
});

describe("PCMN mapping (finances aux normes ASBL, étape 4)", () => {
  it("proposes an account for every category in both directions and for each treasury", () => {
    for (const c of categories) {
      expect(isMappingKey(`in:${c}`)).toBe(true);
      expect(defaultAccount(`in:${c}`)).toMatch(/^7/);
      expect(defaultAccount(`out:${c}`)).toMatch(/^6/);
    }
    expect(mappingKeys).toHaveLength(categories.length * 2 + 3);
    expect(defaultAccount("treasury:bank")).toBe("550000");
    expect(defaultAccount("treasury:cash")).toBe("570000");
    expect(isMappingKey("in:nothing")).toBe(false);
  });

  it("uses the club's account when it chose one", () => {
    expect(accountOf("in:dues", new Map([["in:dues", "732000"]]))).toBe(
      "732000",
    );
    expect(accountOf("in:donation", new Map([["in:dues", "732000"]]))).toBe(
      "731000",
    );
  });

  it("writes two balanced lines per operation, in the order of the pieces", () => {
    const lines = journalLines(
      [
        row({
          entry_no: 2,
          direction: "out",
          category: "venue",
          method: "cash",
          amount_cents: 4550,
        }),
        row({}),
        row({ entry_no: 3, category: "unknown", method: "other" }),
      ],
      new Map(),
    );
    expect(lines.map((l) => [l.piece, l.account, l.debit, l.credit])).toEqual([
      [1, "550000", 12000, 0],
      [1, "730000", 0, 12000],
      [2, "610000", 4550, 0],
      [2, "570000", 0, 4550],
      [3, "499000", 12000, 0],
      [3, "743000", 0, 12000],
    ]);
    expect(balanced(lines)).toBe(true);
    expect(balanced([{ ...lines[0] }, { ...lines[1], credit: 11999 }])).toBe(
      false,
    );
  });

  it("exports a semicolon CSV with comma decimals, quoting and no formula", () => {
    const csv = journalCsv(
      journalLines(
        [
          row({
            label: '=HYPERLINK("x");2',
            counterparty: "Dupont; fils",
            reference: "+32",
          }),
        ],
        new Map(),
      ),
      pcmnCopy.fr.head,
    );
    expect(csv.startsWith("﻿Journal;Date;Pièce;Compte;")).toBe(true);
    const [, first] = csv.split("\r\n");
    expect(first).toBe(
      `FIN;2026-02-01;1;550000;"'=HYPERLINK(""x"");2";120,00;;"Dupont; fils";'+32`,
    );
  });

  it("has the same columns in every language", () => {
    expect(pcmnCopy.nl.head).toHaveLength(pcmnCopy.fr.head.length);
    expect(pcmnCopy.en.head).toHaveLength(pcmnCopy.fr.head.length);
  });
});
