"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { myStatistics } from "@/domains/statistics/mine";
import { errors } from "./access-copy";
import { useData } from "./use-api";
import { Badge, Card, EmptyState, KpiCard, PageHeader } from "./ui";
import { playerStatsCopy } from "./player-stats-copy";
import { ColumnLegend, FilterPills, FormPills } from "./player-stats-table";

type View = Awaited<ReturnType<typeof myStatistics>>;

/**
 * Sport Easy, step 3 (docs/SPORT-EASY.md): « Mes statistiques ». A player
 * sees his own season, a parent each child's; the club's table stays with
 * the staff.
 */
export function MyStatistics({ locale }: { locale: Locale }) {
  const c = playerStatsCopy[locale];
  const [season, setSeason] = useState("");
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, denied } = useData<View>(
    `/api/statistics/mine${season ? `?season=${season}` : ""}`,
    failure,
  );
  const tag = locale === "en" ? "en-GB" : `${locale}-BE`;
  const day = (d: string) =>
    new Intl.DateTimeFormat(tag, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(d.slice(0, 10) + "T12:00:00Z"));
  if (!data)
    return (
      <main id="main" className="access my-statistics">
        <PageHeader title={c.mineTitle} />
        {denied ? (
          <EmptyState icon="lock" title={errors.FORBIDDEN?.[locale] ?? ""} />
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <p role="status">…</p>
        )}
      </main>
    );
  const several = data.people.length > 1;
  return (
    <main id="main" className="access my-statistics">
      <PageHeader title={c.mineTitle} subtitle={c.mineIntro} />
      {!data.season ? (
        <EmptyState icon="chart" title={c.noSeason} />
      ) : (
        <>
          {data.seasons.length > 1 &&
            (data.seasons.length <= 5 ? (
              <FilterPills
                label={c.season}
                items={data.seasons.map((s) => ({ id: s.id, label: s.name }))}
                value={data.season.id}
                onChange={setSeason}
              />
            ) : (
              <div className="field">
                <label htmlFor="my-stats-season">{c.season}</label>
                <select
                  id="my-stats-season"
                  value={data.season.id}
                  onChange={(e) => setSeason(e.target.value)}
                >
                  {data.seasons.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          {!data.people.length && <EmptyState icon="user" title={c.nobody} />}
          {data.people.map((person) => {
            const l = person.line;
            const body = !l ? (
              <p className="muted">{c.noMatch}</p>
            ) : (
              <>
                <div className="stat-row-grid" data-cols="6">
                  <KpiCard
                    label={c.long.matches}
                    value={l.matches}
                    icon="trophy"
                  />
                  <KpiCard
                    label={c.long.won}
                    value={l.won}
                    icon="medal"
                    tone="success"
                  />
                  <KpiCard label={c.long.drawn} value={l.drawn} icon="chart" />
                  <KpiCard
                    label={c.long.lost}
                    value={l.lost}
                    icon="chart"
                    tone="warning"
                  />
                  <KpiCard
                    label={c.long.goals}
                    value={l.goals}
                    icon="chart"
                    tone="info"
                  />
                  <KpiCard
                    label={c.long.assists}
                    value={l.assists}
                    icon="chart"
                    tone="info"
                  />
                </div>
                <p>
                  <strong>{c.short.form}</strong> :{" "}
                  <FormPills locale={locale} form={l.form} /> · {l.minutes}{" "}
                  {c.short.minutes.toLowerCase()} · {c.short.yellow} {l.yellow}{" "}
                  · {c.short.red} {l.red} · {c.short.mvp} {l.mvp}
                  {l.ratingAvg != null && (
                    <>
                      {" "}
                      · {c.short.ratingAvg} {l.ratingAvg.toLocaleString(locale === "en" ? "en-GB" : `${locale}-BE`)}
                    </>
                  )}
                </p>
                <h3>{c.byCompetition}</h3>
                <div
                  className="data-table table-scroll sticky-first"
                  role="region"
                  aria-label={c.byCompetition}
                  tabIndex={0}
                >
                  <table role="table">
                    <thead>
                      <tr>
                        <th scope="col">{c.competition}</th>
                        {(["matches", "won", "drawn", "lost"] as const).map(
                          (k) => (
                            <th scope="col" className="num" key={k}>
                              <abbr title={c.long[k]}>{c.short[k]}</abbr>
                            </th>
                          ),
                        )}
                        <th scope="col">{c.short.form}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {person.byKind.map((k) => (
                        <tr key={k.name}>
                          <th scope="row">{c.kinds[k.name] ?? k.name}</th>
                          <td className="num">{k.played}</td>
                          <td className="num">{k.won}</td>
                          <td className="num">{k.drawn}</td>
                          <td className="num">{k.lost}</td>
                          <td>
                            <FormPills locale={locale} form={k.form} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ColumnLegend
                  locale={locale}
                  columns={[
                    "matches",
                    "won",
                    "drawn",
                    "lost",
                    "minutes",
                    "yellow",
                    "red",
                    "mvp",
                    "ratingAvg",
                    "form",
                  ]}
                />
                <h3>{c.recent}</h3>
                <ul className="records">
                  {person.recent.map((m) => (
                    <li key={m.id}>
                      <FormPills locale={locale} form={[m.outcome]} />{" "}
                      <strong>
                        {m.team} {m.our}-{m.their} {m.home ? c.vs : c.at}{" "}
                        {m.opponent}
                      </strong>
                      <span className="muted">
                        {" "}
                        · {day(m.starts_at)}
                        {m.competition ? ` · ${m.competition}` : ""} ·{" "}
                        {m.minutes} min
                        {m.goals ? ` · ${c.goalsOf(m.goals)}` : ""}
                        {m.rating != null ? ` · ${c.markOf(m.rating)}` : ""}
                      </span>
                      {m.mvp && <Badge tone="success">{c.filters.mvp}</Badge>}
                    </li>
                  ))}
                </ul>
              </>
            );
            return (
              <Card
                key={person.profile}
                title={several ? person.name : data.season!.name}
                icon="chart"
              >
                {body}
              </Card>
            );
          })}
        </>
      )}
    </main>
  );
}
