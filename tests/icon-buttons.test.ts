import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * 06/12/2026 (aide intégrée, étape 2): a button that shows only an icon must
 * have a name, or a screen reader says « button » and nothing else, and the
 * bubble of IconTooltips has nothing to show. axe sees it on the pages the
 * audits open; this reads every component, so a dialog or a rare state is
 * covered too.
 */
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : p.endsWith(".tsx") ? [p] : [];
  });

/** `<button …>` or `<Button …>` whose only child is an `<Icon …/>`. */
const iconOnly =
  /<(button|Button)\b((?:[^>"'{}]|"[^"]*"|'[^']*'|\{(?:[^{}]|\{[^{}]*\})*\})*)>\s*<Icon\b[^>]*\/>\s*<\/\1>/g;

describe("icon-only buttons", () => {
  it("all have a name (aria-label or aria-labelledby)", () => {
    const missing: string[] = [];
    for (const file of [...files("src/components"), ...files("src/app")]) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(iconOnly))
        if (!/\baria-label(ledby)?=/.test(m[2]))
          missing.push(`${file}:${src.slice(0, m.index).split("\n").length}`);
    }
    expect(missing, "give these buttons an aria-label").toEqual([]);
  });
  it("recognises an icon-only button, named or not", () => {
    const named = `<button type="button" aria-label={t.close} onClick={() => close()}>\n  <Icon name="close" size={16} />\n</button>`;
    const bare = `<Button variant="ghost" onClick={() => setOpen((v) => !v)}><Icon name="more" /></Button>`;
    const texted = `<button type="button"><Icon name="plus" /> {t.add}</button>`;
    expect(
      [...named.matchAll(iconOnly)].map((m) => /aria-label/.test(m[2])),
    ).toEqual([true]);
    expect(
      [...bare.matchAll(iconOnly)].map((m) => /aria-label/.test(m[2])),
    ).toEqual([false]);
    expect([...texted.matchAll(iconOnly)]).toEqual([]);
  });
});
