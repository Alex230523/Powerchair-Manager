/**
 * Hub, step 6 (09/12/2026): the rules of the home page that the screen and the
 * server share. Pure: no database, no React.
 */

/** The figures a tile can raise an alert on, and the value from which it does (0: never). */
export const thresholdKeys = [
  "invoicesLate",
  "duesLate",
  "mailsFailed7",
  "incidents",
  "ticketsWaiting24",
  "requestsWaiting",
] as const;
export type ThresholdKey = (typeof thresholdKeys)[number];
export type Thresholds = Record<ThresholdKey, number>;
/**
 * The defaults say what the console already treated as a problem: one late
 * invoice, one technical incident, one ticket waiting for a day, one club
 * request waiting. Failed mails and late club dues happen every week in a
 * normal life, so they alert from a count that means a trend.
 */
export const defaultThresholds: Thresholds = {
  invoicesLate: 1,
  duesLate: 50,
  mailsFailed7: 5,
  incidents: 1,
  ticketsWaiting24: 1,
  requestsWaiting: 1,
};
export const alertOn = (value: number, threshold: number) =>
  threshold > 0 && value >= threshold;

/** The keys of « À faire aujourd'hui », one per rule (service.ts todos, contacts.ts bookTodos). */
export const todoRuleKeys = [
  "noPresident",
  "inactive60",
  "seasonEnding",
  "dataRequestsLate",
  "terminations",
  "apiKeysIdle",
  "noDpa",
  "suspended",
  "archiveDue",
  "invoicesLate",
  "contactsDue",
  "partnersNotice",
  "contactsToErase",
] as const;
export type TodoRuleKey = (typeof todoRuleKeys)[number];

/** A line is put off by 90 days at most: past that, it is a decision, not a reminder. */
export const SNOOZE_MAX_DAYS = 90;
const iso = (d: Date) => d.toISOString().slice(0, 10);
/** « Me le rappeler lundi »: the next Monday, never today (a Monday gives the one after). */
export function nextMonday(today: string) {
  const d = new Date(today + "T12:00:00Z");
  const add = (8 - d.getUTCDay()) % 7 || 7;
  d.setUTCDate(d.getUTCDate() + add);
  return iso(d);
}
export function addDays(today: string, days: number) {
  const d = new Date(today + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}
/** Tomorrow at the earliest, 90 days at the latest. */
export const snoozeAllowed = (today: string, until: string) =>
  until > today && until <= addDays(today, SNOOZE_MAX_DAYS);
/** A line is hidden while its day has not come; it comes back on that day. */
export const isSnoozed = (today: string, until: string | null) =>
  until !== null && until > today;
