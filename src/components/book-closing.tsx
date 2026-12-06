"use client";
import { type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { accountsView } from "@/domains/accounts/service";
import { bookCopy } from "./book-copy";
import { Badge, Button, Card } from "./ui";
import { Icon } from "./icons";

type View = Awaited<ReturnType<typeof accountsView>>;
const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? v[k] : m));

/**
 * Finances aux normes ASBL, étape 1 : la clôture des périodes et le livre
 * légal. Clôturer est le geste courant ; rouvrir reste replié, parce qu'il
 * ne sert qu'à corriger une erreur et demande un motif.
 */
export function BookClosing({
  locale,
  data,
  busy,
  send,
  day,
}: {
  locale: Locale;
  data: View;
  busy: boolean;
  send: (body: Record<string, unknown>, done: string) => Promise<boolean>;
  day: (d: string | null) => string;
}) {
  const b = bookCopy[locale];
  const lock = data.lock;
  const submit = (e: FormEvent<HTMLFormElement>, action: "closePeriod" | "reopenPeriod") => {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const until = String(d.get("until") ?? "") || null;
    const body = action === "closePeriod" ? { action, until } : { action, until, reason: String(d.get("reason") ?? "") };
    void send(body, action === "closePeriod" ? b.closed : b.reopened).then((ok) => ok && form.reset());
  };
  return (
    <Card title={b.title} subtitle={b.intro} id="accounts-closing" icon="lock" className="no-print">
      <p>
        {lock.until ? (
          <Badge tone="success" dot>
            {fill(b.state, { date: day(lock.until) })}
          </Badge>
        ) : (
          <span className="muted">{b.stateNone}</span>
        )}
      </p>
      {lock.approvedThrough && <p className="muted small">{fill(b.approvedThrough, { date: day(lock.approvedThrough) })}</p>}
      {data.can.manage && (
        <form className="accounts-step" onSubmit={(e) => submit(e, "closePeriod")}>
          <label>
            {b.closeUntil}
            <input name="until" type="date" required max={data.today} defaultValue={lock.until && lock.until >= lock.suggestion ? undefined : lock.suggestion} aria-describedby="closing-help" />
          </label>
          <Button disabled={busy} icon="lock">
            {b.close}
          </Button>
          <p id="closing-help" className="muted small">
            {b.closeHelp}
          </p>
        </form>
      )}
      <p>
        <a className="button secondary" href={`/api/accounts/book?year=${data.year.from}&locale=${locale}`} download>
          <Icon name="download" size={16} /> {b.bookDownload}
        </a>
      </p>
      <p className="muted small">{b.bookHelp}</p>
      {data.can.manage && lock.until && (
        <details className="closing-reopen">
          <summary>{b.reopenTitle}</summary>
          <p className="muted small">{b.reopenHelp}</p>
          <form className="accounts-step" onSubmit={(e) => submit(e, "reopenPeriod")}>
            <label>
              {b.reopenUntil} <span className="muted small">({b.reopenAll})</span>
              <input name="until" type="date" max={lock.until} />
            </label>
            <label>
              {b.reason}
              <input name="reason" required minLength={10} maxLength={500} />
            </label>
            <Button variant="secondary" disabled={busy}>
              {b.reopen}
            </Button>
          </form>
        </details>
      )}
      {lock.history.length > 0 && (
        <details className="closing-history">
          <summary>{b.history}</summary>
          <ul className="plain-list">
            {lock.history.map((h) => (
              <li key={h.id}>
                <span className="muted small">{day(h.created_at.slice(0, 10))}</span>{" "}
                {h.action === "close"
                  ? fill(b.historyClose, { who: h.author, to: day(h.locked_until) })
                  : h.locked_until
                    ? fill(b.historyReopen, { who: h.author, to: day(h.locked_until), from: day(h.previous_until) })
                    : fill(b.historyReopenAll, { who: h.author, from: day(h.previous_until) })}
                {h.reason && <span className="muted"> · « {h.reason} »</span>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}
