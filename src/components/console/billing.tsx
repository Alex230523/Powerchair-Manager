"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { billingView } from "@/domains/billing/service";
import { planBases, planPeriods } from "@/domains/billing/schema";
import { formatCents } from "@/domains/dashboard/summary";
import { Modal } from "../modal";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { DiscountsCard } from "../console-independent";
import { independentCopy } from "../independent-copy";
import { fill, Tile, nextDay } from "./shared";

type Billing = Awaited<ReturnType<typeof billingView>>;

/** Console, step 4 (05/11/2026): plans, subscriptions, invoices and reminders. */
export function BillingView({ locale, day, open }: { locale: Locale; day: (iso: string) => string; open: (id: string) => void }) {
  const t = consoleCopy[locale],
    b = t.billing;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [state, setState] = useState("");
  const [country, setCountry] = useState("");
  const { data, error, setError, reload } = useData<Billing>(`/api/console/billing?state=${state}&country=${country}`, failure);
  const { busy, message, post } = usePost("/api/console/billing", reload, setError, failure);
  const [editing, setEditing] = useState<Billing["plans"][number] | "new" | null>(null);
  const [invoicing, setInvoicing] = useState<string | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [applying, setApplying] = useState<string | null>(null);
  const x = independentCopy[locale].discounts;
  const money = (c: number) => formatCents(c, locale);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const f = data.figures;
  const tone = { draft: "neutral", sent: "warning", paid: "success", cancelled: "neutral" } as const;
  const plan = editing === "new" ? null : editing;
  return (
    <div className="stack">
      <p className="muted">{b.intro}</p>
      <p className="muted small">{data.mollie === "live" ? b.mollieOn : data.mollie === "test" ? b.mollieTest : b.mollieOff}</p>
      {!data.canBill && <p className="muted small">{b.readOnly}</p>}
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <ul className="console-tiles">
        <Tile title={t.tiles.billing} hint={b.reminderSteps} lines={[[money(f.mrr), b.figures.mrr], [money(f.invoicedMonth), b.figures.invoicedMonth], [money(f.paidMonth), b.figures.paidMonth], [money(f.open), b.figures.open], [`${money(f.late)} (${f.lateCount})`, b.figures.late]]} />
      </ul>
      <Card title={b.plans} actions={data.canBill ? <Button type="button" icon="plus" size="sm" onClick={() => setEditing("new")}>{b.planAdd}</Button> : undefined}>
        {data.plans.length ? (
          <ul className="plain-list">
            {data.plans.map((pl) => (
              <li key={pl.id} className="console-plan">
                <span>
                  <strong>{pl.name}</strong> <code>{pl.code}</code> · {money(pl.amount_cents)} {b.periods[pl.period].toLowerCase()} · {b.bases[pl.basis].toLowerCase()} · {fill(b.subscribers, { n: pl.subscribers })}{" "}
                  <Badge tone={pl.active ? "success" : "neutral"}>{pl.active ? b.active : b.inactive}</Badge>
                </span>
                {data.canBill && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(pl)}>
                    {b.planEdit}
                    <span className="sr-only"> : {pl.name}</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{b.plansNone}</p>
        )}
      </Card>
      <Card title={b.subscriptions}>
        {data.subscriptions.length ? (
          <ul className="plain-list">
            {data.subscriptions.map((su) => (
              <li key={su.id} className="console-plan">
                <span>
                  <button type="button" className="text-button name-link" onClick={() => open(su.organization_id)}>
                    {su.organization}
                  </button>{" "}
                  · {su.plan} · {money(su.amount_cents)} {b.periods[su.period].toLowerCase()} · {su.ended_on ? fill(b.ended, { day: day(su.ended_on) }) : su.last_invoiced_to ? fill(b.lastInvoiced, { day: day(su.last_invoiced_to) }) : b.neverInvoiced}
                  {su.trial_ends_on && !su.last_invoiced_to ? ` · ${fill(x.trialUntil, { day: day(su.trial_ends_on) })}` : ""}
                  {su.auto_invoice ? ` · ${x.auto}` : ""}
                  {su.discount_code ? ` · ${fill(x.withCode, { code: su.discount_code })}` : ""}
                </span>
                {data.canBill && !su.ended_on && !su.discount_code && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setApplying(applying === su.id ? null : su.id)} aria-expanded={applying === su.id}>
                    {x.apply}
                    <span className="sr-only"> : {su.organization}</span>
                  </Button>
                )}
                {applying === su.id && (
                  <form
                    className="console-invoice-form"
                    aria-label={fill(x.applyFor, { org: su.organization })}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void post({ action: "applyDiscount", subscriptionId: su.id, code: String(new FormData(e.currentTarget).get("code") ?? "").trim().toUpperCase() }, x.applied).then((ok) => ok && setApplying(null));
                    }}
                  >
                    <label>
                      {x.code}
                      <input name="code" required pattern="[A-Za-z0-9\-]{4,30}" maxLength={30} autoCapitalize="characters" spellCheck={false} />
                    </label>
                    <Button size="sm" disabled={busy}>
                      {x.apply}
                    </Button>
                  </form>
                )}
                {data.canBill && !su.ended_on && (
                  <Button type="button" variant="secondary" size="sm" onClick={() => setInvoicing(invoicing === su.id ? null : su.id)} aria-expanded={invoicing === su.id}>
                    {b.invoiceFor}
                    <span className="sr-only"> : {su.organization}</span>
                  </Button>
                )}
                {invoicing === su.id && (
                  <form
                    className="stack-form console-invoice-form"
                    aria-label={b.invoiceFor}
                    onSubmit={(e) => {
                      e.preventDefault();
                      const d = new FormData(e.currentTarget);
                      void post({ action: "invoice", subscriptionId: su.id, periodFrom: String(d.get("from")), periodTo: String(d.get("to")), dueDays: Number(d.get("dueDays")) }, b.invoiceCreated).then((ok) => ok && setInvoicing(null));
                    }}
                  >
                    <div className="form-grid">
                      <label>
                        {b.periodFrom}
                        <input name="from" type="date" required defaultValue={su.last_invoiced_to ? nextDay(su.last_invoiced_to) : su.started_on} />
                      </label>
                      <label>
                        {b.periodTo}
                        <input name="to" type="date" required defaultValue={data.today} />
                      </label>
                      <label>
                        {b.dueDays}
                        <input name="dueDays" type="number" min={0} max={120} defaultValue={30} required />
                      </label>
                    </div>
                    <p>
                      <Button disabled={busy}>{b.createInvoice}</Button>
                    </p>
                  </form>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{b.subscriptionsNone}</p>
        )}
      </Card>
      <DiscountsCard locale={locale} discounts={data.discounts} canBill={data.canBill} busy={busy} post={post} day={day} />
      <Card title={b.invoices}>
        <div className="toolbar-filters">
          <label>
            {b.filterState}
            <select value={state} onChange={(e) => setState(e.target.value)}>
              <option value="">{b.allStates}</option>
              {(["draft", "sent", "paid", "cancelled"] as const).map((st) => (
                <option key={st} value={st}>
                  {b.states[st]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t.organizations.country}
            <select value={country} onChange={(e) => setCountry(e.target.value)}>
              <option value="">{t.organizations.allCountries}</option>
              {[...new Set(data.subscriptions.map((x) => x.country))].sort().map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>
        {data.invoices.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{b.columns.number}</th>
                  <th scope="col">{b.columns.organization}</th>
                  <th scope="col">{b.columns.label}</th>
                  <th scope="col" className="num">{b.columns.amount}</th>
                  <th scope="col">{b.columns.issued}</th>
                  <th scope="col">{b.columns.due}</th>
                  <th scope="col">{b.columns.state}</th>
                  <th scope="col" className="num">{b.columns.reminders}</th>
                  {data.canBill && <th scope="col"></th>}
                </tr>
              </thead>
              <tbody>
                {data.invoices.map((i) => (
                  <tr key={i.id}>
                    <th scope="row">{i.number}</th>
                    <td>
                      <button type="button" className="text-button name-link" onClick={() => open(i.organization_id)}>
                        {i.organization}
                      </button>
                    </td>
                    <td>{i.label}</td>
                    <td className="num">{money(i.amount_cents)}</td>
                    <td>{day(i.issued_on)}</td>
                    <td>{day(i.due_on)}</td>
                    <td>
                      <Badge tone={i.late ? "danger" : tone[i.state]}>{i.late ? b.late : b.states[i.state]}</Badge>
                      {i.paid_on && <span className="muted small"> {b.paid.toLowerCase()} {day(i.paid_on)}{i.paid_via ? ` (${b.paidVia[i.paid_via]})` : ""}</span>}
                      {i.state !== "draft" && (
                        <>
                          {" "}
                          <a className="text-button" href={`/api/console/billing?ubl=${i.id}`}>
                            {b.ubl}
                            <span className="sr-only"> : {i.number}</span>
                          </a>
                        </>
                      )}
                    </td>
                    <td className="num">{i.reminders}</td>
                    {data.canBill && (
                      <td>
                        <span className="console-row-actions">
                          {i.state === "draft" && (
                            <>
                              <Button type="button" size="sm" disabled={busy} onClick={() => void post({ action: "send", id: i.id }, b.sent)}>
                                {b.send}
                                <span className="sr-only"> : {i.number}</span>
                              </Button>
                              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "cancel", id: i.id }, b.cancelled)}>
                                {b.cancel}
                                <span className="sr-only"> : {i.number}</span>
                              </Button>
                            </>
                          )}
                          {i.state === "sent" && (
                            <>
                              <Button type="button" size="sm" disabled={busy} onClick={() => setPaying(paying === i.id ? null : i.id)} aria-expanded={paying === i.id}>
                                {b.markPaid}
                                <span className="sr-only"> : {i.number}</span>
                              </Button>
                              <Button type="button" variant="secondary" size="sm" disabled={busy || i.reminders >= 3} onClick={() => void post({ action: "remind", id: i.id }, b.reminded)}>
                                {b.remind}
                                <span className="sr-only"> : {i.number}</span>
                              </Button>
                              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "cancel", id: i.id }, b.cancelled)}>
                                {b.cancel}
                                <span className="sr-only"> : {i.number}</span>
                              </Button>
                            </>
                          )}
                        </span>
                        {paying === i.id && (
                          <form
                            className="console-invoice-form"
                            aria-label={b.markPaid}
                            onSubmit={(e) => {
                              e.preventDefault();
                              void post({ action: "paid", id: i.id, paidOn: String(new FormData(e.currentTarget).get("paidOn")) }, b.markedPaid).then((ok) => ok && setPaying(null));
                            }}
                          >
                            <label>
                              {b.paidOn}
                              <input name="paidOn" type="date" required defaultValue={data.today} />
                            </label>
                            <Button size="sm" disabled={busy}>
                              {b.markPaid}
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
        ) : (
          <p className="muted">{b.invoicesNone}</p>
        )}
      </Card>
      {editing && (
        <Modal title={plan ? b.planEdit : b.planAdd} close={() => setEditing(null)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void post(
                {
                  action: "plan",
                  id: plan?.id ?? null,
                  code: String(d.get("code")),
                  name: String(d.get("name")),
                  amountCents: Math.round(Number(String(d.get("amount")).replace(",", ".")) * 100),
                  period: String(d.get("period")),
                  basis: String(d.get("basis")),
                  active: d.get("active") === "on",
                },
                b.saved,
              ).then((ok) => ok && setEditing(null));
            }}
          >
            <div className="form-grid">
              <label>
                {b.code}
                <input name="code" required pattern="[a-z0-9-]{2,40}" defaultValue={plan?.code ?? ""} />
              </label>
              <label>
                {b.name}
                <input name="name" required minLength={2} maxLength={120} defaultValue={plan?.name ?? ""} />
              </label>
              <label>
                {b.amount}
                <input name="amount" inputMode="decimal" required pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={plan ? (plan.amount_cents / 100).toFixed(2) : ""} />
              </label>
              <label>
                {b.period}
                <select name="period" defaultValue={plan?.period ?? "year"}>
                  {planPeriods.map((pe) => (
                    <option key={pe} value={pe}>
                      {b.periods[pe]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {b.basis}
                <select name="basis" defaultValue={plan?.basis ?? "organization"}>
                  {planBases.map((ba) => (
                    <option key={ba} value={ba}>
                      {b.bases[ba]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check">
                <input name="active" type="checkbox" defaultChecked={plan?.active ?? true} /> {b.active}
              </label>
            </div>
            <p className="actions">
              <Button disabled={busy}>{b.save}</Button>
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                {t.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </div>
  );
}
