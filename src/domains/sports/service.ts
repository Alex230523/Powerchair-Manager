import type { PoolClient, Pool } from "pg";
import { liveEventsOf, sportOf, type SportCode } from "./catalogue";

/** The sport an organization plays (docs/MULTI-SPORT.md §4.1); the default for an unknown id. */
export async function organizationSport(c: PoolClient | Pool, organizationId: string): Promise<SportCode> {
  const r = (await c.query("SELECT sport FROM organization WHERE id=$1", [organizationId])).rows[0] as { sport: string } | undefined;
  return sportOf(r?.sport).code;
}

/** Step 8: the live events an organization records (its sport, plus the options it switched on). */
export async function organizationLiveEvents(c: PoolClient | Pool, organizationId: string): Promise<readonly string[]> {
  const r = (await c.query("SELECT sport,sport_options FROM organization WHERE id=$1", [organizationId])).rows[0] as { sport: string; sport_options: string[] | null } | undefined;
  return liveEventsOf(r?.sport, r?.sport_options ?? []);
}
