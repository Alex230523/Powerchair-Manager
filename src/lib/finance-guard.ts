/** The code the finance triggers raise (db/migrations/0151), or null. */
export function financeGuard(e: unknown): "PERIOD_CLOSED" | "OPERATION_FIXED" | null {
  if (!e || typeof e !== "object" || (e as { code?: string }).code !== "P0001") return null;
  const m = (e as { message?: string }).message;
  if (m === "FINANCE_PERIOD_CLOSED") return "PERIOD_CLOSED";
  if (m === "FINANCE_NO_DELETE" || m === "FINANCE_ENTRY_FIXED") return "OPERATION_FIXED";
  return null;
}
