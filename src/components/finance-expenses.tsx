"use client";
import Link from "next/link";
import { useCallback, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { claimsView } from "@/domains/expenses/service";
import { claimCategories } from "@/domains/expenses/schema";
import { formatCents } from "@/domains/dashboard/summary";
import { formatIban } from "@/lib/iban";
import { expensesCopy } from "./expenses-copy";
import { financeCopy } from "./finance-copy";
import { errors } from "./access-copy";
import { useData, usePost } from "./use-api";
import { Badge, Button, Card, DataTable, EmptyState, PageHeader } from "./ui";
import { FinanceNav } from "./finance-nav";
import { Icon } from "./icons";
import { claimTone } from "./my-expenses";
import { ClaimDetail, VolunteerRegimes } from "./volunteer-allowance";
import { volunteerCopy } from "./volunteer-copy";

type View = Awaited<ReturnType<typeof claimsView>>;
type Claim = View["claims"][number];
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/**
 * Finances aux normes ASBL, étape 2 : la trésorerie décide des notes de
 * frais (quatre yeux, seuil de la présidence), les rembourse en un fichier
 * SEPA à importer dans la banque, puis les marque payées : chacune devient
 * une dépense numérotée au livre, avec sa pièce.
 */
export function FinanceExpenses({ locale }: { locale: Locale }) {
  const x = expensesCopy[locale],
    f = financeCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, denied, reload } = useData<View>("/api/finance/expenses", failure);
  const { busy, message, post } = usePost("/api/finance/expenses", reload, setError, failure);
  const [picked, setPicked] = useState<string[]>([]);
  const money = (c: number) => formatCents(c, locale);
  const day = (d: string) => new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-BE`, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d.slice(0, 10) + "T12:00:00Z"));
  if (!data)
    return (
      <main id="main" className="access expenses">
        <PageHeader title={x.title} />
        {denied ? <EmptyState icon="lock" title={errors.FORBIDDEN?.[locale] ?? ""} /> : error ? <p role="alert">{error}</p> : <p role="status">…</p>}
      </main>
    );
  const send = (body: Record<string, unknown>, done: string) => post({ organizationId: data.organization_id, ...body }, done);
  const waiting = data.claims.filter((k) => k.status === "submitted");
  const toPay = data.claims.filter((k) => k.status === "approved");
  const history = data.claims.filter((k) => !["submitted", "approved"].includes(k.status));
  const chosen = picked.filter((id) => toPay.some((k) => k.id === id));
  const decide = (e: FormEvent<HTMLFormElement>, k: Claim) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "reject" ? "reject" : "approve";
    const note = String(d.get("note") ?? "").trim();
    // Un refus se justifie : la personne lira pourquoi.
    if (action === "reject" && note.length < 5) return setError(x.rejectReason);
    void send(action === "approve" ? { action, id: k.id, category: String(d.get("category")), note } : { action, id: k.id, note }, action === "approve" ? x.approved : x.rejected);
  };
  const batch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    void send({ action: "createBatch", ids: chosen, bankAccountId: String(d.get("bankAccountId")), executionDate: String(d.get("executionDate")) }, x.batchCreated).then((ok) => ok && setPicked([]));
  };
  const who = (k: Claim) => (
    <>
      {k.claimant}
      <div className="muted small">
        {k.payee_name} · {formatIban(k.payee_iban)}
      </div>
    </>
  );
  return (
    <main id="main" className="access expenses">
      <PageHeader
        title={x.title}
        subtitle={x.intro}
        actions={
          <Link className="button secondary" href={`/${locale}/expenses`}>
            <Icon name="funding" size={16} /> {x.openMine}
          </Link>
        }
      />
      <FinanceNav locale={locale} current="expenses" />
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <p className="muted small">
        <Icon name="shield" size={14} /> {x.fourEyes} {fill(x.thresholdState, { amount: money(data.thresholdCents) })}
      </p>

      <Card title={x.toDecide} id="expenses-decide" icon="inbox" actions={waiting.length > 0 ? <Badge tone="info">{waiting.length}</Badge> : undefined}>
        {waiting.length === 0 ? (
          <p className="muted">{x.toDecideEmpty}</p>
        ) : (
          <ul className="plain-list expense-decide">
            {waiting.map((k) => (
              <li key={k.id} className="expense-item">
                <div>
                  <strong>{k.label}</strong> · {money(k.amount_cents)}
                  <ClaimDetail claim={k} locale={locale} />
                  <div className="muted small">
                    {day(k.spent_on)} · {who(k)}
                  </div>
                  {k.file && (
                    <a href={`/api/expenses/file/${k.id}`} target="_blank" rel="noopener">
                      {x.seeFile}
                    </a>
                  )}
                </div>
                {k.blocker ? (
                  <p className="muted small">
                    <Icon name="lock" size={14} /> {x.blockers[k.blocker]}
                  </p>
                ) : (
                  data.manage && (
                    <form className="expense-decision" onSubmit={(e) => decide(e, k)}>
                      <label>
                        {x.category}
                        <select name="category" defaultValue={k.category}>
                          {claimCategories.map((c) => (
                            <option key={c} value={c}>
                              {f.categories[c] ?? c}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        {x.note} / {x.rejectReason}
                        <input name="note" maxLength={500} />
                      </label>
                      <span className="row-actions">
                        <Button name="decision" value="approve" disabled={busy} icon="check">
                          {x.approve}
                        </Button>
                        <Button name="decision" value="reject" variant="secondary" disabled={busy}>
                          {x.reject}
                        </Button>
                      </span>
                    </form>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={x.toPay} subtitle={x.toPayHelp} id="expenses-pay" icon="funding">
        {toPay.length === 0 ? (
          <p className="muted">{x.toPayEmpty}</p>
        ) : (
          <>
            <DataTable label={x.toPay}>
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">{fill(x.select, { what: "" })}</span>
                  </th>
                  <th scope="col">{x.colDate}</th>
                  <th scope="col">{x.colWhat}</th>
                  <th scope="col">{x.colWho}</th>
                  <th scope="col" className="num">
                    {x.colAmount}
                  </th>
                </tr>
              </thead>
              <tbody>
                {toPay.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <input
                        type="checkbox"
                        aria-label={fill(x.select, { what: k.label })}
                        checked={chosen.includes(k.id)}
                        disabled={!data.manage}
                        onChange={(e) => setPicked((p) => (e.target.checked ? [...p, k.id] : p.filter((i) => i !== k.id)))}
                      />
                    </td>
                    <td>{day(k.spent_on)}</td>
                    <td>
                      {k.label}
                      <ClaimDetail claim={k} locale={locale} />
                      <div className="muted small">{f.categories[k.category] ?? k.category}</div>
                    </td>
                    <td>{who(k)}</td>
                    <td className="num">{money(k.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            {data.manage &&
              (data.accounts.length === 0 ? (
                <p className="notice">{x.noAccount}</p>
              ) : (
                <form className="expense-pay" onSubmit={batch}>
                  <label>
                    {x.fromAccount}
                    <select name="bankAccountId">
                      {data.accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label} · {formatIban(a.iban)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {x.executionDate}
                    <input name="executionDate" type="date" required min={data.today} defaultValue={data.today} />
                  </label>
                  <Button disabled={busy || chosen.length === 0} icon="download">
                    {x.createBatch} ({money(toPay.filter((k) => chosen.includes(k.id)).reduce((s, k) => s + k.amount_cents, 0))})
                  </Button>
                </form>
              ))}
          </>
        )}
      </Card>

      {data.batches.length > 0 && (
        <Card title={x.batches} subtitle={x.batchesHelp} id="expenses-batches" icon="landmark">
          <ul className="plain-list expense-batches">
            {data.batches.map((b) => (
              <li key={b.id} className="expense-item">
                <div>
                  <strong>{b.message_id}</strong>{" "}
                  {b.status === "paid" && b.paid_on ? (
                    <Badge tone="success" dot>
                      {fill(x.batchPaid, { date: day(b.paid_on) })}
                    </Badge>
                  ) : null}
                  <div className="muted small">{fill(x.batchLine, { n: b.count, amount: money(b.total_cents), account: b.account, date: day(b.execution_date) })}</div>
                </div>
                <span className="row-actions">
                  {data.manage && (
                    <a className="button secondary" href={`/api/finance/expenses/batch/${b.id}`} download>
                      <Icon name="download" size={16} /> {x.download}
                    </a>
                  )}
                  {data.manage && b.status === "open" && (
                    <>
                      <form
                        className="expense-paid"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void send({ action: "markPaid", batchId: b.id, paidOn: String(new FormData(e.currentTarget).get("paidOn")) }, x.markedPaid);
                        }}
                      >
                        <label>
                          {x.paidOn}
                          <input name="paidOn" type="date" required max={data.today} defaultValue={b.execution_date <= data.today ? b.execution_date : data.today} />
                        </label>
                        <Button disabled={busy} icon="check">
                          {x.markPaid}
                        </Button>
                      </form>
                      <Button variant="secondary" disabled={busy} onClick={() => void send({ action: "cancelBatch", batchId: b.id }, x.batchCancelled)}>
                        {x.cancelBatch}
                      </Button>
                    </>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {history.length > 0 && (
        <details className="card expense-history">
          <summary>
            {x.history} ({history.length})
          </summary>
          <DataTable label={x.tableClub}>
            <thead>
              <tr>
                <th scope="col">{x.colDate}</th>
                <th scope="col">{x.colWhat}</th>
                <th scope="col">{x.colWho}</th>
                <th scope="col" className="num">
                  {x.colAmount}
                </th>
                <th scope="col">{x.colStatus}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((k) => (
                <tr key={k.id}>
                  <td>{day(k.spent_on)}</td>
                  <td>
                    {k.label}
                    <ClaimDetail claim={k} locale={locale} />
                    {k.decision_note && <div className="muted small">« {k.decision_note} »</div>}
                  </td>
                  <td>{k.claimant}</td>
                  <td className="num">{money(k.amount_cents)}</td>
                  <td>
                    <Badge tone={claimTone[k.status]} dot>
                      {x.statuses[k.status]}
                    </Badge>
                    {k.decided_by_name && <div className="muted small">{fill(x.decidedBy, { who: k.decided_by_name })}</div>}
                    {k.entry_no != null && <div className="muted small">{fill(x.paidEntry, { n: k.entry_no })}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </details>
      )}

      <VolunteerRegimes
        year={data.year}
        volunteers={data.volunteers}
        members={data.members}
        manage={data.manage}
        busy={busy}
        locale={locale}
        onSave={(body) => void send(body, volunteerCopy[locale].saved)}
      />

      {data.president && (
        <details className="card expense-threshold">
          <summary>{x.threshold}</summary>
          <p className="muted small">{x.thresholdHelp}</p>
          <form
            className="expense-pay"
            onSubmit={(e) => {
              e.preventDefault();
              const euros = Number(String(new FormData(e.currentTarget).get("threshold") ?? "").replace(",", "."));
              void send({ action: "setThreshold", thresholdCents: Math.round(euros * 100) }, x.thresholdSaved);
            }}
          >
            <label>
              {x.amount}
              <input name="threshold" inputMode="decimal" required pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={String(data.thresholdCents / 100)} />
            </label>
            <Button variant="secondary" disabled={busy}>
              {x.thresholdSave}
            </Button>
          </form>
        </details>
      )}
    </main>
  );
}
