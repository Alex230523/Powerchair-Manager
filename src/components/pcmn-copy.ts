import type { Locale } from "@/lib/locale";

/** Textes de l'export PCMN pour le comptable (finances aux normes ASBL, étape 4). */
type Copy = {
  title: string;
  intro: string;
  csv: string;
  xlsx: string;
  help: string;
  mapping: string;
  mappingHelp: string;
  income: string;
  expenses: string;
  treasury: string;
  treasuries: Record<"bank" | "cash" | "other", string>;
  account: string;
  proposed: string;
  custom: string;
  save: string;
  reset: string;
  saved: string;
  head: [
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
    string,
  ];
  sheet: string;
};

const fr: Copy = {
  title: "Export pour le comptable",
  intro:
    "Les opérations de l'exercice en partie double, sur le plan comptable des associations (PCMN).",
  csv: "Télécharger les écritures (CSV)",
  xlsx: "Télécharger les écritures (Excel)",
  help: "Chaque opération devient deux lignes équilibrées. Les opérations annulées n'y sont pas.",
  mapping: "Comptes utilisés",
  mappingHelp:
    "Parasport Manager propose un compte par catégorie. Votre comptable peut les changer ici.",
  income: "Recettes",
  expenses: "Dépenses",
  treasury: "Trésorerie",
  treasuries: {
    bank: "Banque",
    cash: "Caisse",
    other: "Moyen non précisé (compte d'attente)",
  },
  account: "Compte",
  proposed: "proposé : {account}",
  custom: "modifié",
  save: "Enregistrer",
  reset: "Reprendre la proposition",
  saved: "Compte enregistré.",
  head: [
    "Journal",
    "Date",
    "Pièce",
    "Compte",
    "Libellé",
    "Débit",
    "Crédit",
    "Tiers",
    "Référence",
  ],
  sheet: "Écritures",
};

const nl: Copy = {
  title: "Export voor de boekhouder",
  intro:
    "De verrichtingen van het boekjaar in dubbele boekhouding, volgens het rekeningenstelsel voor verenigingen (MAR).",
  csv: "Boekingen downloaden (CSV)",
  xlsx: "Boekingen downloaden (Excel)",
  help: "Elke verrichting wordt twee evenwichtige lijnen. Geannuleerde verrichtingen staan er niet in.",
  mapping: "Gebruikte rekeningen",
  mappingHelp:
    "Parasport Manager stelt per categorie een rekening voor. Uw boekhouder kan ze hier wijzigen.",
  income: "Ontvangsten",
  expenses: "Uitgaven",
  treasury: "Thesaurie",
  treasuries: {
    bank: "Bank",
    cash: "Kas",
    other: "Onbekend middel (wachtrekening)",
  },
  account: "Rekening",
  proposed: "voorgesteld: {account}",
  custom: "gewijzigd",
  save: "Opslaan",
  reset: "Voorstel terugzetten",
  saved: "Rekening opgeslagen.",
  head: [
    "Dagboek",
    "Datum",
    "Stuk",
    "Rekening",
    "Omschrijving",
    "Debet",
    "Credit",
    "Derde",
    "Referentie",
  ],
  sheet: "Boekingen",
};

const en: Copy = {
  title: "Export for the accountant",
  intro:
    "The year's operations in double entry, on the Belgian chart of accounts for associations (PCMN).",
  csv: "Download the entries (CSV)",
  xlsx: "Download the entries (Excel)",
  help: "Each operation becomes two balanced lines. Cancelled operations are left out.",
  mapping: "Accounts used",
  mappingHelp:
    "Parasport Manager proposes one account per category. Your accountant can change them here.",
  income: "Income",
  expenses: "Expenses",
  treasury: "Treasury",
  treasuries: {
    bank: "Bank",
    cash: "Cash",
    other: "Unknown method (suspense account)",
  },
  account: "Account",
  proposed: "proposed: {account}",
  custom: "changed",
  save: "Save",
  reset: "Back to the proposal",
  saved: "Account saved.",
  head: [
    "Journal",
    "Date",
    "Entry",
    "Account",
    "Description",
    "Debit",
    "Credit",
    "Party",
    "Reference",
  ],
  sheet: "Entries",
};

export const pcmnCopy: Record<Locale, Copy> = { fr, nl, en };
