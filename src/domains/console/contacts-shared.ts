/**
 * Hub, step 3 (06/12/2026): the pure lists of the contact book, shared by the
 * server and the screens. The kinds of impairment are Sportéa's (its club
 * search), in the same order.
 */
export const disabilityTypes = ["cognitive", "mental", "motor", "psychic", "sensory", "cardiac", "chronic", "multiple", "polyhandicap"] as const;
export const contactStatuses = ["to_contact", "contacted", "talking", "trial", "client", "lost"] as const;
export const exchangeKinds = ["call", "email", "meeting", "note"] as const;
export const partnerPeriods = ["free", "month", "year", "usage", "once"] as const;
/** A person kept without any news for this long: the book proposes to erase them (GDPR). */
export const eraseAfterYears = 3;

/** The colour of a next action: late in red, within seven days in orange. Dates are YYYY-MM-DD. */
export function dueTone(on: string | null, today: string): "danger" | "warning" | null {
  if (!on) return null;
  if (on < today) return "danger";
  const week = new Date(today + "T12:00:00Z");
  week.setUTCDate(week.getUTCDate() + 7);
  return on <= week.toISOString().slice(0, 10) ? "warning" : null;
}
