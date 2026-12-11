"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { Outcome } from "@/domains/statistics/game-math";
import { statisticsCopy } from "./statistics-copy";
import { playerStatsCopy, tableColumns } from "./player-stats-copy";

/**
 * Sport Easy, step 3 (docs/SPORT-EASY.md): one table of the players, the
 * name column fixed when the table scrolls on a phone, pills to sort it and
 * the meaning of every short heading written under it.
 */

export type TableLine = {
  profile: string;
  name: string;
  team: string;
  matches: number;
  won: number;
  drawn: number;
  lost: number;
  goals: number;
  assists: number;
  minutes: number;
  yellow: number;
  red: number;
  form: Outcome[];
};
type Sort = "all" | "goals" | "assists" | "minutes" | "cards";
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/** The last results as small pills, the letter inside, never the colour alone. */
export function FormPills({
  locale,
  form,
}: {
  locale: Locale;
  form: Outcome[];
}) {
  const g = statisticsCopy[locale].game;
  if (!form.length) return <span className="muted">…</span>;
  return (
    <span
      className="form-pills"
      role="img"
      aria-label={fill(g.teams.formLabel, {
        n: form.length,
        list: form.map((o) => g.outcomeNames[o]).join(", "),
      })}
    >
      {form.map((o, i) => (
        <span key={i} className="form-pill" data-outcome={o} aria-hidden="true">
          {g.outcomes[o]}
        </span>
      ))}
    </span>
  );
}

/** Choices shown at once, as pills: five or fewer, no menu to open. */
export function FilterPills<T extends string>({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="filter-pills" role="group" aria-label={label}>
      {items.map((i) => (
        <button
          key={i.id}
          type="button"
          aria-pressed={value === i.id}
          onClick={() => onChange(i.id)}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

/** « J : matchs joués · V : victoires… », under the table. */
export function ColumnLegend({
  locale,
  columns,
}: {
  locale: Locale;
  columns: readonly (typeof tableColumns)[number][];
}) {
  const c = playerStatsCopy[locale];
  return (
    <dl className="column-legend" aria-label={c.legend}>
      {columns.map((k) => (
        <div key={k}>
          <dt>{c.short[k]}</dt>
          <dd>{c.long[k]}</dd>
        </div>
      ))}
    </dl>
  );
}

const sorters: Record<Sort, (a: TableLine, b: TableLine) => number> = {
  all: (a, b) => b.matches - a.matches || b.won - a.won || b.goals - a.goals,
  goals: (a, b) => b.goals - a.goals || b.assists - a.assists,
  assists: (a, b) => b.assists - a.assists || b.goals - a.goals,
  minutes: (a, b) => b.minutes - a.minutes || b.matches - a.matches,
  cards: (a, b) => b.red - a.red || b.yellow - a.yellow,
};

export function PlayerStatsTable({
  locale,
  lines,
  link = true,
}: {
  locale: Locale;
  lines: TableLine[];
  link?: boolean;
}) {
  const c = playerStatsCopy[locale];
  const [sort, setSort] = useState<Sort>("all");
  const shown = useMemo(() => {
    const list =
      sort === "cards" ? lines.filter((l) => l.yellow || l.red) : lines;
    return [...list].sort(
      (a, b) => sorters[sort](a, b) || a.name.localeCompare(b.name),
    );
  }, [lines, sort]);
  if (!lines.length) return <p className="muted">{c.empty}</p>;
  return (
    <>
      <FilterPills
        label={c.show}
        items={(Object.keys(c.filters) as Sort[]).map((id) => ({
          id,
          label: c.filters[id],
        }))}
        value={sort}
        onChange={setSort}
      />
      {!shown.length ? (
        <p className="muted">{c.noCards}</p>
      ) : (
        <div
          className="data-table table-scroll sticky-first"
          role="region"
          aria-label={c.tableTitle}
          tabIndex={0}
        >
          <table role="table">
            <thead>
              <tr>
                <th scope="col">{c.player}</th>
                {tableColumns.map((k) => (
                  <th
                    scope="col"
                    key={k}
                    className={k === "form" ? undefined : "num"}
                  >
                    <abbr title={c.long[k]}>{c.short[k]}</abbr>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((l) => (
                <tr key={l.profile}>
                  <th scope="row">
                    {link ? (
                      <Link href={`/${locale}/players/${l.profile}`}>
                        {l.name}
                      </Link>
                    ) : (
                      l.name
                    )}
                    {l.team && <span className="muted small"> · {l.team}</span>}
                  </th>
                  <td className="num">{l.matches}</td>
                  <td className="num">{l.won}</td>
                  <td className="num">{l.drawn}</td>
                  <td className="num">{l.lost}</td>
                  <td className="num">{l.goals}</td>
                  <td className="num">{l.assists}</td>
                  <td className="num">{l.minutes}</td>
                  <td className="num">{l.yellow}</td>
                  <td className="num">{l.red}</td>
                  <td>
                    <FormPills locale={locale} form={l.form} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ColumnLegend locale={locale} columns={tableColumns} />
    </>
  );
}
