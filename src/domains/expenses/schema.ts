import { z } from "zod";
import { validIban } from "../../lib/iban";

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

/** Les champs d'une note, lus depuis le formulaire (multipart, avec la pièce). */
export const claimInput = z.object({
  spentOn: day,
  label: z.string().trim().min(2).max(160),
  category: z.enum(claimCategories),
  amountCents: z.coerce.number().int().min(1).max(10_000_000),
  payeeName: z.string().trim().min(2).max(70),
  payeeIban: iban,
});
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
