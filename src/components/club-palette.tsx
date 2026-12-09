import type { Appearance } from "@/lib/appearance";
import { accentCss } from "@/lib/accent";
import { scriptNonce } from "@/lib/nonce";

/**
 * Applies a club's colour and tint before the page paints (public pages,
 * prompt 2.9, design overhaul step 3): a tiny inline script at the top of the
 * page, as for the theme, and the colour's style block. The values come from
 * the database through a closed list or a strict colour code, never from the
 * address. Both carry the nonce of the page (src/proxy.ts).
 */
export async function ClubPalette({ appearance }: { appearance: Appearance }) {
  const tint = ["neutral", "light", "strong"].includes(appearance.tint) ? appearance.tint : "light";
  const css = appearance.accent ? accentCss(appearance.accent) : "";
  const script = `(function(d){delete d.palette;${css ? 'd.club=""' : "delete d.club"};${tint === "light" ? "delete d.tint" : `d.tint="${tint}"`}})(document.documentElement.dataset)`;
  const nonce = await scriptNonce();
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: script }} />
      {css && <style nonce={nonce}>{css}</style>}
    </>
  );
}
