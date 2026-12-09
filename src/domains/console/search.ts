import type { Pool } from "pg";
import { escapeLike } from "../../lib/sql";
import type { Principal } from "../access/service";
import { maskEmail } from "./accounts";
import { may, operatorScope } from "./service";

/**
 * Hub, step 5 (09/12/2026): one search box for the whole hub (docs/HUB-PLATEFORME.md §3).
 * It looks in the organisations, the accounts, the contact book and the support
 * requests, each only if the operator may read that page; never in a club's own
 * data (players, documents, its own CRM). Ten results at most per kind.
 */
export type SearchHit = { kind: "organization" | "account" | "contact" | "ticket"; id: string; title: string; detail: string };

export async function consoleSearch(db: Pool, p: Principal, q: string) {
  return operatorScope(db, p, async (c, o) => {
    const term = q.trim().toLowerCase();
    if (term.length < 2) return { q: term, hits: [] as SearchHit[] };
    const like = "%" + escapeLike(term) + "%";
    const hits: SearchHit[] = [];
    if (may(o, "organizations"))
      for (const r of (await c.query("SELECT id,name,kind,COALESCE(country_code,'') AS country FROM organization WHERE lower(name) LIKE $1 ESCAPE '\\' ORDER BY name LIMIT 10", [like])).rows as { id: string; name: string; kind: string; country: string }[])
        hits.push({ kind: "organization", id: r.id, title: r.name, detail: [r.kind, r.country].filter(Boolean).join(" · ") });
    // Accounts need three characters, as on their own page: two letters match half the platform.
    if (term.length >= 3 && may(o, "accounts")) {
      const full = may(o, "accounts", "write");
      for (const r of (await c.query('SELECT id,name,email,active FROM "user" WHERE lower(email) LIKE $1 ESCAPE \'\\\' OR lower(name) LIKE $1 ESCAPE \'\\\' ORDER BY name LIMIT 10', [like])).rows as { id: string; name: string; email: string; active: boolean }[])
        hits.push({ kind: "account", id: r.id, title: r.name, detail: full ? r.email : maskEmail(r.email) });
    }
    if (may(o, "contacts"))
      for (const r of (await c.query("SELECT id,name,category,COALESCE(region,'') AS region FROM hub_contact WHERE lower(name) LIKE $1 ESCAPE '\\' ORDER BY name LIMIT 10", [like])).rows as { id: string; name: string; category: string; region: string }[])
        hits.push({ kind: "contact", id: r.id, title: r.name, detail: [r.category, r.region].filter(Boolean).join(" · ") });
    if (may(o, "support"))
      for (const r of (
        await c.query(
          "SELECT t.id,t.subject,t.state,COALESCE(o.name,'') AS organization FROM support_ticket t LEFT JOIN organization o ON o.id=t.organization_id WHERE lower(t.subject) LIKE $1 ESCAPE '\\' ORDER BY t.last_message_at DESC LIMIT 10",
          [like],
        )
      ).rows as { id: string; subject: string; state: string; organization: string }[])
        hits.push({ kind: "ticket", id: r.id, title: r.subject, detail: [r.state, r.organization].filter(Boolean).join(" · ") });
    return { q: term, hits };
  });
}
