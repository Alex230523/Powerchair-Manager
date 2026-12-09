import "server-only";
import { headers } from "next/headers";
import { getAuth } from "./auth-server";
import { getDb } from "./db";
import { accentTokens, normalizeAccent } from "./accent";

/**
 * The club's palette and tint (prompt 2.9), read on the server so the first
 * paint already has them: from the session's active club for the app, from
 * the form or the pot for the public pages. Any failure falls back to the
 * neutral default, never to an error page. Since the design overhaul (step 3)
 * the colour is the free `accent` of the club or federation; the fixed
 * palette is read but no longer applied, until it goes (step 5).
 */
export type Appearance = { palette: "night" | "bordeaux" | "aubergine" | "brown"; tint: "neutral" | "light" | "strong"; accent: string | null };
export const defaultAppearance: Appearance = { palette: "night", tint: "light", accent: null };
/** The primary colour of each palette (light theme), for the browser's theme-color. */
export const paletteColor: Record<Appearance["palette"], string> = { night: "#16181b", bordeaux: "#592b41", aubergine: "#40345e", brown: "#4d3828" };
/** The browser's bar (design overhaul, step 3): the club's colour as used on screen, the ink without one. */
export const themeColor = (a: Appearance) => (a.accent ? accentTokens(a.accent).club : "#16181b");

const read = (row: { theme_palette?: string; theme_tint?: string; theme_accent?: string | null } | undefined): Appearance =>
  row
    ? { palette: (row.theme_palette ?? "night") as Appearance["palette"], tint: (row.theme_tint ?? "light") as Appearance["tint"], accent: normalizeAccent(row.theme_accent) }
    : defaultAppearance;

export async function sessionAppearance(): Promise<Appearance> {
  return (await sessionShell()).appearance;
}

/**
 * Appearance and whether someone is signed in (wave 16, I1): a visitor gets
 * the page without any menu from the first paint.
 */
export async function sessionShell(): Promise<{ appearance: Appearance; signedIn: boolean }> {
  try {
    const session = await getAuth().api.getSession({ headers: await headers() });
    if (!session) return { appearance: defaultAppearance, signedIn: false };
    return { signedIn: true, appearance: await clubAppearance(session.session.id, session.user.id) };
  } catch {
    return { appearance: defaultAppearance, signedIn: false };
  }
}
async function clubAppearance(sessionId: string, userId: string): Promise<Appearance> {
  try {
    return read(
      (
        await getDb().query(
          "SELECT o.theme_palette,o.theme_tint,o.theme_accent FROM active_context c JOIN organization o ON o.id=c.organization_id WHERE c.session_id=$1 AND c.user_id=$2 AND o.kind IN ('club','federation')",
          [sessionId, userId],
        )
      ).rows[0],
    );
  } catch {
    return defaultAppearance;
  }
}

/** Public registration form or fundraising pot: the club that owns it. */
export async function publicAppearance(kind: "form" | "pot", key: string): Promise<Appearance> {
  try {
    const sql =
      kind === "form"
        ? "SELECT o.theme_palette,o.theme_tint,o.theme_accent FROM registration_form f JOIN organization o ON o.id=f.organization_id WHERE f.id::text=$1"
        : "SELECT o.theme_palette,o.theme_tint,o.theme_accent FROM fundraising_pot p JOIN organization o ON o.id=p.organization_id WHERE p.public_token=$1";
    return read((await getDb().query(sql, [key])).rows[0]);
  } catch {
    return defaultAppearance;
  }
}
