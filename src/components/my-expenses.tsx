"use client";
import { useCallback, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { myClaims } from "@/domains/expenses/service";
import { claimCategories } from "@/domains/expenses/schema";
import { formatCents } from "@/domains/dashboard/summary";
import { formatIban } from "@/lib/iban";
import { expensesCopy } from "./expenses-copy";
import { financeCopy } from "./finance-copy";
import { errors } from "./access-copy";
import { useData, usePost } from "./use-api";
import { Badge, Button, Card, DataTable, EmptyState, PageHeader, type Tone } from "./ui";

type View = Awaited<ReturnType<typeof myClaims>>;
export const claimTone: Record<string, Tone> = { submitted: "info", withdrawn: "neutral", approved: "success", rejected: "warning", batched: "info", paid: "success" };

/**
 * Finances aux normes ASBL, étape 2 : un volontaire, coach ou parent dépose
 * le ticket d'une dépense avancée pour le club et suit son remboursement.
 * Le formulaire tient en un écran et se remplit au téléphone.
 */
export function MyExpenses({ locale }: { locale: Locale }) {
  const x = expensesCopy[locale],
    f = financeCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, denied, reload } = useData<View>("/api/expenses", failure);
  const { busy, message, post } = usePost("/api/expenses", reload, setError, failure);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState("");
  const money = (c: number) => formatCents(c, locale);
  const day = (d: string) => new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-BE`, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z"));
  if (!data)
    return (
      <main id="main" className="access expenses">
        <PageHeader title={x.mineTitle} />
        {denied ? <EmptyState icon="lock" title={errors.FORBIDDEN?.[locale] ?? ""} /> : error ? <p role="alert">{error}</p> : <p role="status">…</p>}
      </main>
    );
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    // Le montant se tape en euros, avec une virgule ou un point ; le serveur reçoit des centimes.
    const euros = Number(String(d.get("amount") ?? "").replace(/\s/g, "").replace(",", "."));
    d.set("amountCents", String(Math.round(euros * 100)));
    d.delete("amount");
    d.set("organizationId", data!.organization_id);
    setSending(true);
    setError("");
    setSent("");
    try {
      const r = await fetch("/api/expenses", { method: "POST", body: d });
      const v = await r.json();
      if (!r.ok) throw new Error(v.error);
      form.reset();
      await reload();
      setSent(x.submitted);
    } catch (err) {
      setError(failure(err instanceof Error ? err.message : ""));
    } finally {
      setSending(false);
    }
  }
  return (
    <main id="main" className="access expenses">
      <PageHeader title={x.mineTitle} subtitle={x.mineIntro} />
      {error && <p role="alert">{error}</p>}
      {(message || sent) && <p role="status">{message || sent}</p>}
      <Card title={x.newClaim} subtitle={x.newHelp} icon="funding" id="expense-new">
        <form className="form-grid expense-form" onSubmit={submit}>
          <label>
            {x.spentOn}
            <input name="spentOn" type="date" required max={data.today} defaultValue={data.today} />
          </label>
          <label>
            {x.amount}
            <input name="amount" inputMode="decimal" required pattern="[0-9]+([.,][0-9]{1,2})?" placeholder="12,50" autoComplete="off" />
          </label>
          <label className="wide">
            {x.label}
            <input name="label" required minLength={2} maxLength={160} placeholder={x.labelHint} />
          </label>
          <label>
            {x.category}
            <select name="category" defaultValue="travel">
              {claimCategories.map((c) => (
                <option key={c} value={c}>
                  {f.categories[c] ?? c}
                </option>
              ))}
            </select>
          </label>
          <label>
            {x.payeeName}
            <input name="payeeName" required minLength={2} maxLength={70} defaultValue={data.defaults.payeeName} autoComplete="name" />
          </label>
          <label className="wide">
            {x.payeeIban}
            <input name="payeeIban" required defaultValue={data.defaults.payeeIban ? formatIban(data.defaults.payeeIban) : ""} placeholder="BE68 5390 0754 7034" autoComplete="off" aria-describedby="expense-iban-help" />
            <span id="expense-iban-help" className="muted small">
              {x.ibanHelp}
            </span>
          </label>
          <label className="wide">
            {x.file}
            <input name="file" type="file" required accept="application/pdf,image/png,image/jpeg,image/webp" capture="environment" aria-describedby="expense-file-help" />
            <span id="expense-file-help" className="muted small">
              {x.fileHelp}
            </span>
          </label>
          <div className="wide">
            <Button disabled={sending} loading={sending} icon="check">
              {x.submit}
            </Button>
          </div>
        </form>
      </Card>
      <Card title={x.tableMine} id="expense-mine">
        {data.claims.length === 0 ? (
          <EmptyState icon="funding" title={x.mineEmpty} text={x.mineEmptyText} />
        ) : (
          <DataTable label={x.tableMine}>
            <thead>
              <tr>
                <th scope="col">{x.colDate}</th>
                <th scope="col">{x.colWhat}</th>
                <th scope="col" className="num">
                  {x.colAmount}
                </th>
                <th scope="col">{x.colStatus}</th>
                <th scope="col">
                  <span className="sr-only">{x.colActions}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.claims.map((k) => (
                <tr key={k.id}>
                  <td>{day(k.spent_on)}</td>
                  <td>
                    {k.label}
                    {k.decision_note && <div className="muted small">« {k.decision_note} »</div>}
                  </td>
                  <td className="num">{money(k.amount_cents)}</td>
                  <td>
                    <Badge tone={claimTone[k.status]} dot>
                      {x.statuses[k.status]}
                    </Badge>
                  </td>
                  <td className="row-actions">
                    {k.file && (
                      <a href={`/api/expenses/file/${k.id}`} target="_blank" rel="noopener">
                        {x.seeFile}
                      </a>
                    )}
                    {k.status === "submitted" && (
                      <Button variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "withdraw", id: k.id, organizationId: data.organization_id }, x.withdrawn)}>
                        {x.withdraw}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Card>
    </main>
  );
}
