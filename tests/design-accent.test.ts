import { describe, it, expect } from "vitest";
import { accentCss, accentPresets, accentTokens, contrast, normalizeAccent } from "../src/lib/accent";

/** Design overhaul, step 3 (docs/DESIGN.md): the club's own colour and what is computed around it. */
describe("club colour", () => {
  it("reads a colour code strictly", () => {
    expect(normalizeAccent("#E8631A")).toBe("#e8631a");
    expect(normalizeAccent(" e8631a ")).toBe("#e8631a");
    expect(normalizeAccent("#abc")).toBe("#aabbcc");
    for (const bad of ["", null, undefined, "red", "#12345", "#gggggg", "url(x)", "#e8631a;color:red"]) expect(normalizeAccent(bad), String(bad)).toBeNull();
  });

  it("keeps text readable on both ends of the gradient, whatever the colour", () => {
    const samples = [...accentPresets.map((p) => p.hex), "#ffffff", "#000000", "#7fffd4", "#00a3a3", "#2e9e4f", "#ff00ff", "#808080", "#e8631a"];
    for (const c of samples) {
      const t = accentTokens(c);
      expect(Math.min(contrast(t.on, t.club), contrast(t.on, t.deep)), c).toBeGreaterThanOrEqual(4.5);
      // The colour as text: 4.5:1 on the page and on its own pale background, in both themes.
      expect(contrast(t.inkLight, "#ffffff"), c).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.inkLight, t.softLight), c).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.inkDark, "#1a1b1f"), c).toBeGreaterThanOrEqual(4.5);
      expect(contrast(t.inkDark, t.softDark), c).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("adjusts an illegible colour a little instead of refusing it (Alex, 06/12/2026)", () => {
    const readable = accentTokens("#213c60");
    expect(readable.adjusted).toBe(false);
    expect(readable.club).toBe("#213c60");
    const orange = accentTokens("#e8631a");
    expect(orange.adjusted).toBe(true);
    expect(orange.chosen).toBe("#e8631a");
    expect(orange.club).not.toBe("#e8631a");
  });

  it("writes a style block from computed codes only", () => {
    expect(accentCss("not a colour")).toBe("");
    const css = accentCss("#213c60");
    expect(css).toContain("html[data-club]{--club:#213c60;");
    expect(css).toContain("@supports (color: light-dark(#000, #fff))");
    expect(css).toMatch(/--club-soft:light-dark\(#[0-9a-f]{6}, #[0-9a-f]{6}\)/);
  });
});
