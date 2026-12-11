"use client";
import { useCallback } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleSupervision } from "@/domains/console/service";
import type { reportsView } from "@/domains/console/metrics";
import { formatCents } from "@/domains/dashboard/summary";
import { formatBytes as bytes } from "@/domains/storage/summary";
import { consoleCopy } from "../console-copy";
import { technicalCopy } from "./technical-copy";
import { DataKeyCard } from "./data-key";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { tag, fill } from "./shared";

type Supervision = Awaited<ReturnType<typeof consoleSupervision>>;
type Reports = Awaited<ReturnType<typeof reportsView>>;

export function SupervisionView({ locale, when, day }: { locale: Locale; when: (iso: string) => string; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    s = t.supervision;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error } = useData<Supervision>("/api/console?view=supervision", failure);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const b = technicalCopy[locale].backups,
    run = (x: { ok: boolean; finishedAt: string } | null, late: boolean) =>
      x ? (
        <>
          {when(x.finishedAt)} <Badge tone={x.ok ? "success" : "danger"}>{x.ok ? b.ok : b.failed}</Badge> {late && <Badge tone="warning">{b.late}</Badge>}
        </>
      ) : (
        <Badge tone="warning">{b.never}</Badge>
      );
  return (
    <div className="stack">
      {/* Hub, step 7: the backups, first, because a missing copy is the one fault that cannot be made up afterwards. */}
      <Card title={b.title}>
        <dl className="facts">
          <dt>{b.backup}</dt>
          <dd>{run(data.backups.backup, data.backups.backupLate)}</dd>
          <dt>{b.restore}</dt>
          <dd>{run(data.backups.restore, data.backups.restoreLate)}</dd>
        </dl>
        <p className="muted small">{b.howTo}</p>
      </Card>
      {/* Chiffrement, étape 5 : la clé des données, juste après les sauvegardes qui en dépendent. */}
      <DataKeyCard locale={locale} data={data.dataKey} when={when} />
      <Card title={s.jobs}>
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{s.jobColumns.job}</th>
                <th scope="col">{s.jobColumns.every}</th>
                <th scope="col">{s.jobColumns.lastRun}</th>
                <th scope="col">{s.jobColumns.lastOk}</th>
                <th scope="col">{s.jobColumns.state}</th>
              </tr>
            </thead>
            <tbody>
              {data.jobs.map((j) => (
                <tr key={j.job}>
                  <th scope="row">{j.job}</th>
                  <td>{fill(s.minutes, { n: j.every })}</td>
                  <td>{j.lastRun ? when(j.lastRun) : s.never}</td>
                  <td>{j.lastOk ? when(j.lastOk) : s.never}</td>
                  <td>{j.late ? <Badge tone="danger">{s.late}</Badge> : <Badge tone="success">{s.ok}</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title={s.mails}>
        {data.mails.length ? (
          <ul className="plain-list">
            {data.mails.map((m) => (
              <li key={m.state}>
                {m.state} : {m.n}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{s.mailsNone}</p>
        )}
      </Card>
      <Card title={s.storage}>
        {data.storage.length ? (
          <ul className="plain-list">
            {data.storage.map((x) => (
              <li key={x.id}>
                {x.name} · {bytes(x.bytes, locale)} · {fill(s.files, { n: x.files })}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{s.storageNone}</p>
        )}
      </Card>
      <Card title={s.migrations}>
        {data.migrations.length ? (
          <ul className="plain-list">
            {data.migrations.map((m) => (
              <li key={m.name}>
                {m.name} · {when(m.applied_at)}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{s.migrationsNone}</p>
        )}
      </Card>
      <Card title={s.feedback}>
        {data.feedback.length ? (
          <ul className="plain-list">
            {data.feedback.map((f) => (
              <li key={f.id}>
                {day(f.created_at)} · {s.feedbackKinds[f.kind] ?? f.kind} · {s.feedbackStates[f.state] ?? f.state}
                {f.issue_number ? ` · ${fill(s.issue, { n: f.issue_number })}` : ""}
                {f.organization ? ` · ${f.organization}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{s.feedbackNone}</p>
        )}
      </Card>
      <Card title={s.dataRequests}>
        {data.dataRequests.length ? (
          <ul className="plain-list">
            {data.dataRequests.map((d) => (
              <li key={d.id}>
                {d.organization} · {s.dataRequestKinds[d.kind] ?? d.kind} · {s.dataRequestStates[d.status] ?? d.status} · {fill(s.dueOn, { day: day(d.due_on) })}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{s.dataRequestsNone}</p>
        )}
      </Card>
      <Card title={s.security} id="console-security">
        <p className="muted small">{s.securityIntro}</p>
        <p>
          {(["critical", "warning", "info"] as const).map((sev) => (
            <span key={sev}>
              <Badge tone={sev === "critical" ? "danger" : sev === "warning" ? "warning" : "neutral"}>{fill(s.securityDay[sev], { n: data.security.day.find((d) => d.severity === sev)?.n ?? 0 })}</Badge>{" "}
            </span>
          ))}
        </p>
        {data.security.alerts.length > 0 && (
          <>
            <h3>{s.securityAlerts}</h3>
            <ul className="plain-list">
              {data.security.alerts.map((a) => (
                <li key={a.rule + a.sent_at}>
                  {when(a.sent_at)} · {s.securityRules[a.rule] ?? a.rule} · {fill(s.securityAlertLine, { n: a.events, r: a.recipients })}
                </li>
              ))}
            </ul>
          </>
        )}
        {data.security.events.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <caption className="sr-only">{s.security}</caption>
              <thead>
                <tr>
                  <th scope="col">{s.securityColumns.when}</th>
                  <th scope="col">{s.securityColumns.kind}</th>
                  <th scope="col">{s.securityColumns.who}</th>
                  <th scope="col">{s.securityColumns.source}</th>
                </tr>
              </thead>
              <tbody>
                {data.security.events.map((e) => (
                  <tr key={e.id}>
                    <td>{when(e.created_at)}</td>
                    <td>
                      <Badge tone={e.severity === "critical" ? "danger" : e.severity === "warning" ? "warning" : "neutral"}>{s.securityKinds[e.kind] ?? e.kind}</Badge>
                    </td>
                    <td>{[e.actor, e.organization].filter(Boolean).join(" · ")}</td>
                    <td>
                      <code>{e.source ? e.source.slice(0, 8) : ""}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{s.securityNone}</p>
        )}
      </Card>
      <ReportsCard locale={locale} day={day} />
    </div>
  );
}

/** Series A: the monthly reports, downloaded or generated again. */
function ReportsCard({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    r = t.reports;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Reports>("/api/console/reports", failure);
  const { busy, message, post } = usePost("/api/console/reports", reload, setError, failure);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const monthLabel = (iso: string) => new Intl.DateTimeFormat(tag(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
  const missing = data.months.filter((m) => !data.reports.some((x) => x.month === m));
  return (
    <Card title={r.title} id="console-reports">
      <p className="muted">{r.intro}</p>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {data.reports.length ? (
        <ul className="plain-list">
          {data.reports.map((x) => (
            <li key={x.id} className="console-plan">
              <span>
                <strong>{fill(r.monthOf, { month: monthLabel(x.month) })}</strong> · {day(x.generated_at)}
                <br />
                <span className="muted small">
                  {fill(r.line, { clubs: x.summary.end.clubs ?? 0, players: x.summary.end.players ?? 0, invoiced: formatCents(x.summary.billing.invoiced, locale), collected: formatCents(x.summary.billing.collected, locale), interventions: x.summary.interventions })}
                </span>
              </span>
              <a className="button secondary sm" href={`/api/console/reports?id=${x.id}`}>
                {r.download}
                <span className="sr-only"> : {monthLabel(x.month)}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{r.none}</p>
      )}
      {missing.slice(0, 3).map((m) => (
        <p key={m}>
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ month: m }, r.generated)}>
            {fill(r.generate, { month: monthLabel(m) })}
          </Button>
        </p>
      ))}
    </Card>
  );
}
