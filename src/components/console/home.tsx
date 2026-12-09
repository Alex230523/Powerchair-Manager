"use client";
import { useCallback } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleHome } from "@/domains/console/service";
import { alertOn } from "@/domains/console/home-rules";
import { formatCents } from "@/domains/dashboard/summary";
import { formatBytes as bytes } from "@/domains/storage/summary";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Card } from "../ui";
import { Fold } from "../fold";
import { usePost } from "../use-api";
import { fill, Tile } from "./shared";
import { homeCopy } from "./home-copy";
import { HomeTile, NewsFold, ThresholdsFold } from "./home-parts";
import { TodoCard } from "./home-todo";
import { DemoVisitCard } from "./demo-visit";
import { SportFiguresFold } from "./home-sports";

type Home = Awaited<ReturnType<typeof consoleHome>>;

/**
 * Hub, step 6 (09/12/2026): six tiles that each lead to their screen, « À faire
 * aujourd'hui » that can be taken and put off, then folded: what happened, the
 * thresholds, the trends and every figure the console showed before.
 */
export function HomeView({
  locale,
  data,
  open,
  when,
  day,
  reload,
  setError,
}: {
  locale: Locale;
  data: Home;
  open: (id: string) => void;
  when: (iso: string) => string;
  day: (iso: string) => string;
  reload: () => Promise<void>;
  setError: (s: string) => void;
}) {
  const t = consoleCopy[locale],
    k = t.tiles,
    w = homeCopy[locale].tiles;
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { busy, message, post } = usePost(
    "/api/console/home",
    reload,
    setError,
    failure,
  );
  const o = data.organizations,
    p = data.people,
    a = data.activity,
    h = data.health,
    s = data.support,
    c = data.compliance;
  // Series A: the change over 30 days, when a snapshot that old exists.
  const d = (key: string, now: number) =>
    data.trends[key]?.prev30 === null || data.trends[key]?.prev30 === undefined
      ? null
      : now - data.trends[key].prev30!;
  const dc = (key: string, now: number) => {
    const x = d(key, now);
    return x === null ? null : `${x > 0 ? "+" : ""}${formatCents(x, locale)}`;
  };
  const months = data.trends.clubs?.series ?? [];
  const x = data.home,
    th = data.thresholds,
    to = (key: keyof typeof data.screens, path: string) =>
      data.screens[key] ? `/${locale}/console/${path}` : null;
  const playersDelta = d("players", x.players.active);
  return (
    <div className="stack">
      <p className="muted small">
        {fill(t.generated, { time: when(data.generatedAt) })}
      </p>
      {message && <p role="status">{message}</p>}
      <ul className="console-tiles hub-tiles">
        <HomeTile
          locale={locale}
          title={w.organizations}
          href={to("organizations", "organizations")}
          alert={false}
          value={x.organizations.clubs + x.organizations.federations}
          lines={[
            `${x.organizations.clubs} ${w.clubs} · ${x.organizations.federations} ${w.federations}`,
            `${x.organizations.newThisMonth} ${w.newThisMonth}`,
          ]}
        />
        <HomeTile
          locale={locale}
          title={w.players}
          href={to("players", "organizations")}
          alert={false}
          value={x.players.active}
          lines={[
            w.playersActive,
            ...(playersDelta === null
              ? []
              : [`${playersDelta > 0 ? "+" : ""}${playersDelta} ${t.delta30}`]),
          ]}
        />
        <HomeTile
          locale={locale}
          title={w.registrations}
          href={to("registrations", "requests")}
          alert={alertOn(x.registrations.requestsWaiting, th.requestsWaiting)}
          value={x.registrations.month}
          lines={[
            w.registrationsMonth,
            `${x.registrations.accepted} ${w.registrationsAccepted}`,
            `${x.registrations.requestsWaiting} ${w.requestsWaiting}`,
          ]}
        />
        <HomeTile
          locale={locale}
          title={w.payments}
          href={to("payments", "billing")}
          alert={
            alertOn(x.payments.invoicesLate, th.invoicesLate) ||
            alertOn(x.payments.duesLate, th.duesLate)
          }
          value={x.payments.invoicesLate}
          lines={[
            `${w.invoicesLate} (${formatCents(x.payments.invoicesLateCents, locale)})`,
            `${x.payments.duesLate} ${w.duesLate}`,
          ]}
          hint={w.duesHint}
        />
        <HomeTile
          locale={locale}
          title={w.mails}
          href={to("mails", "supervision")}
          alert={alertOn(x.mails.failed7, th.mailsFailed7)}
          value={x.mails.sent7}
          lines={[w.sent7, `${x.mails.failed7} ${w.failed7}`]}
        />
        <HomeTile
          locale={locale}
          title={w.incidents}
          href={to("incidents", "supervision")}
          alert={alertOn(x.incidents.total, th.incidents)}
          value={x.incidents.total}
          lines={[
            `${x.incidents.jobsLate} ${w.jobsLate}`,
            `${x.incidents.mailsOverdue} ${w.mailsOverdue}`,
          ]}
        />
      </ul>
      <TodoCard
        locale={locale}
        todos={data.todos}
        states={data.todoStates}
        assignees={data.assignees}
        me={data.me}
        today={data.today}
        canPlan={data.canPlan}
        busy={busy}
        open={open}
        day={day}
        plan={(body, done) => void post({ action: "todo", ...body }, done)}
      />
      {data.demo.canVisit && <DemoVisitCard locale={locale} organizations={data.demo.organizations} />}
      <NewsFold locale={locale} items={data.news} when={when} />
      <Fold title={homeCopy[locale].figures}>
        <ul className="console-tiles">
          <Tile
            title={k.organizations}
            hint={k.organizationsHint}
            deltaLabel={t.delta30}
            lines={[
              [o.clubs, k.clubs, d("clubs", o.clubs)],
              [o.federations, k.federations],
              [o.newThisMonth, k.newThisMonth],
            ]}
          />
          <Tile
            title={k.people}
            deltaLabel={t.delta30}
            lines={[
              [p.accounts, k.accounts, d("accounts", p.accounts)],
              [p.players, k.players, d("players", p.players)],
              [p.coaches, k.coaches],
              [p.referees, k.referees],
              [p.licences, k.licences],
            ]}
          />
          <Tile
            title={k.activity}
            deltaLabel={t.delta30}
            lines={[
              [a.active7, k.active7],
              [a.active30, k.active30, d("active30", a.active30)],
              [a.matches30, k.matches30, d("matches30", a.matches30)],
              [a.mails7, k.mails7],
              [bytes(a.storageBytes, locale), k.storage],
            ]}
          />
          <Tile
            title={k.health}
            hint={
              h.lastMigration
                ? fill(k.lastMigration, { name: h.lastMigration })
                : k.noMigration
            }
            lines={[
              [h.jobsLate, k.jobsLate],
              [h.jobs - h.jobsLate, k.jobsOk],
              [h.mailsOverdue, k.mailsOverdue],
              [h.mailsFailed7, k.mailsFailed],
            ]}
          />
          <Tile
            title={k.support}
            lines={[
              [s.ticketsOpen, k.ticketsOpen],
              [s.ticketsWaiting24, k.ticketsWaiting24],
              [
                s.firstReplyHours === null ? "·" : s.firstReplyHours,
                s.firstReplyHours === null
                  ? k.firstReplyNone
                  : k.firstReplyHours,
              ],
              [s.feedbackOpen, k.feedbackOpen],
              [s.dataRequestsOpen, k.dataRequestsOpen],
              [s.dataRequestsLate, k.dataRequestsLate],
            ]}
          />
          <Tile
            title={k.billing}
            hint={t.billingSoon}
            deltaLabel={t.delta30}
            lines={[
              [
                formatCents(data.billing.invoicedMonth, locale),
                k.invoicedMonth,
              ],
              [formatCents(data.billing.paidMonth, locale), k.paidMonth],
              [
                formatCents(data.billing.open, locale),
                k.open,
                dc("open", data.billing.open),
              ],
              [
                `${formatCents(data.billing.late, locale)} (${data.billing.lateCount})`,
                k.late,
                dc("late", data.billing.late),
              ],
              [
                data.billing.subscriptions,
                k.subscriptions,
                d("subscriptions", data.billing.subscriptions),
              ],
            ]}
          />
          <Tile
            title={k.compliance}
            lines={[
              [c.noPresident, k.noPresident],
              [c.noDpa, k.noDpa],
              [c.minorsWithoutGuardian, k.minorsWithoutGuardian],
              [c.terminationsPending, k.terminationsPending],
            ]}
          />
        </ul>
      </Fold>
      {/* Multi-sport, step 8d: the same figures per sport. */}
      <SportFiguresFold locale={locale} rows={data.bySport} />
      <Fold title={homeCopy[locale].trends}>
        {months.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.month}</th>
                  <th scope="col" className="num">
                    {k.clubs}
                  </th>
                  <th scope="col" className="num">
                    {k.players}
                  </th>
                  <th scope="col" className="num">
                    {k.active30}
                  </th>
                  <th scope="col" className="num">
                    {t.billing.figures.mrr}
                  </th>
                  <th scope="col" className="num">
                    {k.open}
                  </th>
                </tr>
              </thead>
              <tbody>
                {months.map((m) => {
                  const at = (key: string) =>
                    data.trends[key]?.series.find((x) => x.month === m.month)
                      ?.value;
                  return (
                    <tr key={m.month}>
                      <th scope="row">{m.month}</th>
                      <td className="num">{m.value}</td>
                      <td className="num">{at("players") ?? ""}</td>
                      <td className="num">{at("active30") ?? ""}</td>
                      <td className="num">
                        {at("mrr") !== undefined
                          ? formatCents(at("mrr")!, locale)
                          : ""}
                      </td>
                      <td className="num">
                        {at("open") !== undefined
                          ? formatCents(at("open")!, locale)
                          : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t.trendsNone}</p>
        )}
      </Fold>
      <ThresholdsFold
        key={JSON.stringify(th)}
        locale={locale}
        values={th}
        canEdit={data.canThresholds}
        busy={busy}
        save={(values, done) =>
          void post({ action: "thresholds", values }, done)
        }
      />
      <Card title={t.byCountry}>
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{t.organizations.country}</th>
                <th scope="col" className="num">
                  {k.federations}
                </th>
                <th scope="col" className="num">
                  {k.clubs}
                </th>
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
      <Card title={t.recentActions}>
        {data.recentActions.length ? (
          <ul className="plain-list">
            {data.recentActions.map((x) => (
              <li key={x.id}>
                {when(x.created_at)} · {t.actionKinds[x.kind] ?? x.kind} ·{" "}
                {x.operator}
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
