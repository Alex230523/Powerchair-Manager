"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { unpaidView } from "@/domains/billing/hub-money";
import { formatCents } from "@/domains/dashboard/summary";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill, Tile } from "./shared";
import { moneyCopy } from "./money-copy";

type Unpaid = Awaited<ReturnType<typeof unpaidView>>;

/** Hub, step 8: « Impayés », every late invoice of the platform, by organisation. */
export function UnpaidView({
  locale,
  day,
}: {
  locale: Locale;
  day: (iso: string) => string;
}) {
  const t = moneyCopy[locale].unpaid;
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<Unpaid>(
    "/api/console/billing?view=unpaid",
    failure,
  );
  const { busy, message, post } = usePost(
    "/api/console/billing",
    reload,
    setError,
    failure,
  );
  const [paying, setPaying] = useState<string | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const money = (c: number) => formatCents(c, locale);
  return (
    <div className="stack">
      <p className="muted">{t.intro}</p>
      {!data.canBill && <p className="muted small">{t.readOnly}</p>}
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <ul className="console-tiles">
        <Tile
          title={t.total}
          lines={[
            [money(data.total), t.total],
            [money(data.buckets.d30), t.buckets.d30],
            [money(data.buckets.d60), t.buckets.d60],
            [money(data.buckets.older), t.buckets.older],
          ]}
        />
      </ul>
      {data.organizations.length === 0 && <p className="muted">{t.none}</p>}
      {data.organizations.map((o) => (
        <Card
          key={o.id}
          title={`${o.name} · ${money(o.total_cents)}`}
          subtitle={fill(t.oldest, { n: o.oldest_days })}
        >
          <p>
            <Link href={`/${locale}/console/organizations/${o.id}`}>
              {o.name}
            </Link>{" "}
            {o.suspended && <Badge tone="danger">{t.suspended}</Badge>}
          </p>
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.columns.number}</th>
                  <th scope="col" className="num">
                    {t.columns.amount}
                  </th>
                  <th scope="col">{t.columns.due}</th>
                  <th scope="col" className="num">
                    {t.columns.late}
                  </th>
                  <th scope="col" className="num">
                    {t.columns.reminders}
                  </th>
                  <th scope="col">{t.columns.next}</th>
                  {data.canBill && (
                    <th scope="col" className="sr-only">
                      {t.remind}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {o.invoices.map((i) => (
                  <tr key={i.id}>
                    <th scope="row">{i.number}</th>
                    <td className="num">{money(i.amount_cents)}</td>
                    <td>{day(i.due_on)}</td>
                    <td className="num">{fill(t.days, { n: i.days_late })}</td>
                    <td className="num">{i.reminders} / 3</td>
                    <td>
                      {i.next_reminder_on
                        ? day(i.next_reminder_on)
                        : t.remindersDone}
                    </td>
                    {data.canBill && (
                      <td>
                        <div className="actions">
                          {i.reminders < 3 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={busy}
                              onClick={() =>
                                void post(
                                  { action: "remind", id: i.id },
                                  t.reminded,
                                )
                              }
                            >
                              {t.remind}
                              <span className="sr-only"> : {i.number}</span>
                            </Button>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            disabled={busy}
                            onClick={() =>
                              setPaying(paying === i.id ? null : i.id)
                            }
                            aria-expanded={paying === i.id}
                          >
                            {t.paid}
                            <span className="sr-only"> : {i.number}</span>
                          </Button>
                        </div>
                        {paying === i.id && (
                          <form
                            className="hub-journal-filters"
                            onSubmit={(e) => {
                              e.preventDefault();
                              const paidOn = String(
                                new FormData(e.currentTarget).get("paidOn") ??
                                  "",
                              );
                              void post(
                                { action: "paid", id: i.id, paidOn },
                                t.paidDone,
                              ).then((ok) => ok && setPaying(null));
                            }}
                          >
                            <label>
                              {t.paidOn}
                              <input
                                name="paidOn"
                                type="date"
                                required
                                defaultValue={data.today}
                                max={data.today}
                              />
                            </label>
                            <Button type="submit" size="sm" disabled={busy}>
                              {t.paid}
                            </Button>
                          </form>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ))}
    </div>
  );
}
