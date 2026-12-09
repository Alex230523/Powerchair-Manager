import { z } from "zod";
import { validIban } from "../../lib/iban";
import { kmAmountCents } from "../legal-values/values";

/**
 * Finances aux normes ASBL, étape 2 : les notes de frais. Les catégories sont
 * celles des dépenses du livre ; une note ne rembourse jamais une cotisation,
 * un subside ou un don.
 */
export const claimCategories = ["travel", "equipment", "event", "venue", "competition", "insurance", "other"] as const;
export type ClaimCategory = (typeof claimCategories)[number];
export const claimStatuses = ["submitted", "withdrawn", "approved", "rejected", "batched", "paid"] as const;
export type ClaimStatus = (typeof claimStatuses)[number];

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const iban = z
  .string()
  .transform((v) => v.replace(/\s+/g, "").toUpperCase())
  .refine(validIban, "IBAN_INVALID");

/** Étape 3 : frais réels (avec pièce), forfait (des jours) ou kilomètres (voiture ou vélo). */
export const claimKinds = ["actual", "flat", "mileage"] as const;
export type ClaimKind = (typeof claimKinds)[number];
export const vehicles = ["car", "bike"] as const;
export type Vehicle = (typeof vehicles)[number];
const blank = (v: unknown) => (v === "" || v === null ? undefined : v);

/**
 * Les champs d'une note, lus depuis le formulaire (multipart, avec la pièce).
 * Le montant n'est saisi que pour des frais réels : un forfait ou des
 * kilomètres sont calculés par PCM au tarif légal du jour de la dépense.
 */
export const claimInput = z
  .object({
    kind: z.preprocess(blank, z.enum(claimKinds).default("actual")),
    spentOn: day,
    label: z.string().trim().min(2).max(160),
    category: z.enum(claimCategories),
    amountCents: z.preprocess(blank, z.coerce.number().int().min(1).max(10_000_000).optional()),
    days: z.preprocess(blank, z.coerce.number().int().min(1).max(366).optional()),
    km: z.preprocess(blank, z.coerce.number().int().min(1).max(10_000).optional()),
    vehicle: z.preprocess(blank, z.enum(vehicles).optional()),
    payeeName: z.string().trim().min(2).max(70),
    payeeIban: iban,
  })
  .refine((c) => (c.kind === "actual" ? c.amountCents !== undefined : c.kind === "flat" ? c.days !== undefined : c.km !== undefined && c.vehicle !== undefined), "CLAIM_FIELDS");
export type ClaimInput = z.infer<typeof claimInput>;

export const claimantCommand = z.discriminatedUnion("action", [z.object({ action: z.literal("withdraw"), id: z.uuid() })]);
export type ClaimantCommand = z.infer<typeof claimantCommand>;

export const managerCommand = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), id: z.uuid(), category: z.enum(claimCategories), note: z.string().trim().max(500).default("") }),
  z.object({ action: z.literal("reject"), id: z.uuid(), note: z.string().trim().min(5).max(500) }),
  z.object({ action: z.literal("createBatch"), ids: z.array(z.uuid()).min(1).max(500), bankAccountId: z.uuid(), executionDate: day }),
  z.object({ action: z.literal("markPaid"), batchId: z.uuid(), paidOn: day }),
  z.object({ action: z.literal("cancelBatch"), batchId: z.uuid() }),
  z.object({ action: z.literal("setThreshold"), thresholdCents: z.number().int().min(0).max(10_000_000) }),
  /** Étape 3 : le régime d'un volontaire pour une année civile. */
  z.object({ action: z.literal("setRegime"), userId: z.string().min(1).max(100), year: z.number().int().min(2000).max(2100), regime: z.enum(["flat", "actual"]), sport: z.boolean() }),
]);
export type ManagerCommand = z.infer<typeof managerCommand>;

export type Decider = { id: string; manage: boolean; president: boolean };
export type ClaimForDecision = { claimantId: string; amountCents: number; claimantIsPresident: boolean };

