"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { consoleOrganizations } from "@/domains/console/service";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, EmptyState } from "../ui";
import { useData } from "../use-api";
import { fill } from "./shared";
import { createCopy } from "./create-copy";
import { sportsCopy } from "./sports-copy";
import { sportName } from "@/domains/sports/catalogue";

type Organizations = Awaited<ReturnType<typeof consoleOrganizations>>;

export function OrganizationsView({ locale, open, day }: { locale: Locale; open: (id: string) => void; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    o = t.organizations;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [q, setQ] = useState(""),
    [kind, setKind] = useState(""),
    [country, setCountry] = useState(""),
    [sport, setSport] = useState("");
  const [sent, setSent] = useState(q);
  useEffect(() => {
    const h = setTimeout(() => setSent(q), 300);
    return () => clearTimeout(h);
  }, [q]);
  const url = `/api/console?view=organizations&q=${encodeURIComponent(sent)}&kind=${kind}&country=${country}&sport=${sport}`;
  const { data, error } = useData<Organizations>(url, failure);
  // Multi-sport, step 7: the sport filter and column, once the platform has more than one sport.
  const sp = sportsCopy[locale];
  const severalSports = (data?.sports.length ?? 0) > 1 || !!sport;
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {/* Hub, step 2: the screen's one main button; the server refuses the read only roles anyway. */}
      <p className="actions">
        <Link className="button" href={`/${locale}/console/organizations/new`}>
          {createCopy[locale].create}
        </Link>
      </p>
      <div className="toolbar-filters" role="search">
        <label>
          {o.search}
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label>
          {o.kind}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">{o.allKinds}</option>
            <option value="club">{o.club}</option>
            <option value="federation">{o.federation}</option>
          </select>
        </label>
        <label>
          {o.country}
          <select value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">{o.allCountries}</option>
            {(data?.countries ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        {severalSports && (
          <label>
            {sp.sport}
            <select value={sport} onChange={(e) => setSport(e.target.value)}>
              <option value="">{sp.allSports}</option>
              {(data?.sports ?? []).map((c) => (
                <option key={c} value={c}>
                  {sportName(c, locale)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {data && (
        <>
          <p className="muted small">{fill(o.count, { n: data.organizations.length })}</p>
          {data.organizations.length ? (
            <div className="table-scroll" tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{o.columns.name}</th>
                    {severalSports && <th scope="col">{sp.columns.sport}</th>}
                    <th scope="col">{o.columns.country}</th>
                    <th scope="col">{o.columns.federation}</th>
                    <th scope="col" className="num">{o.columns.members}</th>
                    <th scope="col" className="num">{o.columns.players}</th>
                    <th scope="col" className="num">{o.columns.presidents}</th>
                    <th scope="col">{o.columns.lastActivity}</th>
                    <th scope="col">{o.columns.created}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.organizations.map((r) => (
                    <tr key={r.id}>
                      <th scope="row">
                        <button type="button" className="text-button name-link" onClick={() => open(r.id)}>
                          {r.name}
                        </button>{" "}
                        <Badge tone={r.kind === "federation" ? "info" : "neutral"}>{r.kind === "federation" ? o.federation : o.club}</Badge>
                      </th>
                      {severalSports && <td>{sportName(r.sport, locale)}</td>}
                      <td>{r.country}</td>
                      <td>{r.federation ?? ""}</td>
                      <td className="num">{r.members}</td>
                      <td className="num">{r.players}</td>
                      <td className="num">{r.presidents === 0 ? <Badge tone="danger">0</Badge> : r.presidents}</td>
                      <td>{r.last_activity ? day(r.last_activity) : o.never}</td>
                      <td>{day(r.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title={o.none} />
          )}
        </>
      )}
    </div>
  );
}
