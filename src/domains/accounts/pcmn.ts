import { categories } from "../finance/schema";
import { treasuries, treasuryOf } from "./book";

/**
 * Finances aux normes ASBL, étape 4 : l'export pour le comptable, en partie
 * double. Le livre de PCM est une comptabilité simplifiée (une ligne par
 * recette ou dépense) ; un comptable, ou un club qui grandit, travaille en
 * partie double sur le plan comptable minimum normalisé des associations
 * (PCMN, AR du 29 avril 2019). Chaque opération devient une écriture
 * équilibrée : une recette débite la trésorerie et crédite un compte de
 * produits, une dépense débite un compte de charges et crédite la trésorerie.
 *
 * La correspondance catégorie → compte est une proposition : le club, ou son
 * comptable, la change. Pur.
 */
export const treasuryKeys = treasuries;
export type TreasuryKey = (typeof treasuries)[number];
export type Direction = "in" | "out";
export type Category = (typeof categories)[number];

/** Une clé de la correspondance : « in:dues », « out:venue », « treasury:bank ». */
export type MappingKey = `${Direction}:${Category}` | `treasury:${TreasuryKey}`;

/** Un numéro de compte du PCMN : de 3 à 10 chiffres (« 730 », « 730000 »). */
export const accountPattern = /^[0-9]{3,10}$/;

/**
 * Les comptes proposés. Produits : 730 cotisations, 731 dons, 733 subsides,
 * 700 ventes et prestations (le sponsoring est une prestation publicitaire),
 * 743 produits d'exploitation divers. Charges : 601 fournitures, 602 services,
 * 61 services et biens divers. Trésorerie : 550 établissement de crédit,
 * 570 caisse, 499 compte d'attente pour un moyen inconnu.
 */
const defaults: Record<MappingKey, string> = {
  "in:dues": "730000",
  "in:donation": "731000",
  "in:subsidy": "733000",
  "in:sponsor": "700000",
  "in:event": "700000",
  "in:equipment": "700000",
  "in:venue": "743000",
  "in:travel": "743000",
  "in:competition": "743000",
  "in:insurance": "743000",
  "in:affiliation": "743000",
  "in:other": "743000",
  "out:equipment": "601000",
  "out:event": "602000",
  "out:venue": "610000",
  "out:travel": "613000",
  "out:competition": "613000",
  "out:insurance": "613000",
  "out:affiliation": "613000",
  "out:dues": "619000",
  "out:donation": "619000",
  "out:subsidy": "619000",
  "out:sponsor": "619000",
  "out:other": "619000",
  "treasury:bank": "550000",
  "treasury:cash": "570000",
  "treasury:other": "499000",
};

export const mappingKeys = Object.keys(defaults) as MappingKey[];
export const isMappingKey = (k: string): k is MappingKey => k in defaults;
export const defaultAccount = (key: MappingKey) => defaults[key];

/** Le compte d'une clé : celui du club s'il en a choisi un, sinon la proposition. */
export const accountOf = (
  key: MappingKey,
  custom: ReadonlyMap<string, string>,
) => custom.get(key) ?? defaults[key];

export type LedgerRow = {
  entry_no: number;
  occurred_on: string;
  label: string;
  direction: Direction;
  category: string;
  amount_cents: number;
  method: string;
  counterparty: string | null;
  reference: string | null;
};
export type JournalLine = {
  journal: string;
  date: string;
  piece: number;
  account: string;
  label: string;
  debit: number;
  credit: number;
  counterparty: string;
  reference: string;
};

/**
 * Les écritures d'une période : deux lignes par opération, dans l'ordre des
 * numéros de pièce. Les opérations annulées sont laissées de côté (leur effet
 * est nul) : le livre légal, lui, les garde barrées.
 */
export function journalLines(
  rows: readonly LedgerRow[],
  custom: ReadonlyMap<string, string>,
  journal = "FIN",
): JournalLine[] {
  const out: JournalLine[] = [];
  for (const r of [...rows].sort((a, b) => a.entry_no - b.entry_no)) {
    const category = (categories as readonly string[]).includes(r.category)
      ? (r.category as Category)
      : "other";
    const counterpart = accountOf(`${r.direction}:${category}`, custom);
    const treasury = accountOf(`treasury:${treasuryOf(r.method)}`, custom);
    const base = {
      journal,
      date: r.occurred_on,
      piece: r.entry_no,
      label: r.label,
      counterparty: r.counterparty ?? "",
      reference: r.reference ?? "",
    };
    const [debit, credit] =
      r.direction === "in" ? [treasury, counterpart] : [counterpart, treasury];
    out.push(
      { ...base, account: debit, debit: r.amount_cents, credit: 0 },
      { ...base, account: credit, debit: 0, credit: r.amount_cents },
    );
  }
  return out;
}

/** Contrôle : chaque pièce est équilibrée, et le total des débits égale celui des crédits. */
export function balanced(lines: readonly JournalLine[]) {
  const byPiece = new Map<number, number>();
  for (const l of lines)
    byPiece.set(l.piece, (byPiece.get(l.piece) ?? 0) + l.debit - l.credit);
  return [...byPiece.values()].every((v) => v === 0);
}

const csvCell = (v: string | number) => {
  const s = String(v);
  // Une cellule qui commence par = + - @ serait lue comme une formule par un tableur.
  const safe = /^[=+\-@]/.test(s) && typeof v === "string" ? "'" + s : s;
  return /[;"\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const amount = (cents: number) =>
  cents === 0 ? "" : (cents / 100).toFixed(2).replace(".", ",");

/**
 * Le fichier à importer : CSV séparé par des points-virgules, montants à
 * virgule, dates AAAA-MM-JJ, en UTF-8 avec BOM (ce que lisent Excel et les
 * logiciels comptables belges). Les en-têtes viennent de l'écran, dans la
 * langue de la personne.
 */
export function journalCsv(
  lines: readonly JournalLine[],
  head: readonly string[],
) {
  const rows = [head.map(csvCell).join(";")];
  for (const l of lines)
    rows.push(
      [
        l.journal,
        l.date,
        l.piece,
        l.account,
        l.label,
        amount(l.debit),
        amount(l.credit),
        l.counterparty,
        l.reference,
      ]
        .map(csvCell)
        .join(";"),
    );
  return "﻿" + rows.join("\r\n") + "\r\n";
}
