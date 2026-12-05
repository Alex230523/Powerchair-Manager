import type { Pool } from "pg";
import { active, AccessError, type Principal } from "../access/service";
import { tutorialAudience, type TutorialCommand } from "./schema";

/**
 * Wave 17 (O1), widened on 05/12/2026: the welcome tour of the active
 * profile and whether it was seen, the page tours already seen by the
 * account, and whether the account asked for no tour at all.
 */
export async function tutorialView(db: Pool, p: Principal) {
  const c = await db.connect();
  try {
    const a = await active(c, p);
    const audience = tutorialAudience(a.role);
    const pages = (
      await c.query(
        "SELECT tour FROM user_page_tour WHERE user_id=$1 ORDER BY tour",
        [p.userId],
      )
    ).rows.map((r) => r.tour as string);
    const off = !!(
      await c.query(
        "SELECT tours_off FROM user_help_preference WHERE user_id=$1",
        [p.userId],
      )
    ).rows[0]?.tours_off;
    if (!audience) return { audience: null, seen: true, pages, off };
    const row = (
      await c.query(
        "SELECT tutorial_seen_at FROM user_tutorial WHERE user_id=$1 AND audience=$2",
        [p.userId, audience],
      )
    ).rows[0];
    return { audience, seen: !!row?.tutorial_seen_at, pages, off };
  } finally {
    c.release();
  }
}

export async function tutorialExecute(
  db: Pool,
  p: Principal,
  command: TutorialCommand,
) {
  const c = await db.connect();
  try {
    const a = await active(c, p);
    if (command.action === "pageSeen") {
      // Only the account's own row: a page tour carries nothing about the club.
      await c.query(
        "INSERT INTO user_page_tour(user_id,tour) VALUES($1,$2) ON CONFLICT (user_id,tour) DO UPDATE SET seen_at=now()",
        [p.userId, command.tour],
      );
      return { ok: true as const };
    }
    if (command.action === "toursOff") {
      await c.query(
        "INSERT INTO user_help_preference(user_id,tours_off) VALUES($1,$2) ON CONFLICT (user_id) DO UPDATE SET tours_off=EXCLUDED.tours_off, updated_at=now()",
        [p.userId, command.off],
      );
      return { ok: true as const };
    }
    const audience = tutorialAudience(a.role);
    if (!audience) throw new AccessError("NOT_FOUND", 404);
    await c.query(
      "INSERT INTO user_tutorial(user_id,audience,tutorial_seen_at) VALUES($1,$2,CASE WHEN $3 THEN now() END) ON CONFLICT(user_id,audience) DO UPDATE SET tutorial_seen_at=EXCLUDED.tutorial_seen_at",
      [p.userId, audience, command.action === "seen"],
    );
    return { ok: true as const, audience };
  } finally {
    c.release();
  }
}
