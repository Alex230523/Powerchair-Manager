import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { tints } from "../src/domains/club/appearance";
import { appearanceCopy } from "../src/components/appearance-copy";

/** Prompt 2.9, then the design overhaul: the club colour and tint, and the clean-up of the former names. */
const css = readFileSync("src/app/globals.css", "utf8");
describe("club colour (the fixed palettes are gone, design overhaul step 5)", () => {
  it("keeps no fixed palette, and the tint follows the club's colour", () => {
    expect(css).not.toContain("[data-palette=");
    expect(readFileSync("src/app/[locale]/layout.tsx", "utf8")).not.toContain("data-palette");
    expect(css).toContain("color-mix(in srgb, var(--club, var(--primary)) 4%");
    const sql = readFileSync("db/migrations/0041_club_palette.sql", "utf8");
    expect(sql).toContain(tints.map((p) => `'${p}'`).join(","));
  });
  it("has its texts in three languages, without dashes", () => {
    expect(Object.keys(appearanceCopy.nl)).toEqual(Object.keys(appearanceCopy.fr));
    expect(Object.keys(appearanceCopy.en)).toEqual(Object.keys(appearanceCopy.fr));
    expect(JSON.stringify(appearanceCopy)).not.toMatch(/[–—]/);
  });
  it("is set on <html> by the server before the first paint", () => {
    const layout = readFileSync("src/app/[locale]/layout.tsx", "utf8");
    expect(layout).toContain("data-club=");
    expect(layout).toContain("<style nonce={nonce}>{clubCss}</style>");
    expect(layout).toContain("generateViewport");
    for (const page of ["src/app/[locale]/inscription/[id]/page.tsx", "src/app/[locale]/cagnotte/[token]/page.tsx"]) expect(readFileSync(page, "utf8")).toContain("<ClubPalette");
  });
});

describe("clean-up", () => {
  it("writes no colour outside the tokens, the tints and the print block", () => {
    const outside = css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/:root\s*\{[\s\S]*?\n\}/g, "")
      .replace(/@supports \(color: light-dark[\s\S]*?\n\}/g, "")
      .replace(/\[data-(palette|tint)="[a-z]+"\]\s*\{[\s\S]*?\n\}/g, "");
    const colours = outside.split("\n").filter((l) => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(l) && !/^\s*--/.test(l));
    expect(colours).toEqual([]);
  });
  it("keeps the font sizes on the scale", () => {
    expect(css).not.toMatch(/font-size: [0-9.]+(px|rem);/);
  });
});
