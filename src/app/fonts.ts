import localFont from "next/font/local";

/**
 * The typeface of the interface (design refresh, December 2026): Lexend,
 * chosen for its readability, in 400, 500 and 600 only. Nothing is set
 * heavier than 600: Alex found the former bold too heavy (docs/DESIGN.md).
 * Served by the site itself (no request to Google, neither at run time nor at
 * build time: offline mode, GDPR, and a build that does not depend on the
 * font server). Files: the « latin » subset of Fontsource (SIL Open Font
 * License, see fonts/OFL-lexend.txt); a rarer letter falls back to the system
 * font. The layouts put the variable on <html>; globals.css reads it in
 * --font-ui and --font-display.
 */
export const lexend = localFont({
  src: [
    {
      path: "./fonts/lexend-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/lexend-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/lexend-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  display: "swap",
  variable: "--font-lexend",
});
export const fontClass = lexend.variable;
