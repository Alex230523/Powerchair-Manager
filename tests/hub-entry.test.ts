import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { accessCopy } from "../src/components/access-copy";
import { homeCopy } from "../src/components/console/home-copy";

/** Hub (09/12/2026): the managers' door on the login screen and « Visiter la démo ». */
describe("hub entry", () => {
  it("names the door and the demo visit in three languages", () => {
    for (const l of ["fr", "nl", "en"] as const) {
      expect(accessCopy[l].hubEntry).toBeTruthy();
      expect(accessCopy[l].hubNext).toBeTruthy();
      expect(accessCopy[l].hubOpen).toBeTruthy();
      expect(homeCopy[l].demo.visit).toContain("{name}");
    }
  });
  it("visits the demo read only, through the usual support access", () => {
    const src = readFileSync("src/components/console/demo-visit.tsx", "utf8");
    expect(src).toContain('action: "borrow"');
    expect(src).toContain("write: false");
    expect(readFileSync("src/domains/console/home.ts", "utf8")).toContain("WHERE is_demo");
  });
});
