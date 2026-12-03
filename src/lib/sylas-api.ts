import { getDb } from "@/lib/db";
import { clientKey, RateLimited, throttle } from "@/lib/rate-limit";
import { securityEvent } from "@/domains/security/events";
import { SylasAuthError, sylasAuth } from "@/domains/sylas/service";
import { QueryError } from "@/domains/sylas/schema";

/**
 * 02/12/2026: one route of the SYLAS contract (src/domains/sylas). The
 * address is counted before the key is read (a key guessed, a key revoked);
 * then the key; then the answer, checked against the contract by the
 * service. Errors in the contract's shape, { error: { code, message } },
 * without detail; never a cookie read, never cached.
 */
const headers = { "Cache-Control": "no-store" };
function refuse(status: number, code: string, message: string, extra: Record<string, string> = {}) {
  return Response.json({ error: { code, message } }, { status, headers: { ...headers, ...extra } });
}
export async function sylasRoute(request: Request, answer: (params: URLSearchParams) => Promise<unknown>) {
  const db = getDb();
  try {
    await throttle(db, request, "api-ip");
  } catch (e) {
    if (e instanceof RateLimited) return refuse(429, "rate_limited", "trop d'appels", { "Retry-After": String(e.retryAfter) });
    return refuse(503, "unavailable", "service momentanément indisponible");
  }
  try {
    await sylasAuth(db, request.headers.get("authorization"));
    return Response.json(await answer(new URL(request.url).searchParams), { headers });
  } catch (e) {
    if (e instanceof SylasAuthError && e.status === 401) {
      await securityEvent(db, "key.invalid", { source: clientKey(request), details: { api: "sylas", code: e.code } });
      return refuse(401, "unauthorized", "clé SYLAS absente, inconnue ou révoquée", { "WWW-Authenticate": "Bearer" });
    }
    if (e instanceof SylasAuthError) return refuse(429, "rate_limited", "trop d'appels", { "Retry-After": String(e.retryAfter) });
    if (e instanceof QueryError) return refuse(400, "invalid_query", `paramètre invalide : ${e.param}`);
    console.error("SYLAS request failed", e instanceof Error ? e.name : "unknown");
    return refuse(500, "internal", "erreur interne");
  }
}
