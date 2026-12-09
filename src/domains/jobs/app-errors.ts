import { createHash } from "node:crypto";
import type { Pool } from "pg";

/**
 * Hub, step 7 (09/12/2026): the application's errors, grouped for the hub's
 * « Erreurs et mails » page. An error is counted by its kind and its place;
 * its message is scrubbed first, so that no personal datum is ever written:
 * addresses, identifiers, numbers, quoted values and long words become marks.
 */
export function scrubMessage(message: string) {
  return message
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "<e-mail>")
    .replace(/https?:\/\/\S+/g, "<adresse>")
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<id>")
    .replace(/"[^"]*"|'[^']*'|«[^»]*»/g, "<valeur>")
    .replace(/\(([^()]*)\)=\(([^()]*)\)/g, "(<champ>)=(<valeur>)")
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, "<jeton>")
    .replace(/\d+/g, "<n>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

/** The place of an API error, from its stack: the route's folder, never a value. */
export function placeOf(stack: string | undefined) {
  const m = /app\/(api\/[\w/[\].-]+?)\/route/.exec(stack ?? "");
  return m ? "/" + m[1] : "api";
}

export function fingerprint(place: string, name: string, message: string) {
  return createHash("sha256").update(`${place}\n${name}\n${message}`).digest("hex");
}

/** One more occurrence; a line marked as resolved opens again when the error comes back. */
export async function recordError(db: Pool, e: { place: string; name: string; message: string }) {
  const place = e.place.slice(0, 200) || "?",
    name = (e.name || "Error").replace(/[^\w.-]/g, "").slice(0, 80) || "Error",
    message = scrubMessage(e.message ?? "");
  await db.query(
    `INSERT INTO app_error(fingerprint,place,name,message) VALUES($1,$2,$3,$4)
       ON CONFLICT (fingerprint) DO UPDATE SET count=app_error.count+1,last_seen=now(),resolved_at=NULL,resolved_by=NULL`,
    [fingerprint(place, name, message), place, name, message],
  );
}
