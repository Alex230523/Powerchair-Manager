/**
 * Finances aux normes ASBL, étape 3 : les montants que fixe la loi, à un seul
 * endroit, chacun avec sa date d'effet et sa source. Ils changent chaque
 * année, parfois chaque trimestre : un écran ou un calcul ne les écrit jamais
 * lui-même, il demande la valeur en vigueur à une date (`legalValueAt`).
 *
 * Une date que la table ne couvre pas n'a pas de valeur : PCM le dit et
 * refuse le calcul plutôt que de reprendre le montant d'une autre période.
 * Une valeur publiée « sous réserve de confirmation » porte `confirmed: false`
 * et l'écran le signale.
 *
 * Mise à jour : ajouter une ligne (jamais modifier une période passée), avec
 * la source, et le test `tests/asbl-legal-values.test.ts` vérifie que les
 * périodes d'une même valeur ne se chevauchent pas.
 */

export const legalValueKeys = [
  /** Forfait des volontaires, par jour (centimes). */
  "volunteerDailyCents",
  /** Forfait des volontaires, par an (centimes). */
  "volunteerYearCents",
  /** Forfait annuel majoré : volontaires sportifs (entraîneur, arbitre, steward…) et transport de malades (centimes). */
  "volunteerYearSportCents",
  /** Kilomètres en voiture remboursables en plus du forfait, par an. */
  "volunteerCarKmCap",
  /** Indemnité kilométrique en voiture, en dix-millièmes d'euro (4326 = 0,4326 €/km). */
  "carKmRate",
  /** Indemnité kilométrique à vélo, en dix-millièmes d'euro. */
  "bikeKmRate",
  /** Très petite ASBL (comptabilité simplifiée) : recettes hors non récurrentes et hors TVA, par an (centimes). */
  "nanoReceiptsCents",
  /** Très petite ASBL : total des avoirs (centimes). */
  "nanoAssetsCents",
  /** Très petite ASBL : travailleurs, en équivalents temps plein. */
  "nanoWorkers",
  /** Franchise de TVA des petites entreprises : chiffre d'affaires annuel (centimes). */
  "vatFranchiseCents",
] as const;
export type LegalValueKey = (typeof legalValueKeys)[number];

export type LegalValue = {
  key: LegalValueKey;
  /** Premier jour d'effet, inclus. */
  from: string;
  /** Dernier jour d'effet, inclus ; null : jusqu'à la valeur suivante. */
  to: string | null;
  value: number;
  source: string;
  confirmed: boolean;
};

const SECUREX_2026 = "https://www.securex.be/fr/lex4you/employeur/actualites/volontariat-les-montants-pour-2026-sont-connus";
const SECUREX_KM_APRIL = "https://www.securex.be/fr/lex4you/employeur/actualites/nouvelle-indemnite-kilometrique-avec-indexation-trimestrielle-a-partir-du-1er-avril-2026";
const SECUREX_KM_OCTOBER = "https://www.securex.be/fr/lex4you/employeur/actualites/nouvelle-indemnite-kilometrique-avec-indexation-trimestrielle-a-partir-du-1er-octobre-2026";
const IBR_SIZE = "https://www.ibr-ire.be/fr/actualites/presse-detail/modification-des-crit-res-de-taille-des-asbl-et-fondations";
const RSM_VAT = "https://www.rsm.global/belgium/fr/insights/petites-entreprises-regime-de-la-franchise-tva-2025";

