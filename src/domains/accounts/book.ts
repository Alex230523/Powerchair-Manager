/**
 * Finances aux normes ASBL, étape 1 (docs/finances/CONFORMITE-ASBL.md).
 * Règles pures du livre des recettes et dépenses et de la clôture des
 * périodes, testables sans base.
 */

/** Where the money sits, as the legal model splits it (annexe 2 de l'AR du 21/10/2018) : banque, caisse. */
export const treasuries = ["bank", "cash", "other"] as const;
export type Treasury = (typeof treasuries)[number];
export function treasuryOf(method: string): Treasury {
  if (method === "cash") return "cash";
  if (method === "transfer" || method === "card") return "bank";
  return "other";
}

/** The last day of the month before the given day: what a monthly closing proposes. */
export function lastMonthEnd(today: string) {
  const d = new Date(today.slice(0, 7) + "-01T12:00:00Z");
  d.setUTCDate(0);
  return d.toISOString().slice(0, 10);
}

/**
 * Why a new closing date is refused, or null. Closing moves the date forward
 * (never into the future); reopening moves it back, with a reason, and never
 * into a year the general assembly approved (its accounts reopen first).
 */
export function lockRefusal(input: { current: string | null; until: string | null; today: string; approvedThrough: string | null; reason: string }) {
  const { current, until, today, approvedThrough } = input;
  if (until !== null && until >= today) return "LOCK_IN_FUTURE" as const;
  const forward = until !== null && (current === null || until > current);
  if (forward) return null;
  if (until === current) return "INVALID_INPUT" as const;
  if (input.reason.trim().length < 10) return "INVALID_INPUT" as const;
  if (approvedThrough && (until === null || until < approvedThrough)) return "LOCK_BEFORE_APPROVED" as const;
  return null;
}

export type BookEntry = {
  entry_no: number;
  occurred_on: string;
  label: string;
  direction: "in" | "out";
  category: string;
  amount_cents: number;
  method: string;
  counterparty: string;
  reference: string;
  cancelled_at: string | null;
  cancel_reason: string;
  deleted_at: string | null;
  receipts: number;
};

/**
 * The book of one financial year: every operation, in date order then by
 * number, cancelled ones included and struck out (the first writing stays
 * visible), with the totals per treasury and the balances.
 */
export function book(entries: BookEntry[], opening: Record<Treasury, number>) {
  const rows = [...entries].sort((a, b) => a.occurred_on.localeCompare(b.occurred_on) || a.entry_no - b.entry_no);
  const zero = () => ({ bank: 0, cash: 0, other: 0 }) as Record<Treasury, number>;
  const income = zero(),
    expenses = zero();
  let missingReceipts = 0;
  for (const r of rows) {
    if (r.cancelled_at || r.deleted_at) continue;
    (r.direction === "in" ? income : expenses)[treasuryOf(r.method)] += r.amount_cents;
    if (r.direction === "out" && r.receipts === 0) missingReceipts++;
  }
  const closing = zero();
  for (const t of treasuries) closing[t] = opening[t] + income[t] - expenses[t];
  return { rows, opening, income, expenses, closing, missingReceipts };
}
