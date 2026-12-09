import type { PoolClient, Pool } from "pg";
import { sportOf, type SportCode } from "./catalogue";

/** The sport an organization plays (docs/MULTI-SPORT.md §4.1); the default for an unknown id. */
export async function organizationSport(c: PoolClient | Pool, organizationId: string): Promise<SportCode> {
  const r = (await c.query("SELECT sport FROM organization WHERE id=$1", [organizationId])).rows[0] as { sport: string } | undefined;
  return sportOf(r?.sport).code;
}
