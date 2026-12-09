"use client";
import { useCallback } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { consoleSearch, SearchHit } from "@/domains/console/search";
import { errors } from "../access-copy";
import { Card, EmptyState } from "../ui";
import { useData } from "../use-api";
import { supportCopy } from "./support-copy";

type Results = Awaited<ReturnType<typeof consoleSearch>>;
const kinds = ["organization", "account", "contact", "ticket"] as const;
const hrefOf = (locale: Locale, h: SearchHit) =>
  h.kind === "organization"
    ? `/${locale}/console/organizations/${h.id}`
    : h.kind === "account"
      ? `/${locale}/console/accounts/${encodeURIComponent(h.id)}`
      : h.kind === "contact"
        ? `/${locale}/console/contacts/${h.id}`
        : `/${locale}/console/support?ticket=${h.id}`;

/** Hub, step 5 (09/12/2026): the results of the hub's search box, grouped by kind. */
export function SearchView({ locale, q }: { locale: Locale; q: string }) {
  const t = supportCopy[locale].search;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error } = useData<Results>(`/api/console/search?q=${encodeURIComponent(q)}`, failure);
  if (q.trim().length < 2) return <p className="muted">{t.tooShort}</p>;
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {data && !data.hits.length && <EmptyState title={t.none} />}
      {data &&
        kinds
          .map((k) => ({ k, hits: data.hits.filter((h) => h.kind === k) }))
          .filter((g) => g.hits.length)
          .map((g) => (
            <Card key={g.k} title={t.kinds[g.k]}>
              <ul className="plain-list">
                {g.hits.map((h) => (
                  <li key={h.id}>
                    <Link href={hrefOf(locale, h)}>{h.title}</Link>
                    {h.detail && <span className="muted"> · {h.detail}</span>}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
    </>
  );
}
