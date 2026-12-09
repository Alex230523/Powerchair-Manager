import type { Pool, PoolClient } from "pg";
import { z } from "zod";
import { account, active, audit, requirePermission, refuseSupport, AccessError, type Principal } from "../access/service";
import { permissions } from "../access/policy";
import { mfaSatisfied } from "../../lib/security-policy";
import { isOpenSport, openSportsFor, sportOf, sportOptionsOf } from "./catalogue";

/**
 * Multi-sport, step 6 (docs/MULTI-SPORT.md §5.1 bis and §7 bis): Settings ›
 * Club › « Votre sport ».
 *
 * - The president of a club without a federation changes its sport himself,
 *   as long as nothing was played in it: no match, no tournament, no
 *   classification. After that, only the platform's team can (hub). A club
 *   in a federation plays the federation's sport: no change here.
 * - The options « reprises du powerchair » of the sport (the doubt rule):
 *   off by default, switched on or off by the president. Powerchair football
 *   has none, so the block stays hidden for it.
 */
export const clubSportCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setSport"), sport: z.string().regex(/^[a-z][a-z_]{1,39}$/) }),
  z.object({ action: z.literal("setOptions"), options: z.array(z.string().regex(/^[a-z][a-z_]{1,39}$/)).max(40) }),
]);
export type ClubSportCommand = z.infer<typeof clubSportCommand>;

/** Something was played under the club's sport: changing it would mislabel it. */
async function hasPlayed(c: PoolClient, org: string) {
  const r = await c.query(
    `SELECT EXISTS(SELECT 1 FROM match m WHERE m.organization_id=$1)
         OR EXISTS(SELECT 1 FROM tournament t WHERE t.organization_id=$1)
         OR EXISTS(SELECT 1 FROM tournament_club t WHERE t.organization_id=$1)
         OR EXISTS(SELECT 1 FROM classification_history h WHERE h.organization_id=$1)
         OR EXISTS(SELECT 1 FROM player_sport_profile p WHERE p.organization_id=$1 AND p.classification NOT IN ('pending','not_classified')) AS played`,
    [org],
  );
  return !!r.rows[0].played;
}

type Org = { id: string; kind: string; sport: string; sport_options: string[]; federation_id: string | null; country_code: string | null };
async function orgOf(c: PoolClient, id: string, lock = false) {
  return (await c.query(`SELECT id,kind,sport,sport_options,federation_id,country_code FROM organization WHERE id=$1${lock ? " FOR UPDATE" : ""}`, [id])).rows[0] as Org;
}

export async function clubSportView(db: Pool, p: Principal) {
  const c = await db.connect();
  try {
    const a = await active(c, p);
    const user = await account(c, p);
    const o = await orgOf(c, a.organization_id);
    const canEdit = mfaSatisfied(!!user.twoFactorEnabled) && permissions(a.role, a.grants).includes("mandates.manage");
    const independent = o.kind === "club" && !o.federation_id;
    const played = independent ? await hasPlayed(c, o.id) : true;
    return {
      organization_id: o.id,
      sport: o.sport,
      canEdit,
      /** Why the sport cannot be changed here: null when it can. */
      locked: o.kind === "federation" ? ("hub" as const) : !independent ? ("federation" as const) : played ? ("played" as const) : null,
      choices: openSportsFor(o.country_code),
      offered: [...sportOf(o.sport).doubtOptions],
      options: sportOptionsOf(o.sport, o.sport_options ?? []),
    };
  } finally {
    c.release();
  }
}

export async function clubSportExecute(db: Pool, p: Principal, command: ClubSportCommand, expected: string) {
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    const a = await active(c, p);
    if (a.organization_id !== expected) throw new AccessError("CONTEXT_CHANGED", 409);
    const user = await account(c, p);
    requirePermission(a.role, a.grants, "mandates.manage", mfaSatisfied(!!user.twoFactorEnabled));
    const o = await orgOf(c, a.organization_id, true);
    if (command.action === "setSport") {
      if (o.kind !== "club" || o.federation_id) throw new AccessError("SPORT_FROM_FEDERATION", 409);
      if (!isOpenSport(command.sport, o.country_code)) throw new AccessError("SPORT_NOT_OPEN", 400);
      if (command.sport !== o.sport) {
        // The presidency's own decision: a support access never makes it.
        await refuseSupport(c, a.id);
        if (await hasPlayed(c, o.id)) throw new AccessError("SPORT_LOCKED", 409);
        // The options belong to the old sport: they start again empty.
        await c.query("UPDATE organization SET sport=$2,sport_options='{}' WHERE id=$1", [o.id, command.sport]);
        await audit(c, o.id, p.userId, "organization.sport_changed", o.id, { from: o.sport, to: command.sport });
      }
    } else {
      const options = sportOptionsOf(o.sport, command.options);
      if (options.length !== new Set(command.options).size) throw new AccessError("INVALID_INPUT", 400);
      await c.query("UPDATE organization SET sport_options=$2 WHERE id=$1", [o.id, options]);
      await audit(c, o.id, p.userId, "organization.sport_options", o.id, { options });
    }
    await c.query("COMMIT");
    return { ok: true as const };
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
