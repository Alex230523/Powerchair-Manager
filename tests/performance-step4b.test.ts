import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { landing } from "../src/components/menu";

/** Performance, step 4 bis (09/12/2026, docs/PERFORMANCE.md). */
describe("screens without a cascade", () => {
  it("links a menu entry straight to the page its route redirects to", () => {
    expect(landing("/statistics")).toBe("/statistics/club");
    expect(landing("/teams")).toBe("/teams");
    expect(
      readFileSync("src/app/[locale]/statistics/page.tsx", "utf8"),
    ).toContain("/statistics/club");
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell.match(/landing\((route|i\.route)\)/g)?.length).toBe(2);
  });
  it("no other route of the menu only redirects", () => {
    const menu = readFileSync("src/components/menu.ts", "utf8");
    const routes = [
      ...new Set([...menu.matchAll(/item\("(\/[a-z/-]+)"/g)].map((m) => m[1])),
    ];
    const redirecting = routes.filter((r) => {
      const page = `src/app/[locale]${r}/page.tsx`;
      return (
        existsSync(page) &&
        /\bredirect\(/.test(readFileSync(page, "utf8")) &&
        !/export default[\s\S]*return\s*\(/.test(readFileSync(page, "utf8"))
      );
    });
    expect(redirecting.filter((r) => landing(r) === r)).toEqual([]);
    expect(readdirSync("src/app/[locale]/statistics")).toContain("club");
  });
  it("asks the settings' three reads together when the menu already knows it is a club", () => {
    const settings = readFileSync("src/components/settings.tsx", "utf8");
    expect(settings).toContain('peekShared("/api/workspace?brief=1"');
    expect(settings).toContain(
      'if (wv.selected?.kind !== "club") return [wv, null, null];',
    );
  });
});
