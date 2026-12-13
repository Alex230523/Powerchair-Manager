import { AsyncLocalStorage } from "node:async_hooks";
import type { Pool, PoolClient } from "pg";

/**
 * Performance (13/12/2026, docs/PERFORMANCE.md §« Mesurer en ligne »): what a
 * read of the API costs where the site really runs. The preview sits behind
 * Vercel's protection and the database is out of reach from a workstation, so
 * the site measures itself: each read of the API counts its queries and the time
 * spent waiting for the database, and leaves one row in `request_timing` once its
 * answer has gone (`after`, never on the way of the answer).
 */
export type Tally = { queries: number; dbMs: number; start: number; cold: boolean };
// On globalThis, like the pool (src/lib/db.ts): each route of the build may load its
// own copy of this module, and the pool that reports is the one made by the first.
const shared = globalThis as unknown as { pfmTallies?: AsyncLocalStorage<Tally>; pfmBooted?: number; pfmServed?: number };
const tallies = (shared.pfmTallies ??= new AsyncLocalStorage<Tally>());
const bootedAt = (shared.pfmBooted ??= Date.now());

/** A new read: its queries count from here. The first read of an instance is its cold start. */
export function startTally(): Tally {
  const served = shared.pfmServed ?? 0;
  shared.pfmServed = served + 1;
  const tally = { queries: 0, dbMs: 0, start: Date.now(), cold: served === 0 };
  tallies.enterWith(tally);
  return tally;
}

/** How long this instance has lived and how many reads it served (a fresh one starts cold). */
export function instance() {
  return { ageSeconds: Math.round((Date.now() - bootedAt) / 1000), served: shared.pfmServed ?? 0 };
}

const marked = Symbol("pfm-timed");
/** Every connection of the pool reports the time of its queries to the read under way. */
export function timePool<P extends Pool>(pool: P): P {
  pool.on("connect", (client: PoolClient & { [marked]?: boolean }) => {
    if (client[marked]) return;
    client[marked] = true;
    const query = client.query.bind(client) as (...args: unknown[]) => unknown;
    (client as unknown as { query: (...args: unknown[]) => unknown }).query = (...args: unknown[]) => {
      const tally = tallies.getStore(),
        result = query(...args);
      if (!tally || !result || typeof (result as Promise<unknown>).then !== "function") return result;
      const sent = performance.now();
      tally.queries++;
      return (result as Promise<unknown>).finally(() => {
        tally.dbMs += performance.now() - sent;
      });
    };
  });
  return pool;
}

const uuid = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
/** The route of a read, without what designates a person or a thing: no identifier, no query string. */
export function routeOf(url: string) {
  return new URL(url, "http://local").pathname
    .replace(uuid, ":id")
    .replace(/\/\d+(?=\/|$)/g, "/:n")
    .slice(0, 120);
}

/** The middle value, and the one under which nine reads in ten stay. */
export function quantiles(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b),
    at = (q: number) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] : 0);
  return { median: at(0.5), p90: at(0.9) };
}
