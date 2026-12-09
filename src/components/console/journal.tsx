"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleJournal } from "@/domains/console/technical";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, Button, Card, EmptyState } from "../ui";
import { useData } from "../use-api";
import { technicalCopy } from "./technical-copy";

type Journal = Awaited<ReturnType<typeof consoleJournal>>;
type Filters = { person: string; action: string; organization: string; from: string; to: string; source: "all" | "hub" | "security" };
const empty: Filters = { person: "", action: "", organization: "", from: "", to: "", source: "all" };
const query = (f: Filters) => new URLSearchParams(Object.entries(f).filter(([, v]) => v && v !== "all") as [string, string][]).toString();

/** Hub, step 7: « Journal », the managers' actions and the sensitive events, filtered and exported. */
export function JournalView({ locale, when }: { locale: Locale; when: (iso: string) => string }) {
  const t = technicalCopy[locale].journal,
    kinds = consoleCopy[locale].actionKinds;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [draft, setDraft] = useState<Filters>(empty);
  const [applied, setApplied] = useState<Filters>(empty);
  const qs = query(applied);
  const { data, error } = useData<Journal>(`/api/console/journal${qs ? "?" + qs : ""}`, failure);
  const field = (k: Exclude<keyof Filters, "source">, label: string, type = "text") => (
    <label>
      {label}
      <input type={type} value={draft[k]} maxLength={120} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
    </label>
  );
  return (
    <div className="stack">
      <Card title={t.filters}>
        <form
          className="hub-journal-filters"
          role="search"
          aria-label={t.filters}
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(draft);
          }}
        >
          {field("person", t.person)}
          {field("action", t.action)}
          {field("organization", t.organization)}
          {field("from", t.from, "date")}
          {field("to", t.to, "date")}
          <label>
            {t.source}
            <select value={draft.source} onChange={(e) => setDraft({ ...draft, source: e.target.value as Filters["source"] })}>
              {(["all", "hub", "security"] as const).map((s) => (
                <option key={s} value={s}>
                  {t.sources[s]}
                </option>
              ))}
            </select>
          </label>
          <p className="actions">
            <Button>{t.apply}</Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setDraft(empty);
                setApplied(empty);
              }}
            >
              {t.reset}
            </Button>
            <a className="button secondary" href={`/api/console/journal?${query(applied)}${qs ? "&" : ""}format=csv&locale=${locale}`} download>
              {t.export}
            </a>
          </p>
          <p className="muted small">{t.exportHelp}</p>
        </form>
      </Card>
      {error && <p role="alert">{error}</p>}
      {data &&
        (data.lines.length ? (
          <Card>
            {data.more && <p className="muted">{t.more}</p>}
            <div className="table-scroll" tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{t.columns.at}</th>
                    <th scope="col">{t.columns.source}</th>
                    <th scope="col">{t.columns.person}</th>
                    <th scope="col">{t.columns.action}</th>
                    <th scope="col">{t.columns.organization}</th>
                    <th scope="col">{t.columns.reason}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lines.map((l, i) => (
                    <tr key={`${l.at}-${i}`}>
                      <td>{when(l.at)}</td>
                      <td>
                        <Badge tone={l.source === "hub" ? "info" : l.severity === "critical" ? "danger" : l.severity === "warning" ? "warning" : "neutral"}>{t.sources[l.source]}</Badge>
                      </td>
                      <td>{l.person ?? ""}</td>
                      <td>{kinds[l.action] ?? l.action}</td>
                      <td>{l.organizationId ? <Link href={`/${locale}/console/organizations/${l.organizationId}`}>{l.organization}</Link> : (l.organization ?? "")}</td>
                      <td>{l.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        ) : (
          <EmptyState title={t.none} />
        ))}
    </div>
  );
}
