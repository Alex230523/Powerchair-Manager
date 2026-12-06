import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hubEntryOf, hubGroups } from "../src/components/console/hub-nav";
import { consoleCopy } from "../src/components/console-copy";
import { shellCopy } from "../src/components/shell-copy";

/** Hub of the platform, step 1 (06/12/2026, docs/HUB-PLATEFORME.md): the side menu and « Mes espaces ». */
describe("the hub's shell", () => {
  it("keeps the rules of docs/NAVIGATION.md: six groups at most, five entries at most per group", () => {
    expect(hubGroups.length).toBeLessThanOrEqual(6);
    for (const g of hubGroups) expect(g.items.length, g.id).toBeLessThanOrEqual(5);
    const ids = hubGroups.flatMap((g) => g.items.map((i) => i.id));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it("gives every built page its own address, and the organisation's page stays under its list", () => {
    expect(hubEntryOf("/fr/console")).toBe("home");
    expect(hubEntryOf("/nl/console/billing")).toBe("billing");
    expect(hubEntryOf("/en/console/organizations/0b6f1c3e-1111-4c3e-9c3e-0b6f1c3e1111")).toBe("organizations");
    expect(hubEntryOf("/fr/console/assistant")).toBe("assistant");
    for (const g of hubGroups)
      for (const i of g.items)
        if (i.href) expect(() => readFileSync(`src/app/[locale]${i.href}/page.tsx`, "utf8"), i.href).not.toThrow();
  });
  it("names every group and entry in the three languages, without a long dash", () => {
    for (const l of ["fr", "nl", "en"] as const) {
      const h = consoleCopy[l].hub;
      for (const g of hubGroups) {
        expect(h.groups[g.id], `${l} ${g.id}`).toBeTruthy();
        for (const i of g.items) expect(h.entries[i.id], `${l} ${i.id}`).toBeTruthy();
      }
      expect(shellCopy[l].spaces).toBeTruthy();
      expect(shellCopy[l].spacesHub).toBeTruthy();
      expect(JSON.stringify(h)).not.toMatch(/[—–]/);
    }
  });
  it("shows the hub in « Mes espaces » for an operator only, from the workspace", () => {
    const route = readFileSync("src/app/api/workspace/route.ts", "utf8");
    expect(route).toContain("isOperator(getDb(), p)");
    const menu = readFileSync("src/components/spaces-menu.tsx", "utf8");
    expect(menu).toContain("{state.operator && (");
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell.match(/<SpacesMenu /g)).toHaveLength(2);
  });
});
