import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { base32Decode, base32Encode, newBackupCode, normalizeBackupCode, totpCode, totpCodeAt, totpStep, totpUri, verifyTotp } from "../src/lib/totp";
import { accessOf, allowedLevels, defaultAccess, editable, hubPages, ownerAccess } from "../src/domains/console/hub-access";
import { entryPage, hubGroups } from "../src/components/console/hub-nav";
import { securityCopy } from "../src/components/console/security-copy";
import { SEALED_COLUMNS } from "../src/domains/notifications/data-key-check";

/** Hub, step 4 (07/12/2026): the codes of double authentication and the rights page by page, without a base. */
describe("double authentication of the hub", () => {
  // RFC 6238, appendix B (SHA-1), cut to six digits.
  const secret = base32Encode(Buffer.from("12345678901234567890"));
  it("follows the test vectors of RFC 6238", () => {
    expect(secret).toBe("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ");
    expect(totpCode(secret, new Date(59 * 1000))).toBe("287082");
    expect(totpCode(secret, new Date(1111111109 * 1000))).toBe("081804");
    expect(totpCode(secret, new Date(1234567890 * 1000))).toBe("005924");
    expect(totpCode(secret, new Date(2000000000 * 1000))).toBe("279037");
    expect(base32Decode("gezd gnbv gy3t qojq gezd gnbv gy3t qojq==").toString()).toBe("12345678901234567890");
    expect(() => base32Decode("GEZ1")).toThrow("TOTP_SECRET_INVALID");
  });
  it("accepts one step before and after, returns the step, refuses the rest", () => {
    const now = new Date(1234567890 * 1000),
      step = totpStep(now);
    expect(verifyTotp(secret, totpCodeAt(secret, step), now)).toBe(step);
    expect(verifyTotp(secret, totpCodeAt(secret, step - 1), now)).toBe(step - 1);
    expect(verifyTotp(secret, totpCodeAt(secret, step + 1), now)).toBe(step + 1);
    expect(verifyTotp(secret, totpCodeAt(secret, step + 2), now)).toBeNull();
    expect(verifyTotp(secret, "005 924", now)).toBe(step);
    expect(verifyTotp(secret, "00592", now)).toBeNull();
    expect(verifyTotp(secret, "abcdef", now)).toBeNull();
  });
  it("gives backup codes easy to copy, and an address the applications read", () => {
    const codes = Array.from({ length: 50 }, newBackupCode);
    for (const c of codes) expect(c).toMatch(/^[A-HJKMNP-Z2-9]{5}-[A-HJKMNP-Z2-9]{5}$/);
    expect(new Set(codes).size).toBe(50);
    expect(normalizeBackupCode(" abcde-fghjk ")).toBe("ABCDEFGHJK");
    expect(totpUri(secret, "alex@example.test", "Powerchair Manager")).toBe(
      "otpauth://totp/Powerchair%20Manager:alex%40example.test?secret=GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ&issuer=Powerchair+Manager&algorithm=SHA1&digits=6&period=30",
    );
  });
  it("closes every page of the hub until the code, except for the keys of the MCP server and the assistant", () => {
    const service = readFileSync("src/domains/console/service.ts", "utf8");
    expect(service).toMatch(/if \(!keySession\(p\) && !\(await c\.query\("SELECT 1 FROM operator_hub_unlock WHERE session_id=\$1 AND user_id=\$2"/);
    expect(service).toContain('throw new AccessError(enrolled ? "SECOND_FACTOR_REQUIRED" : "SECOND_FACTOR_SETUP")');
    // The secret is sealed with the data key, and the key check walks its column.
    expect(SEALED_COLUMNS).toContainEqual(expect.objectContaining({ table: "operator_second_factor", column: "secret_sealed", aad: ["operator_second_factor:", "user_id"] }));
    // The frame mounts no page before the door is open.
    expect(readFileSync("src/components/console/frame.tsx", "utf8")).toContain('if (gate.state !== "open")');
  });
});

describe("rights of the hub, page by page", () => {
  it("repeats the rights of before as defaults", () => {
    expect(defaultAccess.support).toMatchObject({ organizations: "write", requests: "write", contacts: "write", support: "write", billing: "read", partners: "read", countries: "read", supervision: "read", operators: "read" });
    expect(defaultAccess.finance).toMatchObject({ organizations: "read", contacts: "read", support: "read", billing: "write", partners: "write", supervision: "write", operators: "read" });
    expect(Object.values(defaultAccess.readonly).every((l) => l === "read")).toBe(true);
    expect(Object.values(ownerAccess).every((l) => l === "write")).toBe(true);
  });
  it("applies an owner's choice within the bounds, and never limits the owner", () => {
    const changed = accessOf("support", [
      { role: "support", page: "contacts", level: "none" },
      { role: "support", page: "operators", level: "write" },
      { role: "support", page: "security", level: "none" },
      { role: "finance", page: "billing", level: "none" },
      { role: "support", page: "nowhere", level: "write" },
    ]);
    expect(changed).toMatchObject({ contacts: "none", operators: "read", security: "read", billing: "read" });
    expect(accessOf("owner", [{ role: "owner", page: "billing", level: "none" }]).billing).toBe("write");
    expect(editable("home")).toBe(false);
    expect(editable("security")).toBe(false);
    expect(allowedLevels("operators")).toEqual(["none", "read"]);
    expect(allowedLevels("assistant")).toEqual(["none", "read"]);
  });
  it("names every page in three languages and links every menu entry to its page", () => {
    for (const l of ["fr", "nl", "en"] as const) for (const p of hubPages) expect(securityCopy[l].pages[p], `${l} ${p}`).toBeTruthy();
    for (const g of hubGroups) for (const i of g.items) if (i.href) expect(entryPage[i.id], i.id).toBeTruthy();
    expect(hubGroups.every((g) => g.items.length <= 5)).toBe(true);
  });
});
