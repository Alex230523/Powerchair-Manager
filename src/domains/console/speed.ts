import { Client, type Pool } from "pg";
import type { Principal } from "../access/service";
import { databaseUrl, poolSettings } from "../../lib/env";
import { instance, quantiles } from "../../lib/request-timing";
import { operatorScope } from "./service";

/**
 * Performance (13/12/2026, docs/PERFORMANCE.md §« Mesurer en ligne »): the
 * « Vitesse » card of « Erreurs et mails ». Where the site runs and where its
 * database is, what one query costs now (an open connection, then a new one),
 * and what the reads of the last 24 hours cost, route by route. It answers the
 * question no workstation can: where do the seconds go online?
 */
export async function consoleSpeed(db: Pool, p: Principal) {
  const read = await operatorScope(
    db,
    p,
    async (c) => {
      const routes = (
        await c.query(
          `SELECT route,count(*)::int AS reads,
                  percentile_disc(0.5) WITHIN GROUP (ORDER BY total_ms) AS total,
                  percentile_disc(0.9) WITHIN GROUP (ORDER BY total_ms) AS total_p90,
                  percentile_disc(0.5) WITHIN GROUP (ORDER BY db_ms) AS db,
                  percentile_disc(0.5) WITHIN GROUP (ORDER BY queries) AS queries,
                  count(*) FILTER (WHERE cold)::int AS cold
             FROM request_timing WHERE at>now()-interval '24 hours'
            GROUP BY route ORDER BY percentile_disc(0.5) WITHIN GROUP (ORDER BY total_ms) DESC LIMIT 25`,
        )
      ).rows as { route: string; reads: number; total: number; total_p90: number; db: number; queries: number; cold: number }[];
      const all = (
        await c.query(
          `SELECT count(*)::int AS reads,count(*) FILTER (WHERE cold)::int AS cold,
                  COALESCE(percentile_disc(0.5) WITHIN GROUP (ORDER BY total_ms),0) AS total,
                  COALESCE(percentile_disc(0.9) WITHIN GROUP (ORDER BY total_ms),0) AS total_p90,
                  COALESCE(percentile_disc(0.5) WITHIN GROUP (ORDER BY total_ms) FILTER (WHERE cold),0) AS cold_total,
                  COALESCE(sum(db_ms)::float/NULLIF(sum(queries),0),0) AS per_query
             FROM request_timing WHERE at>now()-interval '24 hours'`,
        )
      ).rows[0] as { reads: number; cold: number; total: number; total_p90: number; cold_total: number; per_query: number };
      const host = databaseHost();
      return {
        region: process.env.VERCEL_REGION ?? "local",
        database: host,
        pooled: host.includes("-pooler"),
        instance: instance(),
        last24h: { ...all, per_query: Math.round(all.per_query * 10) / 10 },
        routes,
      };
    },
    "errors",
  );
  // Measured once the rights are checked, outside the scope's transaction: the pool as a page uses it.
  const trips: number[] = [];
  for (let i = 0; i < 5; i++) {
    const sent = performance.now();
    await db.query("SELECT 1");
    trips.push(Math.round(performance.now() - sent));
  }
  return { ...read, trip: quantiles(trips), newConnection: await newConnection() };
}

/** The database's host without its first label (the endpoint's name): its region and whether it is pooled. */
function databaseHost() {
  try {
    const host = new URL(databaseUrl(process.env)).hostname,
      [first, ...rest] = host.split(".");
    return rest.length ? [first.endsWith("-pooler") ? "…-pooler" : "…", ...rest].join(".") : host;
  } catch {
    return "?";
  }
}

/** What a function that starts cold pays before its first query: a connection opened, then one query. */
async function newConnection() {
  const client = new Client({ connectionString: databaseUrl(process.env), ...poolSettings });
  const sent = performance.now();
  try {
    await client.connect();
    const connected = performance.now();
    await client.query("SELECT 1");
    return { connectMs: Math.round(connected - sent), firstQueryMs: Math.round(performance.now() - connected) };
  } catch {
    return null;
  } finally {
    await client.end().catch(() => undefined);
  }
}