export const legalValues: readonly LegalValue[] = [
  { key: "volunteerDailyCents", from: "2026-01-01", to: "2026-12-31", value: 4402, source: SECUREX_2026, confirmed: true },
  { key: "volunteerYearCents", from: "2026-01-01", to: "2026-12-31", value: 176083, source: SECUREX_2026, confirmed: true },
  { key: "volunteerYearSportCents", from: "2026-01-01", to: "2026-12-31", value: 323391, source: SECUREX_2026, confirmed: true },
  { key: "volunteerCarKmCap", from: "2026-01-01", to: "2026-12-31", value: 2000, source: SECUREX_2026, confirmed: true },
  // L'indemnité des volontaires suit celle des fonctionnaires fédéraux, indexée chaque trimestre.
  { key: "carKmRate", from: "2026-01-01", to: "2026-03-31", value: 4326, source: SECUREX_KM_APRIL, confirmed: true },
  // Publiée « sous réserve de confirmation » ; un arrêté royal du 18 mai 2026 prévoit une indexation mensuelle de ce trimestre.
  { key: "carKmRate", from: "2026-04-01", to: "2026-06-30", value: 4327, source: SECUREX_KM_APRIL, confirmed: false },
  { key: "carKmRate", from: "2026-07-01", to: "2026-09-30", value: 4440, source: SECUREX_KM_OCTOBER, confirmed: true },
  { key: "carKmRate", from: "2026-10-01", to: "2026-12-31", value: 4452, source: SECUREX_KM_OCTOBER, confirmed: true },
  { key: "bikeKmRate", from: "2026-01-01", to: "2026-12-31", value: 3700, source: SECUREX_2026, confirmed: true },
  // Exercices commençant après le 31 décembre 2023 (loi du 27 mars 2024).
  { key: "nanoReceiptsCents", from: "2024-01-01", to: null, value: 39_100_000, source: IBR_SIZE, confirmed: true },
  { key: "nanoAssetsCents", from: "2024-01-01", to: null, value: 156_200_000, source: IBR_SIZE, confirmed: true },
  { key: "nanoWorkers", from: "2024-01-01", to: null, value: 5, source: IBR_SIZE, confirmed: true },
  { key: "vatFranchiseCents", from: "2025-01-01", to: null, value: 2_500_000, source: RSM_VAT, confirmed: true },
];

/** La valeur en vigueur le jour donné (AAAA-MM-JJ), ou null si la table ne couvre pas ce jour. */
export function legalValueAt(key: LegalValueKey, day: string, table: readonly LegalValue[] = legalValues): LegalValue | null {
  return table.find((v) => v.key === key && v.from <= day && (v.to === null || day <= v.to)) ?? null;
}

/** L'indemnité d'un trajet, en centimes, arrondie au centime. */
export const kmAmountCents = (km: number, rate: number) => Math.round((km * rate) / 100);

/** Les montants des volontaires d'une année, ou null pour chacun que la table ne connaît pas. */
export function volunteerLimits(year: number, table: readonly LegalValue[] = legalValues) {
  const day = `${year}-07-01`;
  const at = (key: LegalValueKey) => legalValueAt(key, day, table);
  return { daily: at("volunteerDailyCents"), year: at("volunteerYearCents"), sport: at("volunteerYearSportCents"), carKm: at("volunteerCarKmCap") };
}

export type CapLevel = "unknown" | "ok" | "near" | "reached";
/** Où en est un plafond : à 80 % on prévient, à 100 % c'est atteint. */
export const capLevel = (used: number, cap: number | null): CapLevel => (cap === null || cap <= 0 ? "unknown" : used >= cap ? "reached" : used >= cap * 0.8 ? "near" : "ok");

/**
 * Les deux signaux de l'exercice : le club approche-t-il les seuils de la
 * comptabilité simplifiée (recettes), et encaisse-t-il du sponsoring, qui
 * peut le soumettre à la TVA ? PCM ne conclut rien : il dit quoi vérifier,
 * avec un comptable. Les recettes du livre sont un majorant des recettes
 * « hors non récurrentes » de la loi.
 */
export function legalSignals(input: { receiptsCents: number; sponsorCents: number; day: string }, table: readonly LegalValue[] = legalValues) {
  const size = legalValueAt("nanoReceiptsCents", input.day, table);
  const vat = legalValueAt("vatFranchiseCents", input.day, table);
  return {
    size: { level: capLevel(input.receiptsCents, size?.value ?? null), receiptsCents: input.receiptsCents, threshold: size },
    vat: { level: input.sponsorCents > 0 ? capLevel(input.sponsorCents, vat?.value ?? null) : ("none" as const), sponsorCents: input.sponsorCents, threshold: vat },
  };
}
