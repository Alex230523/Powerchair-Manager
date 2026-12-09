import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { consoleCommand } from "../src/domains/console/schema";
import { accountCommand, maskEmail } from "../src/domains/console/accounts";
import { accessOf, defaultAccess } from "../src/domains/console/hub-access";
import { supportMasked } from "../src/domains/access/service";
import { hubEntryOf } from "../src/components/console/hub-nav";

/** Hub, step 5 (09/12/2026): support and accounts, the pure parts and the guards in the source. */
const org = "00000000-0000-4000-8000-000000000000";
describe("hub, step 5: support access and accounts", () => {
  it("opens read only unless asked, the second reason travelling with it", () => {
    const read = consoleCommand.parse({ action: "borrow", organizationId: org, reason: "Vérification", minutes: 30 });
    expect(read).toMatchObject({ write: false, writeReason: "" });
    expect(consoleCommand.parse({ action: "borrow", organizationId: org, reason: "Vérification", minutes: 30, write: true, writeReason: "Corriger un nom" })).toMatchObject({ write: true, writeReason: "Corriger un nom" });
  });
  it("refuses every change of a read-only access at the door of the API", () => {
    const http = readFileSync("src/lib/http.ts", "utf8");
    expect(http).toContain("LEFT JOIN platform_borrow b ON b.mandate_id=c.mandate_id AND b.ended_at IS NULL AND NOT b.write");
    expect(http).toContain('"SUPPORT_READ_ONLY"');
  });
  it("masks the health rights during an access, even when writing", () => {
    expect([...supportMasked]).toEqual(["people.sensitive", "documents.sensitive"]);
    for (const f of ["src/domains/teams/service.ts", "src/domains/trips/service.ts"]) expect(readFileSync(f, "utf8"), f).toContain("await supportRights(c, a.id, permissions(a.role, a.grants))");
  });
  it("gives the accounts to support, read to the others, nothing more", () => {
    expect(defaultAccess.support.accounts).toBe("write");
    expect(defaultAccess.finance.accounts).toBe("read");
    expect(defaultAccess.readonly.accounts).toBe("read");
    expect(accessOf("owner", []).accounts).toBe("write");
  });
  it("masks an address for whoever only reads, and asks a reason to switch an account off", () => {
    expect(maskEmail("camille@club.be")).toBe("c…@club.be");
    expect(accountCommand.safeParse({ action: "deactivate", userId: "u1", reason: "x" }).success).toBe(false);
    expect(accountCommand.safeParse({ action: "reset", userId: "u1" }).success).toBe(true);
    // No command chooses a password: there is no field to carry one.
    expect(JSON.stringify(accountCommand.options.map((o) => Object.keys(o.shape)))).not.toMatch(/password/i);
  });
  it("puts the accounts and the search at their own address", () => {
    expect(hubEntryOf("/fr/console/accounts")).toBe("accounts");
    expect(hubEntryOf("/fr/console/accounts/abc")).toBe("accounts");
    expect(hubEntryOf("/nl/console/search")).toBe("search");
  });
});
