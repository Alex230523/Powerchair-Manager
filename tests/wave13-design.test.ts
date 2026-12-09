import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";

/** Wave 13, foundations: the tokens of the new design system, written once for both themes. */
const css = readFileSync("src/app/globals.css", "utf8");
const root = css.slice(
  css.indexOf(":root"),
  css.indexOf("/* ---------- Base ---------- */"),
);

describe("design tokens", () => {
  it.each([
    "--primary",
    "--primary-hover",
    "--on-primary",
    "--heading",
    "--text",
    "--muted",
    "--background",
    "--surface",
    "--surface-soft",
    "--accent-soft",
    "--border",
    "--border-strong",
    "--grid-line",
    "--focus",
    "--success",
    "--success-soft",
    "--success-ink",
    "--warning",
    "--warning-soft",
    "--warning-ink",
    "--danger",
    "--danger-soft",
    "--danger-ink",
    "--info",
    "--info-soft",
    "--info-ink",
    "--chart-1",
    "--chart-8",
    "--radius-xs",
    "--radius-sm",
    "--radius-md",
    "--radius-card",
    "--radius-pill",
    "--shadow-card",
    "--shadow-hover",
    "--shadow-pop",
    "--space-1",
    "--space-12",
    "--text-xs",
    "--text-2xl",
    "--sidebar-width",
    "--topbar-height",
    "--content-padding",
    "--card-padding",
    "--card-gap",
    "--transition",
    "--font-ui",
    "--font-display",
    "--logo-accent",
  ])("defines %s", (token) => {
    expect(root).toMatch(new RegExp(`${token}:`));
  });
  it("writes each colour once for both themes, with light-dark()", () => {
    expect(root).toMatch(/--primary: light-dark\(#16181b, #ecedef\)/);
    expect(root).toMatch(/--background: light-dark\(#f1f3f5, #0f1012\)/);
    // The two theme switches only flip color-scheme: no second copy of the palette.
    expect(css.match(/prefers-color-scheme: dark/g)?.length).toBe(1);
    expect(css.match(/:root\[data-theme="dark"\]/g)?.length).toBe(1);
  });
  it("has no alias of the former names any more (prompt 2.9)", () => {
    for (const old of [
      "--ink",
      "--line",
      "--line-strong",
      "--bg",
      "--surface-2",
      "--surface-3",
      "--accent",
      "--accent-hover",
      "--accent-solid",
      "--accent-ink",
      "--on-accent",
      "--brand-500",
      "--radius",
      "--radius-lg",
      "--shadow-sm",
      "--shadow",
      "--font",
    ]) {
      expect(css, old).not.toMatch(new RegExp(`${old}:\\s`));
      expect(css, old).not.toMatch(new RegExp(`var\\(${old}[,)]`));
    }
  });
  it("has no orange left: the logo now carries the platform colour (docs/LOGO.md)", () => {
    const oranges = css
      .split("\n")
      .filter((l) =>
        /#f97316|#fb923c|#fa6f1d|#c2410c|#ea580c|249 115 22|251 146 60/i.test(
          l,
        ),
      );
    expect(oranges).toEqual([]);
    expect(css).toContain("--logo-accent: #12a08c;");
    expect(readFileSync("src/components/icons.tsx", "utf8")).not.toContain(
      "#fa6f1d",
    );
    expect(readFileSync("src/components/icons.tsx", "utf8")).toContain(
      "var(--logo-accent",
    );
  });
  it("sets the text scale with nothing below 12 px", () => {
    // In rem since wave 15 (C4), 1rem = 16px at the normal text size.
    const sizes = [...root.matchAll(/--text-[a-z0-9]+: ([\d.]+)rem/g)].map(
      (m) => Number(m[1]) * 16,
    );
    expect(sizes.length).toBe(7);
    expect(Math.min(...sizes)).toBe(12);
    expect(root).toMatch(/--text-base: 0\.875rem/);
  });
  it("sets h1 and h2 in the display token, h3 in the text token, and drops the bar before card titles", () => {
    expect(css).toMatch(
      /h1 \{[^}]*font-family: var\(--font-display\)[^}]*font-size: var\(--text-2xl\)[^}]*font-weight: 600/s,
    );
    expect(css).toMatch(
      /h2 \{[^}]*font-family: var\(--font-display\)[^}]*font-size: var\(--text-lg\)/s,
    );
    expect(css).toMatch(
      /h3 \{[^}]*font-family: var\(--font-ui\)[^}]*font-size: var\(--text-md\)[^}]*font-weight: 600/s,
    );
    expect(css).not.toContain(".panel > h2::before");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
  it("serves the fonts itself", () => {
    const fonts = readFileSync("src/app/fonts.ts", "utf8");
    // The files are in the repository: the build asks nothing of Google either.
    expect(fonts).toContain('from "next/font/local"');
    expect(fonts).not.toContain("next/font/google");
    for (const file of fonts.match(/\.\/fonts\/[a-z0-9-]+\.woff2/g) ?? [])
      expect(existsSync("src/app/" + file.slice(2))).toBe(true);
    expect(fonts).toContain('variable: "--font-lexend"');
    expect(css).not.toMatch(/fonts\.googleapis\.com|@import/);
    for (const layout of [
      "src/app/[locale]/layout.tsx",
      "src/app/(entry)/layout.tsx",
    ])
      expect(readFileSync(layout, "utf8")).toContain("className={fontClass}");
  });
  it("uses Lexend everywhere and never asks for more than the 600 it loads (design refresh, docs/DESIGN.md)", () => {
    expect(root).toMatch(/--font-ui: var\(--font-lexend\)/);
    expect(root).toMatch(/--font-display: var\(--font-lexend\)/);
    const weights = [...css.matchAll(/font-weight: (\d+)/g)].map((m) =>
      Number(m[1]),
    );
    expect(Math.max(...weights)).toBe(600);
    expect(css).not.toMatch(/font-weight: (bold|bolder)/);
    expect(css).toMatch(/strong \{[^}]*font-weight: 600/s);
  });
  it("keeps one tight type scale: 12, 13, 14, 16, 18, 20 and 26 px (design refresh, docs/DESIGN.md)", () => {
    const scale = Object.fromEntries([...root.matchAll(/--text-([a-z0-9]+): ([0-9.]+)rem;/g)].map((m) => [m[1], Number(m[2]) * 16]));
    expect(scale).toEqual({ xs: 12, sm: 13, base: 14, md: 16, lg: 18, xl: 20, "2xl": 26 });
    // Fields write at the body size and weight, never at their label's.
    expect(css).toMatch(/input,\nselect,\ntextarea \{\n  font: inherit;[^}]*font-size: var\(--text-base\);[^}]*font-weight: 400;/s);
    expect(css).toMatch(/label \{[^}]*font-weight: 500;/s);
    // 06/12/2026: a merge once dropped a closing brace at the end of pages.css, and every rule after it fell into the one above.
    for (const file of ["src/app/globals.css", "src/app/pages.css"]) {
      let depth = 0;
      for (const c of readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "")) {
        depth += c === "{" ? 1 : c === "}" ? -1 : 0;
        expect(depth, file).toBeGreaterThanOrEqual(0);
      }
      expect(depth, file).toBe(0);
    }
    // Buttons have one size: no list or row shrinks them below 13 px.
    expect(css).not.toMatch(/\.(row-actions|player-directory) \.button \{[^}]*--text-xs/s);
  });
});