/**
 * Qui peut valider une note, et sinon pourquoi pas. Quatre yeux : jamais le
 * demandeur. Au-delà du seuil du club, la présidence ; et quand c'est la
 * présidence qui demande, un autre responsable de l'argent, sans quoi sa note
 * ne pourrait jamais être validée.
 */
export function decisionBlocker(claim: ClaimForDecision, decider: Decider, thresholdCents: number): "FORBIDDEN" | "OWN_CLAIM" | "CLAIM_THRESHOLD" | null {
  if (!decider.manage) return "FORBIDDEN";
  if (claim.claimantId === decider.id) return "OWN_CLAIM";
  if (claim.amountCents > thresholdCents && !decider.president && !claim.claimantIsPresident) return "CLAIM_THRESHOLD";
  return null;
}

/** L'identifiant d'un lot, unique et lisible dans l'extrait de compte : « NDF-20261206-3F2A9C ». */
export const batchMessageId = (today: string, id: string) => `NDF-${today.replace(/-/g, "")}-${id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

/** La communication du virement, ce que le volontaire lira sur son extrait : sans mot d'une langue, sa note et sa date. */
export const remittanceOf = (label: string, spentOn: string) => `${label} (${spentOn})`;

export type Regime = { regime: "flat" | "actual"; sport: boolean };
/** Ce qu'un volontaire a déjà demandé dans l'année (notes ni retirées ni refusées). */
export type YearUsage = { flatCents: number; carKm: number; actualCount: number; flatCount: number };
export type Rates = { daily: number | null; yearCap: number | null; carKmCap: number | null; kmRate: number | null };

/**
 * Le montant d'une note et la règle légale du défraiement, ou la raison du
 * refus. Jamais forfait et frais réels la même année ; en plus du forfait,
 * seuls les kilomètres (2 000 en voiture au plus). Un plafond dépassé ferait
 * de toute la somme une rémunération imposable : la note est refusée, pas
 * réduite, pour que le volontaire et la trésorerie en parlent.
 */
export function volunteerClaim(
  input: { kind: ClaimKind; amountCents?: number; days?: number; km?: number; vehicle?: Vehicle },
  regime: Regime,
  usage: YearUsage,
  rates: Rates,
): { amountCents: number; rate: number | null } | { blocker: "VOLUNTEER_FLAT_REGIME" | "VOLUNTEER_ACTUAL_REGIME" | "LEGAL_VALUE_MISSING" | "VOLUNTEER_CAP" | "VOLUNTEER_KM_CAP" } {
  if (input.kind === "actual") {
    if (regime.regime === "flat") return { blocker: "VOLUNTEER_FLAT_REGIME" };
    return { amountCents: input.amountCents ?? 0, rate: null };
  }
  if (input.kind === "flat") {
    if (regime.regime !== "flat") return { blocker: "VOLUNTEER_ACTUAL_REGIME" };
    if (rates.daily === null || rates.yearCap === null) return { blocker: "LEGAL_VALUE_MISSING" };
    const amountCents = (input.days ?? 0) * rates.daily;
    if (usage.flatCents + amountCents > rates.yearCap) return { blocker: "VOLUNTEER_CAP" };
    return { amountCents, rate: rates.daily };
  }
  if (rates.kmRate === null) return { blocker: "LEGAL_VALUE_MISSING" };
  const km = input.km ?? 0;
  // Au forfait, la voiture s'ajoute dans la limite légale ; aux frais réels, le trajet est lui-même le frais réel.
  if (regime.regime === "flat" && input.vehicle === "car") {
    if (rates.carKmCap === null) return { blocker: "LEGAL_VALUE_MISSING" };
    if (usage.carKm + km > rates.carKmCap) return { blocker: "VOLUNTEER_KM_CAP" };
  }
  return { amountCents: kmAmountCents(km, rates.kmRate), rate: rates.kmRate };
}

/** Peut-on changer le régime d'une année ? Pas quand des notes de l'autre sorte y sont déjà. */
export const regimeBlocker = (next: "flat" | "actual", usage: YearUsage) =>
  (next === "flat" && usage.actualCount > 0) || (next === "actual" && usage.flatCount > 0) ? ("REGIME_LOCKED" as const) : null;

export { capLevel } from "../legal-values/values";
