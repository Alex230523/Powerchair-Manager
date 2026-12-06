import type { accountsBook } from "./service";
import type { BookCopy } from "../../components/book-copy";
import type { AccountsCopy } from "../../components/accounts-copy";
import { treasuries, treasuryOf } from "./book";

type Book = Awaited<ReturnType<typeof accountsBook>>;

/**
 * The book of income and expenses as one sheet, laid out like the legal
 * model (AR du 21 octobre 2018, annexe 2) : number, date, description, then
 * one column per treasury for income and for expenses. Cancelled operations
 * stay, with their reason and no amount counted: the first writing remains
 * visible.
 */
export function bookSheet(v: Book, t: BookCopy, a: AccountsCopy, money: (cents: number) => number = (c) => c / 100) {
  const head = treasuries.map((x) => t[x]);
  const rows: unknown[][] = [
    [`${t.bookTitle} · ${v.club.name}`],
    [t.bookLegal],
    [a.companyNumber, v.club.company_number, a.seat, v.club.address],
    [a.year, `${v.year.from} / ${v.year.to}`, t.lockedUntil, v.lockedUntil ?? t.notLocked],
    [],
    [t.number, t.date, t.label, t.counterparty, t.reference, t.rubric, ...head.map((h) => `${t.income} · ${h}`), ...head.map((h) => `${t.expenses} · ${h}`), t.receipt, t.status],
    ["", "", t.opening, "", "", "", ...treasuries.map((x) => money(v.opening[x])), ...treasuries.map(() => "")],
  ];
  for (const r of v.rows) {
    const off = !!(r.cancelled_at || r.deleted_at);
    const where = treasuryOf(r.method);
    const cell = (dir: "in" | "out") => treasuries.map((x) => (r.direction === dir && x === where ? (off ? `(${money(r.amount_cents)})` : money(r.amount_cents)) : ""));
    rows.push([
      r.entry_no,
      r.occurred_on,
      r.label,
      r.counterparty,
      r.reference,
      a.rubrics[r.rubric],
      ...cell("in"),
      ...cell("out"),
      r.receipts > 0 ? t.yes : t.no,
      off ? t.cancelled.replace("{reason}", r.cancel_reason) : "",
    ]);
  }
  rows.push(
    ["", "", t.totals, "", "", "", ...treasuries.map((x) => money(v.income[x])), ...treasuries.map((x) => money(v.expenses[x]))],
    ["", "", t.closing, "", "", "", ...treasuries.map((x) => money(v.closing[x]))],
    [],
    [t.missingReceipts.replace("{n}", String(v.missingReceipts))],
    [],
    [t.signatures],
  );
  return rows;
}
