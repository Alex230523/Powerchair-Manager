import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildPain001, sepaAmount, sepaId, sepaText } from "../src/domains/expenses/pain001";
import { batchMessageId, claimInput, decisionBlocker, remittanceOf } from "../src/domains/expenses/schema";

/** Finances aux normes ASBL, étape 2 : notes de frais et virements groupés SEPA. */
describe("pain.001", () => {
  const file = () =>
    buildPain001({
      messageId: "NDF-20261206-ABC123",
      createdAt: new Date("2026-12-06T10:00:00Z"),
      debtor: { name: "Tigerstorms ASBL", iban: "BE68 5390 0754 7034", bic: "" },
      executionDate: "2026-12-08",
      payments: [
        { endToEndId: "a1b2c3", name: "Zoé Lefèvre", iban: "BE71096123456769", amountCents: 1250, remittance: "Carburant « Namur » (2026-12-01)" },
        { endToEndId: "d4e5f6", name: "Jan <De> Smet & Co", iban: "BE62510007547061", amountCents: 9905, remittance: "Ballons" },
      ],
    });
  it("adds up the batch and writes each amount without a decimal number", () => {
    const x = file();
    expect(x.match(/<NbOfTxs>2<\/NbOfTxs>/g)).toHaveLength(2);
    expect(x.match(/<CtrlSum>111.55<\/CtrlSum>/g)).toHaveLength(2);
    expect(x).toContain("<InstdAmt Ccy=\"EUR\">12.50</InstdAmt>");
    expect(sepaAmount(5)).toBe("0.05");
    expect(() => sepaAmount(0)).toThrow();
    expect(() => sepaAmount(1.5)).toThrow();
  });
  it("keeps only SEPA characters and escapes what is left", () => {
    const x = file();
    expect(x).toContain("<Nm>Zoe Lefevre</Nm>");
    expect(x).toContain("<Nm>Jan De Smet Co</Nm>");
    expect(x).toContain("<Ustrd>Carburant Namur (2026-12-01)</Ustrd>");
    expect(sepaText("Œuvre — été", 70)).toBe("OEuvre - ete");
    expect(sepaId("NDF 2026/12")).toBe("NDF202612");
    expect(sepaId("")).toBe("NOTPROVIDED");
  });
  it("writes the club's account, without a BIC when none is known", () => {
    const x = file();
    expect(x).toContain("<IBAN>BE68539007547034</IBAN>");
    expect(x).toContain("<Id>NOTPROVIDED</Id>");
    expect(x).toContain("<ReqdExctnDt>2026-12-08</ReqdExctnDt>");
    expect(x).toContain("urn:iso:std:iso:20022:tech:xsd:pain.001.001.03");
  });
  it("validates against the official ISO 20022 schema (tests/fixtures/sepa)", () => {
    try {
      execFileSync("xmllint", ["--version"], { stdio: "pipe" });
    } catch {
      return; // xmllint (libxml2) is needed to check against the XSD; the GitHub runners have it.
    }
    const tmp = mkdtempSync(join(tmpdir(), "pain001-"));
    for (const bic of ["", "GEBABEBB"]) {
      writeFileSync(join(tmp, "f.xml"), buildPain001({ messageId: "NDF-20261206-ABC123", createdAt: new Date("2026-12-06T10:00:00Z"), debtor: { name: "Club & co", iban: "BE68539007547034", bic }, executionDate: "2026-12-08", payments: [{ endToEndId: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4", name: "Zoé", iban: "BE71096123456769", amountCents: 1250, remittance: "Ballons" }] }));
      expect(() => execFileSync("xmllint", ["--noout", "--schema", "tests/fixtures/sepa/pain.001.001.03.xsd", join(tmp, "f.xml")], { stdio: "pipe" })).not.toThrow();
    }
  });
  it("refuses an empty batch", () => {
    expect(() => buildPain001({ messageId: "x", createdAt: new Date(), debtor: { name: "c", iban: "BE68539007547034" }, executionDate: "2026-12-08", payments: [] })).toThrow();
  });
});

describe("expense claims", () => {
  const claim = { claimantId: "u1", amountCents: 5000, claimantIsPresident: false };
  it("never lets someone approve their own claim (four eyes)", () => {
    expect(decisionBlocker(claim, { id: "u1", manage: true, president: true }, 20000)).toBe("OWN_CLAIM");
    expect(decisionBlocker(claim, { id: "u2", manage: true, president: false }, 20000)).toBeNull();
    expect(decisionBlocker(claim, { id: "u2", manage: false, president: false }, 20000)).toBe("FORBIDDEN");
  });
  it("leaves claims above the threshold to the presidency, except the presidency's own", () => {
    const big = { ...claim, amountCents: 25000 };
    expect(decisionBlocker(big, { id: "u2", manage: true, president: false }, 20000)).toBe("CLAIM_THRESHOLD");
    expect(decisionBlocker(big, { id: "u2", manage: true, president: true }, 20000)).toBeNull();
    expect(decisionBlocker({ ...big, claimantIsPresident: true }, { id: "u2", manage: true, president: false }, 20000)).toBeNull();
    expect(decisionBlocker({ ...claim, amountCents: 20000 }, { id: "u2", manage: true, president: false }, 20000)).toBeNull();
  });
  it("checks the IBAN and keeps it compact", () => {
    const base = { spentOn: "2026-12-01", label: "Carburant", category: "travel", amountCents: "1250", payeeName: "Zoé Lefèvre" };
    expect(claimInput.parse({ ...base, payeeIban: "be68 5390 0754 7034" }).payeeIban).toBe("BE68539007547034");
    expect(claimInput.safeParse({ ...base, payeeIban: "BE68 5390 0754 7035" }).success).toBe(false);
    expect(claimInput.safeParse({ ...base, category: "dues", payeeIban: "BE68539007547034" }).success).toBe(false);
  });
  it("names a batch and a transfer in words the bank keeps", () => {
    expect(batchMessageId("2026-12-06", "3f2a9c1d-0000-4000-8000-000000000000")).toBe("NDF-20261206-3F2A9C");
    expect(remittanceOf("Ballons", "2026-12-01")).toBe("Ballons (2026-12-01)");
  });
});
