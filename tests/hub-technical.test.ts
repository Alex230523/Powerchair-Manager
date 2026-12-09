import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { placeOf, scrubMessage } from "../src/domains/jobs/app-errors";
import { mailPreview, technicalCommand } from "../src/domains/console/technical";
import { allKinds } from "../src/domains/notifications/templates";
import { technicalCopy } from "../src/components/console/technical-copy";
import { hubGroups } from "../src/components/console/hub-nav";

/** Hub, step 7 (09/12/2026, docs/HUB-PLATEFORME.md §3): « Technique et sécurité ». */
describe("the hub's technical pages", () => {
  it("never keeps a personal datum in an error's message", () => {
    const m = scrubMessage(
      'Key (email)=(marie.dupont@example.test) already exists for user 0b6f1c3e-1111-4c3e-9c3e-0b6f1c3e1111 at https://example.test/fr/x?token=abc "Marie" 32 ans, jeton abcdefghijklmnopqrstuvwxyz123456',
    );
    expect(m).not.toMatch(/marie|dupont|example|0b6f1c3e|Marie|32|abcdefghij/i);
    expect(m).toContain("(<champ>)=(<valeur>)");
    expect(scrubMessage("envoi à marie@example.test refusé")).toBe("envoi à <e-mail> refusé");
    expect(m.length).toBeLessThanOrEqual(300);
    expect(scrubMessage("x".repeat(1000)).length).toBeLessThanOrEqual(300);
  });
  it("names an error's place by its route folder, never by a value", () => {
    expect(placeOf("Error\n    at POST (/app/.next/server/app/api/console/home/route.js:1:2)")).toBe("/api/console/home");
    expect(placeOf(undefined)).toBe("api");
  });
  it("shows every mail template in the three languages, with example values only", () => {
    for (const k of allKinds)
      for (const l of ["fr", "nl", "en"] as const) {
        const p = mailPreview(k, l);
        expect(p.subject, `${k} ${l}`).toBeTruthy();
        expect(p.text).not.toMatch(/\{\{/);
      }
  });
  it("asks a reason of five letters at least before a switch, and checks the module", () => {
    expect(technicalCommand.safeParse({ action: "switchAll", module: "finance", off: true, reason: "ok" }).success).toBe(false);
    expect(technicalCommand.safeParse({ action: "switchAll", module: "home", off: true, reason: "Maintenance" }).success).toBe(false);
    expect(technicalCommand.safeParse({ action: "switchAll", module: "finance", off: true, reason: "Maintenance" }).success).toBe(true);
  });
  it("puts the four pages in the « Technique » group, each with its own address and words in three languages", () => {
    const tech = hubGroups.find((g) => g.id === "technical")!;
    expect(tech.items.map((i) => i.id)).toEqual(["health", "journal", "errors", "switches"]);
    for (const i of tech.items) expect(() => readFileSync(`src/app/[locale]${i.href}/page.tsx`, "utf8")).not.toThrow();
    for (const l of ["fr", "nl", "en"] as const) {
      expect(Object.keys(technicalCopy[l]).sort()).toEqual(Object.keys(technicalCopy.fr).sort());
      expect(JSON.stringify(technicalCopy[l])).not.toMatch(/[—–]/);
    }
  });
  it("records an unexpected error from failure() and from Next, without blocking the answer", () => {
    expect(readFileSync("src/lib/http.ts", "utf8")).toContain("noteError(");
    expect(readFileSync("src/instrumentation.ts", "utf8")).toContain("onRequestError");
  });
});
