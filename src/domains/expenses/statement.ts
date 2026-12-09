import { pdfDocument, type PdfLine } from "../../lib/pdf";
import type { Locale } from "../../lib/locale";

/**
 * Étape 3 : la pièce d'un défraiement sans ticket. Un forfait ou des
 * kilomètres n'ont pas de facture ; la loi veut quand même une pièce pour
 * chaque dépense du livre. Au paiement, PCM écrit ce décompte (qui, quand,
 * combien de jours ou de kilomètres, à quel tarif légal, validé par qui) et
 * l'attache à l'écriture. Pur.
 */
const words = {
  fr: {
    title: "Décompte de défraiement d'un volontaire",
    volunteer: "Volontaire",
    date: "Date de l'activité",
    label: "Objet",
    flat: "Forfait : {n} jour(s) à {rate} par jour",
    car: "Kilomètres en voiture : {n} km à {rate} par km",
    bike: "Kilomètres à vélo : {n} km à {rate} par km",
    amount: "Montant",
    approvedBy: "Validé par",
    paid: "Payé le {date}, lot {batch}",
    law: "Loi du 3 juillet 2005 relative aux droits des volontaires. Tarifs légaux en vigueur à la date de l'activité.",
  },
  nl: {
    title: "Afrekening van een vrijwilligersvergoeding",
    volunteer: "Vrijwilliger",
    date: "Datum van de activiteit",
    label: "Omschrijving",
    flat: "Forfait: {n} dag(en) aan {rate} per dag",
    car: "Kilometers met de auto: {n} km aan {rate} per km",
    bike: "Kilometers met de fiets: {n} km aan {rate} per km",
    amount: "Bedrag",
    approvedBy: "Goedgekeurd door",
    paid: "Betaald op {date}, batch {batch}",
    law: "Wet van 3 juli 2005 betreffende de rechten van vrijwilligers. Wettelijke tarieven geldig op de datum van de activiteit.",
  },
  en: {
    title: "Volunteer allowance statement",
    volunteer: "Volunteer",
    date: "Date of the activity",
    label: "Purpose",
    flat: "Flat allowance: {n} day(s) at {rate} per day",
    car: "Kilometres by car: {n} km at {rate} per km",
    bike: "Kilometres by bike: {n} km at {rate} per km",
    amount: "Amount",
    approvedBy: "Approved by",
    paid: "Paid on {date}, batch {batch}",
    law: "Belgian Act of 3 July 2005 on the rights of volunteers. Legal rates in force on the date of the activity.",
  },
} as const;

const euros = (cents: number, digits = 2) => (cents / 100).toLocaleString("fr-BE", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + " €";

export type StatementInput = {
  club: string;
  volunteer: string;
  spentOn: string;
  label: string;
  kind: "flat" | "mileage";
  days: number | null;
  km: number | null;
  vehicle: "car" | "bike" | null;
  /** Forfait : centimes par jour ; kilomètres : dix-millièmes d'euro par km. */
  rate: number;
  amountCents: number;
  approvedBy: string;
  paidOn: string;
  batch: string;
};

export function statementLines(s: StatementInput, locale: Locale): PdfLine[] {
  const w = words[locale];
  // Le français met une espace avant les deux-points, pas le néerlandais ni l'anglais.
  const colon = locale === "fr" ? " : " : ": ";
  const detail =
    s.kind === "flat"
      ? w.flat.replace("{n}", String(s.days)).replace("{rate}", euros(s.rate))
      : (s.vehicle === "bike" ? w.bike : w.car).replace("{n}", String(s.km)).replace("{rate}", euros(s.rate / 100, 4));
  return [
    { text: s.club, size: 11, bold: true },
    { text: w.title, size: 16, bold: true, gap: 10 },
    { text: `${w.volunteer}${colon}${s.volunteer}`, gap: 12 },
    { text: `${w.date}${colon}${s.spentOn}` },
    { text: `${w.label}${colon}${s.label}` },
    { text: detail, gap: 8 },
    { text: `${w.amount}${colon}${euros(s.amountCents)}`, bold: true },
    { text: `${w.approvedBy}${colon}${s.approvedBy}`, gap: 12 },
    { text: w.paid.replace("{date}", s.paidOn).replace("{batch}", s.batch) },
    { text: w.law, size: 8, gap: 16 },
  ];
}

export const statementPdf = (s: StatementInput, locale: Locale) => pdfDocument(statementLines(s, locale), words[locale].title);
