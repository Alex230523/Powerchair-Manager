"use client";
import { type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import { brusselsDay } from "@/lib/today";
import { formatCents } from "@/domains/dashboard/summary";
import { groupSalesCopy } from "./group-sales-copy";
import { Badge, Button, Card, DataTable } from "./ui";
import {
  saleBody,
  SaleFields,
  toCents,
  type Sale,
  type SalesView,
} from "./group-sales";

const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/** Une vente : ses chiffres, qui a quoi, les retours et ce qu'on peut y faire. */
export function GroupSaleCard({
  sale,
  view,
  locale,
  busy,
  send,
}: {
  sale: Sale;
  view: SalesView;
  locale: Locale;
  busy: boolean;
  send: (body: Record<string, unknown>, done: string) => Promise<boolean>;
}) {
  const t = groupSalesCopy[locale];
  const money = (c: number) => formatCents(c, locale);
  const day = (d: string) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-BE`, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(d + "T12:00:00Z"));
  const s = sale.summary;
  const writable = view.manage && !sale.closed_at;
  const slug = `group-sale-${sale.id}`;

  const give = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      d = new FormData(form);
    const [kind, id] = String(d.get("holder")).split(":");
    void send(
      {
        action: "allocate",
        saleId: sale.id,
        teamId: kind === "team" ? id : null,
        personId: kind === "person" ? id : null,
        quantity: Number(d.get("quantity")),
      },
      t.given,
    ).then((ok) => ok && form.reset());
  };
  const record = (e: FormEvent<HTMLFormElement>, allocationId: string) => {
    e.preventDefault();
    const form = e.currentTarget,
      d = new FormData(form);
    void send(
      {
        action: "return",
        allocationId,
        returnedQuantity: Number(d.get("returned") || 0),
        paidCents: toCents(d.get("paid")) ?? 0,
        method: String(d.get("method")),
        occurredOn: String(d.get("date")),
        note: String(d.get("note") ?? ""),
      },
      t.recorded,
    ).then((ok) => ok && form.reset());
  };
  const edit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void send(
      { ...saleBody(new FormData(e.currentTarget)), id: sale.id },
      t.saved,
    );
  };

  return (
    <Card
      title={sale.name}
      subtitle={`${sale.item_label} · ${fill(t.perUnit, { price: money(sale.unit_price_cents) })}`}
      id={slug}
      icon="package"
      actions={
        <>
          {sale.closed_at && <Badge tone="neutral">{t.closed}</Badge>}
          {view.manage && (
            <Button
              size="sm"
              variant="secondary"
              disabled={busy}
              onClick={() =>
                void send(
                  { action: "close", id: sale.id, closed: !sale.closed_at },
                  sale.closed_at ? t.reopened : t.closedDone,
                )
              }
            >
              {sale.closed_at ? t.reopen : t.close}
            </Button>
          )}
          {writable &&
            s.collectedCents === 0 &&
            sale.allocations.every((a) => a.returns.length === 0) && (
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void send({ action: "delete", id: sale.id }, t.removed)
                }
              >
                {t.remove}
              </Button>
            )}
        </>
      }
    >
      <dl className="group-sale-figures">
        <div>
          <dt>{t.stock}</dt>
          <dd>{s.inStock}</dd>
        </div>
        <div>
          <dt>{t.allocated}</dt>
          <dd>{s.allocated}</dd>
        </div>
        <div>
          <dt>{t.sold}</dt>
          <dd>{s.sold}</dd>
        </div>
        <div>
          <dt>{t.collected}</dt>
          <dd>{money(s.collectedCents)}</dd>
        </div>
        <div>
          <dt>{t.owed}</dt>
          <dd>{money(s.owedCents)}</dd>
        </div>
        <div>
          <dt>{t.profit}</dt>
          <dd>
            {s.profitCents === null ? (
              <span className="muted small">{t.profitUnknown}</span>
            ) : (
              money(s.profitCents)
            )}
          </dd>
        </div>
      </dl>

      {sale.allocations.length > 0 && (
        // Pas enfant direct du corps de carte : sa marge négative ne vaut que pour un tableau final.
        <div className="group-sale-table">
          <DataTable label={`${t.holders} · ${sale.name}`}>
            <thead>
              <tr>
                <th scope="col">{t.colHolder}</th>
                <th scope="col" className="num">
                  {t.colGiven}
                </th>
                <th scope="col" className="num">
                  {t.colReturned}
                </th>
                <th scope="col" className="num">
                  {t.colPaid}
                </th>
                <th scope="col" className="num">
                  {t.colOwed}
                </th>
              </tr>
            </thead>
            <tbody>
              {sale.allocations.map((a) => (
                <tr key={a.id}>
                  <th scope="row">{a.holder_name}</th>
                  <td className="num">{a.quantity}</td>
                  <td className="num">{a.balance.returned}</td>
                  <td className="num">{money(a.balance.paidCents)}</td>
                  <td className="num">
                    {money(a.balance.owedCents)}
                    {a.balance.overpaidCents > 0 && (
                      <div className="muted small">
                        {fill(t.overpaid, {
                          amount: money(a.balance.overpaidCents),
                        })}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      )}

      {sale.allocations.map((a) => (
        <div key={a.id} className="group-sale-holder">
          {a.returns.length > 0 && (
            <ul
              className="plain-list small"
              aria-label={`${t.history} · ${a.holder_name}`}
            >
              {a.returns.map((r) => (
                <li key={r.id}>
                  {a.holder_name} ·{" "}
                  {fill(t.returnLine, {
                    date: day(r.occurred_on),
                    returned: r.returned_quantity,
                    paid: money(r.paid_cents),
                    method: r.method === "cash" ? t.cash : t.transfer,
                  })}
                  {r.entry_no !== null && (
                    <span className="muted">
                      {" "}
                      · {fill(t.entry, { no: r.entry_no })}
                    </span>
                  )}
                  {r.cancelled_at ? (
                    <>
                      {" "}
                      <Badge tone="neutral">{t.cancelledTag}</Badge>
                    </>
                  ) : (
                    writable && (
                      <>
                        {" "}
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          onClick={() =>
                            void send(
                              { action: "cancelReturn", id: r.id },
                              t.cancelled,
                            )
                          }
                        >
                          {t.cancel}
                        </Button>
                      </>
                    )
                  )}
                </li>
              ))}
            </ul>
          )}
          {writable && (
            <details>
              <summary>{fill(t.newReturn, { holder: a.holder_name })}</summary>
              <form className="accounts-step" onSubmit={(e) => record(e, a.id)}>
                <label>
                  {t.returned}
                  <input
                    name="returned"
                    type="number"
                    min={0}
                    max={a.balance.kept}
                    defaultValue={0}
                  />
                </label>
                <label>
                  {t.paid}
                  <input
                    name="paid"
                    inputMode="decimal"
                    pattern="[0-9]+([.,][0-9]{1,2})?"
                    defaultValue={(a.balance.owedCents / 100).toFixed(2)}
                  />
                </label>
                <label>
                  {t.method}
                  <select name="method" className="select" defaultValue="cash">
                    <option value="cash">{t.cash}</option>
                    <option value="transfer">{t.transfer}</option>
                  </select>
                </label>
                <label>
                  {t.date}
                  <input
                    name="date"
                    type="date"
                    required
                    defaultValue={brusselsDay()}
                  />
                </label>
                <label>
                  {t.note}
                  <input name="note" maxLength={300} />
                </label>
                <Button disabled={busy}>{t.record}</Button>
              </form>
              {a.returns.length === 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() =>
                    void send({ action: "unallocate", id: a.id }, t.takenBack)
                  }
                >
                  {t.takeBack}
                </Button>
              )}
            </details>
          )}
        </div>
      ))}

      {writable && s.inStock > 0 && (
        <form
          className="accounts-step"
          onSubmit={give}
          aria-label={`${t.give} · ${sale.name}`}
        >
          <label>
            {t.holder}
            <select name="holder" className="select" required>
              <optgroup label={t.teams}>
                {view.teams.map((x) => (
                  <option key={x.id} value={`team:${x.id}`}>
                    {x.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label={t.people}>
                {view.people.map((x) => (
                  <option key={x.id} value={`person:${x.id}`}>
                    {x.full_name}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          <label>
            {t.howMany}
            <input
              name="quantity"
              type="number"
              required
              min={1}
              max={s.inStock}
            />
          </label>
          <Button disabled={busy}>{t.give}</Button>
        </form>
      )}

      {writable && (
        <details>
          <summary>{t.edit}</summary>
          <form className="accounts-step" onSubmit={edit}>
            <SaleFields locale={locale} sale={sale} />
            <Button disabled={busy}>{t.save}</Button>
          </form>
        </details>
      )}
    </Card>
  );
}
