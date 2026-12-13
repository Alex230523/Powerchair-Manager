// Shared helpers for every API route: session lookup, same-origin check,
// bounded body reading and uniform error responses (no internal details leak).
import { getAuth } from "@/lib/auth-server";
import { AccessError } from "@/domains/access/service";
import { ZodError } from "zod";
import { financeGuard } from "./finance-guard";
import { getDb } from "@/lib/db";
import { clientKey, limit, RateLimited, throttle, type Bucket } from "@/lib/rate-limit";
import { securityEvent } from "@/domains/security/events";
import { after } from "next/server";
import { assertModule } from "@/domains/club/governance";
import { placeOf, recordError } from "@/domains/jobs/app-errors";
import type { OptionalModule } from "@/domains/access/rights";
import { routeOf, startTally } from "./request-timing";
export const noStore = { "Cache-Control": "private, no-store" };
// Security (07/11/2026), cross-site scripting: how a stored file is sent (src/lib/html.ts).
export { disposition, servedType } from "./html";
export async function principal(request: Request) {
  if (request.method === "GET") timeRead(request);
  const s = await getAuth().api.getSession({ headers: request.headers });
  if (!s) throw new AccessError("UNAUTHENTICATED", 401);
  const p = { userId: s.user.id, sessionId: s.session.id };
  await countWrite(request, p.userId);
  // Console, step 3 (05/11/2026): an organisation suspended by the platform is read only for its
  // members; switching context, the account and the console itself stay reachable.
  if (request.method !== "GET" && request.method !== "HEAD" && !/^\/api\/(workspace|account|auth|console|feedback|support)(\/|$)/.test(new URL(request.url).pathname)) {
    // Hub, step 5 (09/12/2026): a support access of the platform is read only unless the operator asked to write.
    const r = await getDb().query(
      `SELECT o.suspended_at IS NOT NULL AS suspended FROM active_context c JOIN organization o ON o.id=c.organization_id
        LEFT JOIN platform_borrow b ON b.mandate_id=c.mandate_id AND b.ended_at IS NULL AND NOT b.write
        WHERE c.session_id=$1 AND c.user_id=$2 AND (o.suspended_at IS NOT NULL OR b.id IS NOT NULL)`,
      [p.sessionId, p.userId],
    );
    if (r.rowCount) throw new AccessError(r.rows[0].suspended ? "ORG_SUSPENDED" : "SUPPORT_READ_ONLY", 403);
  }
  return p;
}
/** Security (07/11/2026): the session of a costly route (an export, the assistant), counted in its bucket. */
export async function principalCounted(request: Request, bucket: Bucket) {
  const p = await principal(request);
  await limit(getDb(), bucket, p.userId);
  // Security (07/11/2026): a whole file of data taken out is journaled.
  if (bucket === "user-export") await securityEvent(getDb(), "data.export", { actorId: p.userId, details: { path: new URL(request.url).pathname.slice(0, 100) } });
  return p;
}
/** Session of a route that belongs to a module the club may switch off. */
export async function principalIn(request: Request, module: OptionalModule) {
  const p = await principal(request);
  await assertModule(getDb(), p, module);
  return p;
}
/** Security (07/11/2026), missing rate limiting: any change counts against the account. */
export async function countWrite(request: Request, userId: string) {
  if (request.method !== "GET" && request.method !== "HEAD") await limit(getDb(), "user-write", userId);
}
/** The answer to a refused flood, for the routes that answer their errors themselves. */
export function tooMany(e: unknown) {
  return e instanceof RateLimited ? Response.json({ error: e.code }, { status: 429, headers: { ...noStore, "Retry-After": String(e.retryAfter) } }) : null;
}
/** For a public route that answers by itself: null to go on, or the 429 to send. */
export async function gate(request: Request, ...buckets: Bucket[]) {
  try {
    await throttle(getDb(), request, ...buckets);
    return null;
  } catch (e) {
    const flood = tooMany(e);
    if (flood) return flood;
    throw e;
  }
}
export function origin(request: Request) {
  if (request.headers.get("origin") !== process.env.BETTER_AUTH_URL) {
    // Security (07/11/2026): a change sent from another site is journaled, once the answer is gone.
    const path = new URL(request.url).pathname.slice(0, 100),
      source = clientKey(request);
    try {
      after(() => securityEvent(getDb(), "request.bad_origin", { source, details: { path } }));
    } catch {
      // Outside a request (a test): nothing to journal.
    }
    throw new AccessError("INVALID_ORIGIN");
  }
}
export async function bounded(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit)
    throw new AccessError("TOO_LARGE", 413);
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > limit) {
      await reader.cancel();
      throw new AccessError("TOO_LARGE", 413);
    }
    chunks.push(value);
  }
  const result = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
}
export function failure(e: unknown) {
  // Security (07/11/2026): a refused flood says when to come back.
  const flood = tooMany(e);
  if (flood) return flood;
  if (e instanceof AccessError)
    return Response.json(
      { error: e.code },
      { status: e.status, headers: noStore },
    );
  // Finances aux normes ASBL (étape 1) : la base refuse elle-même d'écrire dans
  // une période clôturée, quel que soit le module qui l'a tenté.
  const closed = financeGuard(e);
  if (closed)
    return Response.json({ error: closed }, { status: 409, headers: noStore });
  if (e instanceof ZodError || e instanceof SyntaxError)
    return Response.json(
      { error: "INVALID_INPUT" },
      { status: 400, headers: noStore },
    );
  console.error("API request failed", e instanceof Error ? e.name : "unknown");
  // Hub, step 7: counted for « Erreurs et mails », its message scrubbed of any personal datum.
  noteError(e);
  return Response.json(
    { error: "UNAVAILABLE" },
    { status: 503, headers: noStore },
  );
}

/** After the answer, never in its way: a failure to count an error is itself ignored. */
function noteError(e: unknown) {
  const err = e instanceof Error ? e : new Error(String(e));
  try {
    after(() => recordError(getDb(), { place: placeOf(err.stack), name: err.name, message: err.message }).catch(() => undefined));
  } catch {
    // Outside a request (a unit test calling failure()): nothing to count.
  }
}

/**
 * Performance (13/12/2026, docs/PERFORMANCE.md §« Mesurer en ligne »): a read of
 * the API counts its queries from its first one, the session's, and leaves its
 * figures once its answer has gone. Nothing personal: the route without its
 * identifiers, times and counts. Outside a request (tests, scripts) it does nothing.
 */
function timeRead(request: Request) {
  try {
    const tally = startTally(),
      route = routeOf(request.url);
    after(async () => {
      const total = Date.now() - tally.start,
        db = getDb();
      try {
        await db.query("INSERT INTO request_timing(route,total_ms,db_ms,queries,cold,region) VALUES($1,$2,$3,$4,$5,$6)", [
          route,
          total,
          Math.round(tally.dbMs),
          tally.queries,
          tally.cold,
          (process.env.VERCEL_REGION ?? "local").slice(0, 20),
        ]);
        if (Math.random() < 0.02) await db.query("DELETE FROM request_timing WHERE at<now()-interval '7 days'");
      } catch {
        // A measure never breaks the site: a missing table (before the migration) loses it.
      }
    });
  } catch {
    // Not in a request: nothing to measure.
  }
}
