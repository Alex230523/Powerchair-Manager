"use client";
import { useCallback, type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { groupSalesView } from "@/domains/group-sales/service";
import { errors } from "./access-copy";
import { groupSalesCopy } from "./group-sales-copy";
import { useData, usePost } from "./use-api";
import { Button, Card, EmptyState, PageHeader } from "./ui";
import { FinanceNav } from "./finance-nav";
import { GroupSaleCard } from "./group-sale-card";

export type SalesView = Awaited<ReturnType<typeof groupSalesView>>;
export type Sale = SalesView["sales"][number];

/** Un montant saisi en euros (« 3,50 ») en centimes ; vide donne null. */
export const toCents = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "")
    .trim()
    .replace(",", ".");
  return s === "" ? null : Math.round(Number(s) * 100);
};

/**
 * Finances aux normes ASBL, étape 7 : les ventes groupées. La trésorerie
 * crée la vente, confie le stock et note les retours ; chaque versement est
 * une recette numérotée du livre, que l'annulation d'un retour annule aussi.
 */
export function GroupSales({ locale }: { locale: Locale }) {
  const t = groupSalesCopy[locale];
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, denied, reload } = useData<SalesView>(
    "/api/finance/group-sales",
    failure,
  );
  const { busy, message, post } = usePost(
    "/api/finance/group-sales",
    reload,
    setError,
    failure,
  );
  if (!data)
    return (
      <main id="main" className="access group-sales">
        <PageHeader title={t.title} />
        {denied ? (
          <EmptyState icon="lock" title={errors.FORBIDDEN?.[locale] ?? ""} />
        ) : error ? (
          <p role="alert">{error}</p>
        ) : (
          <p role="status">…</p>
        )}
      </main>
    );
  const send = (body: Record<string, unknown>, done: string) =>
    post({ organizationId: data.organizationId, ...body }, done);
  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    void send(saleBody(new FormData(form)), t.saved).then(
      (ok) => ok && form.reset(),
    );
  };
  return (
    <main id="main" className="access group-sales">
      <PageHeader title={t.title} subtitle={t.intro} />
      <FinanceNav locale={locale} current="sales" />
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {data.manage && (
        <Card title={t.create} id="group-sale-new" icon="plus">
          <form className="accounts-step" onSubmit={create}>
            <SaleFields locale={locale} />
            <Button disabled={busy}>{t.save}</Button>
          </form>
        </Card>
      )}
      {data.sales.length === 0 ? (
        <EmptyState icon="funding" title={t.empty} />
      ) : (
        data.sales.map((s) => (
          <GroupSaleCard
            key={s.id}
            sale={s}
            view={data}
            locale={locale}
            busy={busy}
            send={send}
          />
        ))
      )}
    </main>
  );
}

export function saleBody(d: FormData) {
  return {
    action: "sale",
    name: String(d.get("name") ?? ""),
    itemLabel: String(d.get("itemLabel") ?? ""),
    unitPriceCents: toCents(d.get("price")) ?? 0,
    unitCostCents: toCents(d.get("cost")),
    totalQuantity: Number(d.get("quantity")),
    supplierName: String(d.get("supplier") ?? ""),
    supplierInvoiceCents: toCents(d.get("invoice")),
  };
}

const euros = (c: number | null | undefined) =>
  c === null || c === undefined ? "" : (c / 100).toFixed(2);
const amount = "[0-9]+([.,][0-9]{1,2})?";

export function SaleFields({ locale, sale }: { locale: Locale; sale?: Sale }) {
  const t = groupSalesCopy[locale];
  return (
    <>
      <label>
        {t.name}
        <input
          name="name"
          required
          minLength={2}
          maxLength={120}
          defaultValue={sale?.name}
        />
      </label>
      <label>
        {t.item}
        <input
          name="itemLabel"
          required
          maxLength={60}
          defaultValue={sale?.item_label}
        />
      </label>
      <label>
        {t.price}
        <input
          name="price"
          required
          inputMode="decimal"
          pattern={amount}
          defaultValue={euros(sale?.unit_price_cents)}
        />
      </label>
      <label>
        {t.quantity}
        <input
          name="quantity"
          type="number"
          required
          min={1}
          max={1000000}
          defaultValue={sale?.total_quantity}
        />
      </label>
      <label>
        {t.cost}
        <input
          name="cost"
          inputMode="decimal"
          pattern={amount}
          defaultValue={euros(sale?.unit_cost_cents)}
        />
      </label>
      <label>
        {t.supplier}
        <input
          name="supplier"
          maxLength={160}
          defaultValue={sale?.supplier_name}
        />
      </label>
      <label>
        {t.invoice}
        <input
          name="invoice"
          inputMode="decimal"
          pattern={amount}
          defaultValue={euros(sale?.supplier_invoice_cents)}
        />
      </label>
    </>
  );
}
