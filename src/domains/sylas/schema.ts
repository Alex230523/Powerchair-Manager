import { z } from "zod";
import type { Request as ContractRequest, Task as ContractTask } from "./contrat";

/**
 * 02/12/2026, SYLAS contract: the pure parts. What the console's « À faire »
 * and the support desk become for SYLAS (the owner's personal system), and
 * how its pages are read. Titles are in French: SYLAS speaks French.
 */
export const sylasKeyCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("createKey"), name: z.string().trim().min(2).max(80) }),
  z.object({ action: z.literal("revokeKey"), id: z.uuid() }),
]);
export type SylasKeyCommand = z.infer<typeof sylasKeyCommand>;

/**
 * The console's « À faire » rules (console/service.ts, todos), each a task
 * per organisation, with its priority. A late GDPR request is a legal
 * deadline already missed: urgent.
 */
export const taskRules = {
  dataRequestsLate: "urgent",
  noPresident: "high",
  noDpa: "high",
  invoicesLate: "high",
  terminations: "normal",
  seasonEnding: "normal",
  inactive60: "low",
  apiKeysIdle: "low",
  suspended: "low",
  archiveDue: "high",
  // Hub, step 3: the platform's contact book and partners.
  partnersNotice: "high",
  contactsDue: "normal",
  contactsToErase: "normal",
} as const satisfies Record<string, ContractTask["priority"]>;
export type TaskRule = keyof typeof taskRules;
export const taskRuleKeys = Object.keys(taskRules) as TaskRule[];

export const taskTitles: Record<TaskRule, string> = {
  dataRequestsLate: "Demande RGPD hors délai",
  noPresident: "Aucun président actif",
  noDpa: "Accord de traitement non accepté",
  invoicesLate: "Facture en retard",
  terminations: "Fermeture programmée",
  seasonEnding: "Saison qui se termine sous 30 jours, sans suivante",
  inactive60: "Aucune activité depuis 60 jours",
  apiKeysIdle: "Clé d'API inutilisée depuis 90 jours",
  suspended: "Organisation suspendue",
  archiveDue: "Club archivé depuis 90 jours : effacer ou annuler",
  partnersNotice: "Partenaire à renouveler, préavis atteint",
  contactsDue: "Prochaine action du carnet",
  contactsToErase: "Contact sans nouvelles depuis 3 ans, à effacer",
};
export const taskId = (rule: TaskRule, organizationId: string) => `${rule}:${organizationId}`;
export const taskTitle = (rule: TaskRule, organization: string) => `${taskTitles[rule]} : ${organization}`.slice(0, 500);

/** A ticket's state for SYLAS: « new » until an operator first answered, « waiting » while the person has to answer. */
export function ticketStatus(state: string, firstReplyAt: Date | string | null): ContractRequest["status"] {
  if (state === "closed") return "closed";
  if (state === "answered") return "waiting";
  return firstReplyAt ? "open" : "new";
}
export const ticketCategoryLabels: Record<string, string> = {
  question: "Question",
  billing: "Facturation",
  bug: "Problème technique",
  data: "Données personnelles",
  other: "Autre",
};
/** A ticket about personal data keeps its words and its author in the console (as for the console's assistant). */
export const withheldSubject = "Demande sur des données personnelles";
export function ticketSummary(category: string, organization: string | null) {
  return [ticketCategoryLabels[category] ?? ticketCategoryLabels.other, organization].filter(Boolean).join(" · ");
}

/** A query parameter SYLAS sent wrong: answered 400, never 500. */
export class QueryError extends Error {
  constructor(public param: string) {
    super(`invalid ${param}`);
    this.name = "QueryError";
  }
}
export type PageQuery = { updatedSince: string | null; after: { at: string; id: string } | null; limit: number };

/**
 * The cursor names the last item given: its exact time as the database
 * writes it (microseconds included) and its id. The next page starts
 * strictly after it, so an item changed while SYLAS reads moves to the end
 * and is read again, never skipped (an OFFSET would skip one).
 */
export function encodeCursor(at: string, id: string) {
  return Buffer.from(JSON.stringify({ u: at, i: id }), "utf8").toString("base64url");
}
// A timestamptz as PostgreSQL writes it (« 2026-12-02 09:30:00.123456+01 »), read back exactly.
const databaseTime = /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(\.\d{1,6})?([+-]\d{2}(:?\d{2})?|Z)$/;
const cursorShape = z.object({ u: z.string().regex(databaseTime), i: z.string().min(1).max(200) });
export function decodeCursor(cursor: string) {
  try {
    const parsed = cursorShape.parse(JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")));
    return { at: parsed.u, id: parsed.i };
  } catch {
    throw new QueryError("cursor");
  }
}

/** updatedSince (inclusive), cursor, limit 1 to 500 (100 by default). */
export function parsePageQuery(params: URLSearchParams): PageQuery {
  const since = params.get("updatedSince");
  if (since !== null && !z.iso.datetime({ offset: true }).safeParse(since).success) throw new QueryError("updatedSince");
  const rawLimit = params.get("limit");
  const limit = rawLimit === null ? 100 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new QueryError("limit");
  const cursor = params.get("cursor");
  if (cursor !== null && (cursor.length === 0 || cursor.length > 500)) throw new QueryError("cursor");
  return { updatedSince: since, after: cursor === null ? null : decodeCursor(cursor), limit };
}
