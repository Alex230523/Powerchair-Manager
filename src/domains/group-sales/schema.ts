import { z } from "zod";

/**
 * Finances aux normes ASBL, étape 7 : les calculs d'une vente groupée, sans
 * base. Reste dû d'une part = (confiées − rendues) × prix − versé. Rien de
 * ce qui se calcule ici n'est stocké : annuler un retour suffit à tout
 * remettre d'aplomb.
 */
export type ReturnLike = {
  returned_quantity: number;
  paid_cents: number;
  cancelled_at: string | Date | null;
};

export type AllocationBalance = {
  quantity: number;
  returned: number;
  /** Confiées moins rendues : vendues, ou encore entre les mains. */
  kept: number;
  paidCents: number;
  /** Ce qui reste à verser ; zéro si la part a trop versé. */
  owedCents: number;
  /** Ce qui a été versé en trop, dit plutôt que rendu négatif. */
  overpaidCents: number;
};

export function allocationBalance(
  allocation: { quantity: number; returns: ReturnLike[] },
  unitPriceCents: number,
): AllocationBalance {
  const live = allocation.returns.filter((r) => !r.cancelled_at);
  const returned = live.reduce((t, r) => t + r.returned_quantity, 0);
  const paidCents = live.reduce((t, r) => t + r.paid_cents, 0);
  const kept = allocation.quantity - returned;
  const due = kept * unitPriceCents - paidCents;
  return {
    quantity: allocation.quantity,
    returned,
    kept,
    paidCents,
    owedCents: Math.max(0, due),
    overpaidCents: Math.max(0, -due),
  };
}

export type SaleSummary = {
  totalQuantity: number;
  allocated: number;
  /** Ce que le club n'a confié à personne, invendus rendus compris. */
  inStock: number;
  returned: number;
  sold: number;
  collectedCents: number;
  owedCents: number;
  /** L'achat : la facture du fournisseur si on la connaît, sinon le coût unitaire × stock. */
  costCents: number | null;
  /** Encaissé − achat ; nul tant que l'achat est inconnu. */
  profitCents: number | null;
};

export function saleSummary(sale: {
  total_quantity: number;
  unit_price_cents: number;
  unit_cost_cents: number | null;
  supplier_invoice_cents: number | null;
  allocations: { quantity: number; returns: ReturnLike[] }[];
}): SaleSummary {
  const balances = sale.allocations.map((a) =>
    allocationBalance(a, sale.unit_price_cents),
  );
  const allocated = balances.reduce((t, b) => t + b.quantity, 0);
  const returned = balances.reduce((t, b) => t + b.returned, 0);
  const collectedCents = balances.reduce((t, b) => t + b.paidCents, 0);
  const owedCents = balances.reduce((t, b) => t + b.owedCents, 0);
  const costCents =
    sale.supplier_invoice_cents ??
    (sale.unit_cost_cents !== null
      ? sale.unit_cost_cents * sale.total_quantity
      : null);
  return {
    totalQuantity: sale.total_quantity,
    allocated,
    inStock: sale.total_quantity - allocated + returned,
    returned,
    sold: allocated - returned,
    collectedCents,
    owedCents,
    costCents,
    profitCents: costCents === null ? null : collectedCents - costCents,
  };
}

/** Le libellé de la recette au livre : la vente et qui verse. */
export function saleEntryLabel(saleName: string, holder: string) {
  return `${saleName} — versement ${holder}`.slice(0, 160);
}

/**
 * Ce qu'un nouveau retour ne peut pas faire : rendre plus qu'il ne reste en
 * main. Un versement plus grand que le reste dû est permis (un pourboire, un
 * arrondi) et se lit « versé en trop ».
 */
export function returnBlocker(
  balance: AllocationBalance,
  returnedQuantity: number,
): "RETURN_TOO_MANY" | null {
  return returnedQuantity > balance.kept ? "RETURN_TOO_MANY" : null;
}

/** Ce qu'une nouvelle part ne peut pas faire : confier plus que le stock du club. */
export function allocationBlocker(
  summary: SaleSummary,
  quantity: number,
): "STOCK_TOO_SMALL" | null {
  return quantity > summary.inStock ? "STOCK_TOO_SMALL" : null;
}

const text = (n: number) => z.string().trim().max(n);
const cents = (max: number) => z.number().int().min(0).max(max);
export const groupSaleCommand = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("sale"),
    id: z.uuid().optional(),
    name: text(120).min(2),
    itemLabel: text(60).min(1),
    unitPriceCents: cents(100000000).min(1),
    unitCostCents: cents(100000000).nullable(),
    totalQuantity: z.number().int().min(1).max(1000000),
    supplierName: text(160),
    supplierInvoiceCents: cents(1000000000).nullable(),
  }),
  z.object({ action: z.literal("close"), id: z.uuid(), closed: z.boolean() }),
  z.object({ action: z.literal("delete"), id: z.uuid() }),
  z
    .object({
      action: z.literal("allocate"),
      saleId: z.uuid(),
      teamId: z.uuid().nullable(),
      personId: z.uuid().nullable(),
      quantity: z.number().int().min(1).max(1000000),
    })
    .refine((v) => (v.teamId === null) !== (v.personId === null), {
      message: "HOLDER_REQUIRED",
    }),
  z.object({ action: z.literal("unallocate"), id: z.uuid() }),
  z
    .object({
      action: z.literal("return"),
      allocationId: z.uuid(),
      returnedQuantity: z.number().int().min(0).max(1000000),
      paidCents: cents(1000000000),
      method: z.enum(["cash", "transfer"]),
      occurredOn: z.iso.date(),
      note: text(300),
    })
    .refine((v) => v.returnedQuantity > 0 || v.paidCents > 0, {
      message: "RETURN_EMPTY",
    }),
  z.object({ action: z.literal("cancelReturn"), id: z.uuid() }),
]);
export type GroupSaleCommand = z.infer<typeof groupSaleCommand>;
