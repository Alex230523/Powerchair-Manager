import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { account, active, type Principal } from "../access/service";
import { allEntries, badgeRoutes, concerns, entriesOfRoute, mergeEntries, newsRoleOf, popupEntry, releaseEntry, type NewsEntry, type ReleaseTexts } from "./schema";

/** Hub, step 9: the published entries written from the hub join the files'. */
async function entries(c: PoolClient) {
  const rows = (await c.query("SELECT id,to_char(day,'YYYY-MM-DD') AS day,roles,link,texts FROM hub_release WHERE published_at IS NOT NULL AND withdrawn_at IS NULL")).rows as { id: string; day: string; roles: string[]; link: string; texts: ReleaseTexts }[];
  return mergeEntries(allEntries(), rows.map(releaseEntry).filter((e): e is NewsEntry => !!e));
}

/** 20: the « Nouveautés » of a person: filtered by the role of the profile in use, read or not, the menu's badges and the one window. */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(new Date());
export async function newsView(db: Pool, p: Principal, all = false, day = today()) {
  const c = await db.connect();
  try {
    await account(c, p);
    let kind: string | null = null,
      role: string | null = null;
    try {
      const a = await active(c, p);
      kind = a.kind;
      role = a.role;
    } catch {
      /* No profile chosen yet: the entries for everyone. */
    }
    const r = newsRoleOf(kind, role);
    const read = new Set((await c.query("SELECT entry_id FROM user_news_read WHERE user_id=$1", [p.userId])).rows.map((x) => x.entry_id as string));
    const off = !!(await c.query("SELECT popup_off FROM user_news_setting WHERE user_id=$1", [p.userId])).rows[0]?.popup_off;
    const list = await entries(c);
    return {
      role: r,
      today: day,
      popupOff: off,
      entries: list.filter((e) => all || concerns(e, r)).map((e) => ({ ...e, read: read.has(e.id) })),
      badges: badgeRoutes(list, r, read, day),
      popup: popupEntry(list, r, read, day, off),
    };
  } finally {
    c.release();
  }
}
export const newsCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("read"), ids: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/)).min(1).max(200) }),
  z.object({ action: z.literal("popup"), off: z.boolean() }),
  // The page of a « Nouveau » badge was opened.
  z.object({ action: z.literal("seen"), route: z.string().regex(/^\/[a-z0-9/-]*$/).max(80) }),
]);
export async function newsExecute(db: Pool, p: Principal, raw: z.input<typeof newsCommand>) {
  const cmd = newsCommand.parse(raw);
  const c = await db.connect();
  try {
    await account(c, p);
    if (cmd.action === "read" || cmd.action === "seen") {
      const list = await entries(c);
      const known = new Set(list.map((e) => e.id));
      let ids: string[];
      if (cmd.action === "read") ids = cmd.ids.filter((id) => known.has(id));
      else {
        let kind: string | null = null,
          role: string | null = null;
        try {
          const a = await active(c, p);
          kind = a.kind;
          role = a.role;
        } catch {
          /* No profile chosen yet. */
        }
        ids = entriesOfRoute(list, newsRoleOf(kind, role), cmd.route);
      }
      if (ids.length) await c.query("INSERT INTO user_news_read(user_id,entry_id) SELECT $1,unnest($2::text[]) ON CONFLICT DO NOTHING", [p.userId, ids]);
      return { read: ids.length };
    }
    await c.query("INSERT INTO user_news_setting(user_id,popup_off) VALUES($1,$2) ON CONFLICT (user_id) DO UPDATE SET popup_off=EXCLUDED.popup_off,updated_at=now()", [p.userId, cmd.off]);
    return { off: cmd.off };
  } finally {
    c.release();
  }
}
