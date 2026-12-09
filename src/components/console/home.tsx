"use client";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { consoleHome } from "@/domains/console/service";
import { formatCents } from "@/domains/dashboard/summary";
import { formatBytes as bytes } from "@/domains/storage/summary";
import { consoleCopy } from "../console-copy";
import { Badge, Card } from "../ui";
import { fill, Tile } from "./shared";

type Home = Awaited<ReturnType<typeof consoleHome>>;

export function HomeView({ locale, data, open, when }: { locale: Locale; data: Home; open: (id: string) => void; when: (iso: string) => string }) {
  const t = consoleCopy[locale],
    k = t.tiles;
  const o = data.organizations,
    p = data.people,
    a = data.activity,
    h = data.health,
    s = data.support,
    c = data.compliance;
  // Series A: the change over 30 days, when a snapshot that old exists.
  const d = (key: string, now: number) => (data.trends[key]?.prev30 === null || data.trends[key]?.prev30 === undefined ? null : now - data.trends[key].prev30!);
  const dc = (key: string, now: number) => {
    const x = d(key, now);
    return x === null ? null : `${x > 0 ? "+" : ""}${formatCents(x, locale)}`;
  };
  const months = data.trends.clubs?.series ?? [];
  return (
    <div className="stack">
      <p className="muted small">{fill(t.generated, { time: when(data.generatedAt) })}</p>
      <ul className="console-tiles">
        <Tile title={k.organizations} hint={k.organizationsHint} deltaLabel={t.delta30} lines={[[o.clubs, k.clubs, d("clubs", o.clubs)], [o.federations, k.federations], [o.newThisMonth, k.newThisMonth]]} />
        <Tile title={k.people} deltaLabel={t.delta30} lines={[[p.accounts, k.accounts, d("accounts", p.accounts)], [p.players, k.players, d("players", p.players)], [p.coaches, k.coaches], [p.referees, k.referees], [p.licences, k.licences]]} />
        <Tile title={k.activity} deltaLabel={t.delta30} lines={[[a.active7, k.active7], [a.active30, k.active30, d("active30", a.active30)], [a.matches30, k.matches30, d("matches30", a.matches30)], [a.mails7, k.mails7], [bytes(a.storageBytes, locale), k.storage]]} />
        <Tile title={k.health} hint={h.lastMigration ? fill(k.lastMigration, { name: h.lastMigration }) : k.noMigration} lines={[[h.jobsLate, k.jobsLate], [h.jobs - h.jobsLate, k.jobsOk], [h.mailsOverdue, k.mailsOverdue], [h.mailsFailed7, k.mailsFailed]]} />
        <Tile title={k.support} lines={[[s.ticketsOpen, k.ticketsOpen], [s.ticketsWaiting24, k.ticketsWaiting24], [s.firstReplyHours === null ? "·" : s.firstReplyHours, s.firstReplyHours === null ? k.firstReplyNone : k.firstReplyHours], [s.feedbackOpen, k.feedbackOpen], [s.dataRequestsOpen, k.dataRequestsOpen], [s.dataRequestsLate, k.dataRequestsLate]]} />
        <Tile title={k.billing} hint={t.billingSoon} deltaLabel={t.delta30} lines={[[formatCents(data.billing.invoicedMonth, locale), k.invoicedMonth], [formatCents(data.billing.paidMonth, locale), k.paidMonth], [formatCents(data.billing.open, locale), k.open, dc("open", data.billing.open)], [`${formatCents(data.billing.late, locale)} (${data.billing.lateCount})`, k.late, dc("late", data.billing.late)], [data.billing.subscriptions, k.subscriptions, d("subscriptions", data.billing.subscriptions)]]} />
        <Tile title={k.compliance} lines={[[c.noPresident, k.noPresident], [c.noDpa, k.noDpa], [c.minorsWithoutGuardian, k.minorsWithoutGuardian], [c.terminationsPending, k.terminationsPending]]} />
      </ul>
      <Card title={t.trends}>
        {months.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.month}</th>
                  <th scope="col" className="num">{k.clubs}</th>
                  <th scope="col" className="num">{k.players}</th>
                  <th scope="col" className="num">{k.active30}</th>
                  <th scope="col" className="num">{t.billing.figures.mrr}</th>
                  <th scope="col" className="num">{k.open}</th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => {
                  const at = (key: string) => data.trends[key]?.series.find((x) => x.month === m.month)?.value;
                  return (
                    <tr key={m.month}>
                      <th scope="row">{m.month}</th>
                      <td className="num">{m.value}</td>
                      <td className="num">{at("players") ?? ""}</td>
                      <td className="num">{at("active30") ?? ""}</td>
                      <td className="num">{at("mrr") !== undefined ? formatCents(at("mrr")!, locale) : ""}</td>
                      <td className="num">{at("open") !== undefined ? formatCents(at("open")!, locale) : ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t.trendsNone}</p>
        )}
      </Card>
      <Card title={t.byCountry}>
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{t.organizations.country}</th>
                <th scope="col" className="num">{k.federations}</th>
                <th scope="col" className="num">{k.clubs}</th>
              </tr>
            </thead>
            <tbody>
              {o.byCountry.map((r) => (
                <tr key={r.country}>
                  <td>{r.country}</td>
                  <td className="num">{r.federations}</td>
                  <td className="num">{r.clubs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={t.todo}>
        {data.todos.some((x) => x.count) ? (
          <ul className="console-todos">
            {data.todos
              .filter((x) => x.count)
              .map((x) => (
                <li key={x.key}>
                  <p>
                    <Badge tone="warning">{x.count}</Badge> {t.todoKeys[x.key as keyof typeof t.todoKeys] ?? x.key}
                  </p>
                  <p className="console-orgs">
                    {x.organizations.map((org) =>
                      org.href ? (
                        <Link key={org.id} href={`/${locale}${org.href}`} className="name-link">
                          {org.name}
                        </Link>
                      ) : (
                        <button key={org.id} type="button" className="text-button name-link" onClick={() => open(org.id)}>
                          {org.name}
                        </button>
                      ),
                    )}
                    {x.count > x.organizations.length && <span className="muted small">{fill(t.more, { n: x.count - x.organizations.length })}</span>}
                  </p>
                </li>
              ))}
          </ul>
        ) : (
          <p className="muted">{t.todoNone}</p>
        )}
      </Card>
      <Card title={t.recentActions}>
        {data.recentActions.length ? (
          <ul className="plain-list">
            {data.recentActions.map((x) => (
              <li key={x.id}>
                {when(x.created_at)} · {t.actionKinds[x.kind] ?? x.kind} · {x.operator}
                {x.organization ? ` · ${x.organization}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.recentNone}</p>
        )}
      </Card>
    </div>
  );
}
