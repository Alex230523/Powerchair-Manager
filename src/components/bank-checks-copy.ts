import type { Locale } from "@/lib/locale";

/** Textes des contrôles du relevé (finances aux normes ASBL, étape 5). */
type Copy = {
  read: string;
  readToday: string;
  neverRead: string;
  stale: string;
  lastLine: string;
  twinLine: string;
  twinLedger: string;
  twinHelp: string;
  check: string;
};

export const bankChecksCopy: Record<Locale, Copy> = {
  fr: {
    read: "Dernier relevé lu il y a {days} jours",
    readToday: "Dernier relevé lu aujourd'hui",
    neverRead: "Aucun relevé lu pour ce compte",
    stale: "À mettre à jour",
    lastLine: "dernière ligne du {date}",
    twinLine:
      "Double probable : une ligne du {date} a le même montant et la même communication.",
    twinLedger:
      "Déjà au livre ? L'opération n° {entry} « {label} » a le même jour, le même montant et la même communication.",
    check: "À vérifier",
    twinHelp:
      "Vérifiez avant d'affecter. Si c'est le même virement, ignorez cette ligne.",
  },
  nl: {
    read: "Laatste uittreksel {days} dagen geleden gelezen",
    readToday: "Laatste uittreksel vandaag gelezen",
    neverRead: "Nog geen uittreksel gelezen voor deze rekening",
    stale: "Bij te werken",
    lastLine: "laatste lijn van {date}",
    twinLine:
      "Waarschijnlijk dubbel: een lijn van {date} heeft hetzelfde bedrag en dezelfde mededeling.",
    twinLedger:
      "Al in het boek? Verrichting nr. {entry} « {label} » heeft dezelfde dag, hetzelfde bedrag en dezelfde mededeling.",
    check: "Te controleren",
    twinHelp:
      "Controleer voor u toewijst. Is het dezelfde overschrijving, negeer dan deze lijn.",
  },
  en: {
    read: "Last statement read {days} days ago",
    readToday: "Last statement read today",
    neverRead: "No statement read for this account yet",
    stale: "Needs updating",
    lastLine: "last line on {date}",
    twinLine:
      "Probable duplicate: a line on {date} has the same amount and the same communication.",
    twinLedger:
      "Already in the book? Operation no. {entry} « {label} » has the same day, amount and communication.",
    check: "To check",
    twinHelp:
      "Check before allocating. If it is the same transfer, ignore this line.",
  },
};
