/**
 * The club's own colour (design overhaul, step 3, docs/DESIGN.md): any
 * colour the club picks, and what the screens need around it. Pure: the
 * server uses it to write the first paint, the settings to preview a choice.
 *
 * The colour marks identity only (active menu entry, monogram, the match
 * block): buttons stay in ink. Text laid on it is black or white, whichever
 * reads best on both ends of its gradient; when neither reaches 4.5:1 the
 * colour is nudged darker or lighter until one does (Alex, 06/12/2026: an
 * illegible colour is adjusted, never refused).
 */
export const ACCENT_PATTERN = /^#[0-9a-f]{6}$/;
const WHITE = "#ffffff";
const INK = "#16181b";
const DARK_SURFACE = "#1a1b1f";
/** The gradient's dark end: the club's colour at 80 % of its light. */
const DEEP = 0.8;
const AA = 4.5;

/** Ready-made colours of the settings, the four former palettes among them. */
export const accentPresets = [
  { id: "orange", hex: "#e8631a" },
  { id: "red", hex: "#c62828" },
  { id: "bordeaux", hex: "#592b41" },
  { id: "purple", hex: "#5b3e9e" },
  { id: "night", hex: "#213c60" },
  { id: "blue", hex: "#1f5fbf" },
  { id: "teal", hex: "#00796b" },
  { id: "green", hex: "#2e7d32" },
  { id: "yellow", hex: "#f2c200" },
  { id: "brown", hex: "#4d3828" },
] as const;

/** "#ABC", "abc", " #AABBCC " → "#aabbcc"; anything else → null. */
export function normalizeAccent(value: string | null | undefined): string | null {
  if (!value) return null;
  let v = value.trim().toLowerCase();
  if (!v.startsWith("#")) v = "#" + v;
  if (/^#[0-9a-f]{3}$/.test(v)) v = "#" + [...v.slice(1)].map((c) => c + c).join("");
  return ACCENT_PATTERN.test(v) ? v : null;
}

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hex = (c: Rgb) => "#" + c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("");
const scale = (c: Rgb, f: number): Rgb => c.map((x) => x * f) as Rgb;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => a.map((x, i) => x + (b[i] - x) * t) as Rgb;
function luminance(c: Rgb) {
  const [r, g, b] = c.map((x) => {
    const s = Math.round(x) / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio of two colours. */
export function contrast(a: string, b: string) {
  const x = luminance(rgb(a)),
    y = luminance(rgb(b));
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
/** The worse of the two ends of the gradient, for one text colour. */
const onBoth = (text: string, c: Rgb) => Math.min(contrast(text, hex(c)), contrast(text, hex(scale(c, DEEP))));

export type AccentTokens = {
  /** The colour the club chose. */
  chosen: string;
  /** The colour used: the chosen one, or nudged when no text could be read on it. */
  club: string;
  deep: string;
  /** Text on the colour: white or ink. */
  on: string;
  softLight: string;
  softDark: string;
  /** The colour as text on a light or dark page, at 4.5:1 at least. */
  inkLight: string;
  inkDark: string;
  adjusted: boolean;
};

export function accentTokens(chosen: string): AccentTokens {
  const base = rgb(chosen);
  let club = base;
  let on = onBoth(WHITE, base) >= onBoth(INK, base) ? WHITE : INK;
  let adjusted = false;
  if (onBoth(on, base) < AA) {
    // The smaller of the two nudges: darker under white text, or lighter under ink.
    let dark = 0,
      light = 0;
    while (dark < 40 && onBoth(WHITE, scale(base, 0.95 ** dark)) < AA) dark++;
    while (light < 40 && onBoth(INK, mix(base, rgb(WHITE), light * 0.04)) < AA) light++;
    if (dark <= light) {
      club = scale(base, 0.95 ** dark);
      on = WHITE;
    } else {
      club = mix(base, rgb(WHITE), light * 0.04);
      on = INK;
    }
    adjusted = true;
  }
  const softLight = mix(club, rgb(WHITE), 0.88);
  const softDark = mix(club, rgb(DARK_SURFACE), 0.78);
  let inkLight = club;
  for (let i = 0; i < 40 && (contrast(hex(inkLight), WHITE) < AA || contrast(hex(inkLight), hex(softLight)) < AA); i++) inkLight = scale(inkLight, 0.92);
  let inkDark = club;
  for (let i = 0; i < 40 && (contrast(hex(inkDark), DARK_SURFACE) < AA || contrast(hex(inkDark), hex(softDark)) < AA); i++) inkDark = mix(inkDark, rgb(WHITE), 0.12);
  return {
    chosen,
    club: hex(club),
    deep: hex(scale(club, DEEP)),
    on,
    softLight: hex(softLight),
    softDark: hex(softDark),
    inkLight: hex(inkLight),
    inkDark: hex(inkDark),
    adjusted,
  };
}

/** The custom properties of a colour, for a style property or the page's style block. */
export function accentProperties(t: AccentTokens, scheme: "light" | "dark" | "both" = "both"): Record<string, string> {
  const pick = (light: string, dark: string) => (scheme === "light" ? light : scheme === "dark" ? dark : `light-dark(${light}, ${dark})`);
  return {
    "--club": t.club,
    "--club-deep": t.deep,
    "--on-club": t.on,
    "--club-soft": pick(t.softLight, t.softDark),
    "--club-ink": pick(t.inkLight, t.inkDark),
  };
}

/**
 * The page's style block, built only from codes this module computed (never
 * from text someone typed): a light-theme fallback first, then both themes
 * where the browser knows light-dark().
 */
export function accentCss(chosen: string): string {
  const color = normalizeAccent(chosen);
  if (!color) return "";
  const t = accentTokens(color);
  const block = (p: Record<string, string>) =>
    "html[data-club]{" +
    Object.entries(p)
      .map(([k, v]) => `${k}:${v}`)
      .join(";") +
    "}";
  return block(accentProperties(t, "light")) + `@supports (color: light-dark(#000, #fff)){${block(accentProperties(t))}}`;
}
