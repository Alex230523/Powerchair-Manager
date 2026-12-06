import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { logoMark } from "../src/components/icons";

// Le logo Parasport Manager (docs/LOGO.md) : les fichiers servis et le symbole
// de la barre latérale doivent rester le même dessin.
const png = (path: string) => {
  const b = readFileSync(path);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

describe("logo Parasport Manager", () => {
  it("draws the same ring and dot in the favicon and in the sidebar mark", () => {
    const icon = readFileSync("public/icon.svg", "utf8");
    expect(icon).toContain(`d="${logoMark.ring}"`);
    expect(icon).toContain(
      `cx="${logoMark.dot.cx.toFixed(2)}" cy="${logoMark.dot.cy.toFixed(2)}" r="${logoMark.dot.r}"`,
    );
    expect(readFileSync("docs/logo/symbole-clair.svg", "utf8")).toContain(
      `d="${logoMark.ring}"`,
    );
  });
  it("follows the system theme in the favicon", () => {
    expect(readFileSync("public/icon.svg", "utf8")).toMatch(
      /prefers-color-scheme:\s*dark/,
    );
  });
  it("keeps no trace of the former PCM logo in what is served", () => {
    for (const f of [
      "public/icon.svg",
      "public/icon-maskable.svg",
      "src/components/icons.tsx",
    ]) {
      expect(readFileSync(f, "utf8"), f).not.toMatch(/#fa6f1d|M1\.8 249\.5/i);
    }
  });
  it("serves the application icons at the sizes the manifest announces", () => {
    expect(png("public/icon-192.png")).toEqual({ width: 192, height: 192 });
    expect(png("public/icon-512.png")).toEqual({ width: 512, height: 512 });
    expect(png("public/icon-maskable-512.png")).toEqual({
      width: 512,
      height: 512,
    });
    expect(png("public/apple-touch-icon.png")).toEqual({
      width: 180,
      height: 180,
    });
  });
});
