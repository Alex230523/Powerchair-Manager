"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { contactList, ContactTab } from "@/domains/console/contacts";
import { contactStatuses, disabilityTypes, dueTone } from "@/domains/console/contacts-shared";
import { brusselsDay } from "@/lib/today";
import { errors } from "../access-copy";
import { Badge, EmptyState } from "../ui";
import { useData } from "../use-api";
import { contactsCopy } from "./contacts-copy";
import { fill } from "./shared";

type List = Awaited<ReturnType<typeof contactList>>;

/**
 * Hub, step 3 (06/12/2026): the contact book, one address per tab
 * (/console/contacts?tab=clients|prospects|others), filtered like Sportéa's
 * club search: country, province or region, kind of impairment, state.
 */
export function ContactsView({ locale, tab, day }: { locale: Locale; tab: ContactTab; day: (iso: string) => string }) {
  const k = contactsCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [q, setQ] = useState(""),
    [sent, setSent] = useState(""),
    [country, setCountry] = useState(""),
    [region, setRegion] = useState(""),
    [disability, setDisability] = useState(""),
    [status, setStatus] = useState("");
  useEffect(() => {
    const h = setTimeout(() => setSent(q), 300);
    return () => clearTimeout(h);
  }, [q]);
  const url = `/api/console/contacts?tab=${tab}&q=${encodeURIComponent(sent)}&country=${country}&region=${encodeURIComponent(region)}&disability=${disability}&status=${status}`;
  const { data, error } = useData<List>(url, failure);
  const today = brusselsDay();
  return (
    <div className="stack">
      <p className="muted">{k.intro}</p>
      <nav className="section-tabs" aria-label={k.tabsLabel}>
        {(["clients", "prospects", "others"] as const).map((x) => (
          <Link key={x} href={`/${locale}/console/contacts?tab=${x}`} aria-current={x === tab ? "page" : undefined}>
            {k.tabs[x]}
          </Link>
        ))}
      </nav>
      {data?.canWrite && tab !== "clients" && (
        <p className="actions">
          <Link className="button" href={`/${locale}/console/contacts/new?category=${tab === "others" ? "other" : "prospect"}`}>
            {k.add}
          </Link>
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="toolbar-filters" role="search">
        <label>
          {k.search}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label>
          {k.country}
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{k.all}</option>
            {(data?.countries ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label>
          {k.region}
          <select value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="">{k.all}</option>
            {(data?.regions ?? []).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label>
          {k.disability}
          <select value={disability} onChange={(e) => setDisability(e.target.value)}>
            <option value="">{k.all}</option>
            {disabilityTypes.map((d) => (
              <option key={d} value={d}>
                {k.disabilities[d]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {k.status}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{k.all}</option>
            {contactStatuses.map((s) => (
              <option key={s} value={s}>
                {k.statuses[s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      {data && (
        <>
          <p className="muted small">{fill(k.count, { n: data.rows.length })}</p>
          {data.rows.length ? (
            <div className="table-scroll" tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{k.columns.name}</th>
                    <th scope="col">{k.columns.sports}</th>
                    <th scope="col">{k.columns.place}</th>
                    <th scope="col">{k.columns.status}</th>
                    <th scope="col">{k.columns.next}</th>
                    <th scope="col">{k.columns.last}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => {
                    const href = r.request_id ? `/${locale}/console/requests` : r.organization_id ? `/${locale}/console/organizations/${r.organization_id}` : `/${locale}/console/contacts/${r.id}`;
                    const tone = dueTone(r.next_action_on, today);
                    return (
                      <tr key={r.request_id ?? r.organization_id ?? r.id}>
                        <th scope="row">
                          <Link href={href} className="name-link">
                            {r.name}
                          </Link>{" "}
                          {r.request_id && <Badge tone="info">{k.request}</Badge>}
                          {r.kind === "person" && <Badge tone="neutral">{k.kinds.person}</Badge>}
                          {r.stale && <Badge tone="danger">{k.stale}</Badge>}
                          {r.people > 0 && <span className="muted small"> · {fill(k.people, { n: r.people })}</span>}
                          {r.to_verify && (
                            <>
                              <br />
                              <span className="muted small">{fill(k.toVerify, { what: r.to_verify })}</span>
                            </>
                          )}
                        </th>
                        <td>{r.sports}</td>
                        <td>{[r.country, r.region].filter(Boolean).join(", ")}</td>
                        <td>{k.statuses[r.status as keyof typeof k.statuses] ?? r.status}</td>
                        <td>
                          {r.next_action}
                          {r.next_action_on && (
                            <>
                              {" "}
                              <Badge tone={tone ?? "neutral"}>{day(r.next_action_on)}</Badge>
                              {tone === "danger" && <span className="sr-only"> {k.late}</span>}
                            </>
                          )}
                        </td>
                        <td>
                          {r.last_exchange_at ? day(r.last_exchange_at) : ""}
                          {r.last_exchange_kind && <span className="muted small"> · {k.exchangeKinds[r.last_exchange_kind as keyof typeof k.exchangeKinds]}</span>}
                          {r.last_exchange_by && <span className="muted small"> · {fill(k.by, { name: r.last_exchange_by })}</span>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title={k.none} />
          )}
        </>
      )}
    </div>
  );
}
