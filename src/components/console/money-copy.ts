import type { Locale } from "@/lib/locale";

/** Hub, step 8 (09/12/2026): the words of « Impayés » and « Remises et essais ». */
type Copy = {
  unpaid: {
    intro: string;
    none: string;
    total: string;
    buckets: { d30: string; d60: string; older: string };
    columns: {
      number: string;
      amount: string;
      due: string;
      late: string;
      reminders: string;
      next: string;
    };
    days: string;
    oldest: string;
    remindersDone: string;
    suspended: string;
    remind: string;
    reminded: string;
    paid: string;
    paidOn: string;
    paidDone: string;
    readOnly: string;
  };
  trials: {
    title: string;
    intro: string;
    none: string;
    endsOn: string;
    over: string;
    left: string;
    auto: string;
    manual: string;
    move: string;
    newEnd: string;
    reason: string;
    save: string;
    saved: string;
  };
  solidarity: {
    title: string;
    intro: string;
    none: string;
    add: string;
    organization: string;
    percent: string;
    percentHelp: string;
    from: string;
    to: string;
    reason: string;
    save: string;
    saved: string;
    stop: string;
    stopReason: string;
    stopped: string;
    running: string;
    ended: string;
    line: string;
    by: string;
  };
  uses: {
    title: string;
    none: string;
    via: Record<"club" | "hub" | "request" | "before", string>;
    unknown: string;
  };
};

const fr: Copy = {
  unpaid: {
    intro:
      "Les factures de la plateforme en retard, par organisation, la plus ancienne dette d'abord. Les cotisations des familles restent au club et n'apparaissent jamais ici.",
    none: "Aucune facture en retard.",
    total: "Total en retard",
    buckets: {
      d30: "Jusqu'à 30 jours",
      d60: "De 31 à 60 jours",
      older: "Plus de 60 jours",
    },
    columns: {
      number: "Facture",
      amount: "Montant",
      due: "Échéance",
      late: "Retard",
      reminders: "Rappels",
      next: "Prochain rappel",
    },
    days: "{n} j",
    oldest: "Plus ancien retard : {n} jours",
    remindersDone: "Les trois rappels sont partis",
    suspended: "Suspendue",
    remind: "Relancer maintenant",
    reminded: "Rappel envoyé à la présidence.",
    paid: "Marquer payée",
    paidOn: "Payée le",
    paidDone: "Facture marquée payée.",
    readOnly: "Vous pouvez lire les impayés, pas les changer.",
  },
  trials: {
    title: "Essais en cours",
    intro:
      "Les abonnements pas encore facturés qui ont une date de fin d'essai. Prolonger demande une raison, gardée au journal.",
    none: "Aucun essai en cours.",
    endsOn: "Fin le {day}",
    over: "Terminé depuis {n} jours, pas encore facturé",
    left: "Encore {n} jours",
    auto: "Facture automatique à la fin",
    manual: "Facture à faire à la main",
    move: "Changer la fin",
    newEnd: "Nouvelle fin de l'essai",
    reason: "Raison (gardée au journal)",
    save: "Enregistrer la fin",
    saved: "Fin de l'essai enregistrée.",
  },
  solidarity: {
    title: "Tarif solidaire",
    intro:
      "Un pourcentage retiré des factures d'une organisation, avec sa raison et sa date de fin. 100 % = gratuit. Il s'applique aux factures dont la période commence pendant sa durée.",
    none: "Aucun tarif solidaire.",
    add: "Accorder un tarif solidaire",
    organization: "Organisation",
    percent: "Réduction (%)",
    percentHelp: "De 10 à 100. 100 % : l'organisation ne paie rien.",
    from: "À partir du",
    to: "Jusqu'au",
    reason: "Raison (gardée au journal)",
    save: "Accorder",
    saved: "Tarif solidaire accordé.",
    stop: "Arrêter",
    stopReason: "Raison de l'arrêt",
    stopped: "Tarif solidaire arrêté.",
    running: "En cours",
    ended: "Terminé",
    line: "-{percent} % du {from} au {to}",
    by: "accordé par {name}",
  },
  uses: {
    title: "Qui a pris les codes",
    none: "Aucun code utilisé.",
    via: {
      club: "par le club",
      hub: "par le hub",
      request: "à la demande d'adhésion",
      before: "avant le suivi",
    },
    unknown: "personne non connue",
  },
};

const nl: Copy = {
  unpaid: {
    intro:
      "De achterstallige facturen van het platform, per organisatie, de oudste schuld eerst. Het lidgeld van de gezinnen blijft bij de club en verschijnt hier nooit.",
    none: "Geen achterstallige facturen.",
    total: "Totaal achterstallig",
    buckets: {
      d30: "Tot 30 dagen",
      d60: "Van 31 tot 60 dagen",
      older: "Meer dan 60 dagen",
    },
    columns: {
      number: "Factuur",
      amount: "Bedrag",
      due: "Vervaldag",
      late: "Achterstand",
      reminders: "Herinneringen",
      next: "Volgende herinnering",
    },
    days: "{n} d",
    oldest: "Oudste achterstand: {n} dagen",
    remindersDone: "De drie herinneringen zijn verstuurd",
    suspended: "Opgeschort",
    remind: "Nu herinneren",
    reminded: "Herinnering verstuurd naar het voorzitterschap.",
    paid: "Als betaald markeren",
    paidOn: "Betaald op",
    paidDone: "Factuur als betaald gemarkeerd.",
    readOnly: "U kunt de achterstanden lezen, niet wijzigen.",
  },
  trials: {
    title: "Lopende proefperiodes",
    intro:
      "De abonnementen die nog niet gefactureerd zijn en een einddatum van de proefperiode hebben. Verlengen vraagt een reden, die in het logboek blijft.",
    none: "Geen lopende proefperiode.",
    endsOn: "Einde op {day}",
    over: "Sinds {n} dagen voorbij, nog niet gefactureerd",
    left: "Nog {n} dagen",
    auto: "Automatische factuur op het einde",
    manual: "Factuur met de hand te maken",
    move: "Einde wijzigen",
    newEnd: "Nieuw einde van de proefperiode",
    reason: "Reden (blijft in het logboek)",
    save: "Einde opslaan",
    saved: "Einde van de proefperiode opgeslagen.",
  },
  solidarity: {
    title: "Solidariteitstarief",
    intro:
      "Een percentage dat van de facturen van een organisatie gaat, met een reden en een einddatum. 100 % = gratis. Het geldt voor facturen waarvan de periode in die tijd begint.",
    none: "Geen solidariteitstarief.",
    add: "Een solidariteitstarief toekennen",
    organization: "Organisatie",
    percent: "Korting (%)",
    percentHelp: "Van 10 tot 100. 100 %: de organisatie betaalt niets.",
    from: "Vanaf",
    to: "Tot",
    reason: "Reden (blijft in het logboek)",
    save: "Toekennen",
    saved: "Solidariteitstarief toegekend.",
    stop: "Stoppen",
    stopReason: "Reden van de stopzetting",
    stopped: "Solidariteitstarief gestopt.",
    running: "Lopend",
    ended: "Afgelopen",
    line: "-{percent} % van {from} tot {to}",
    by: "toegekend door {name}",
  },
  uses: {
    title: "Wie de codes gebruikte",
    none: "Nog geen code gebruikt.",
    via: {
      club: "door de club",
      hub: "door de hub",
      request: "bij de aansluitingsaanvraag",
      before: "vóór de opvolging",
    },
    unknown: "persoon niet gekend",
  },
};

const en: Copy = {
  unpaid: {
    intro:
      "The platform's late invoices, by organisation, the oldest debt first. The families' dues stay with the club and never show here.",
    none: "No late invoice.",
    total: "Total late",
    buckets: {
      d30: "Up to 30 days",
      d60: "31 to 60 days",
      older: "More than 60 days",
    },
    columns: {
      number: "Invoice",
      amount: "Amount",
      due: "Due date",
      late: "Late by",
      reminders: "Reminders",
      next: "Next reminder",
    },
    days: "{n} d",
    oldest: "Oldest delay: {n} days",
    remindersDone: "The three reminders were sent",
    suspended: "Suspended",
    remind: "Remind now",
    reminded: "Reminder sent to the presidency.",
    paid: "Mark as paid",
    paidOn: "Paid on",
    paidDone: "Invoice marked as paid.",
    readOnly: "You can read the late payments, not change them.",
  },
  trials: {
    title: "Running trials",
    intro:
      "The subscriptions not invoiced yet that have a trial end date. Extending asks for a reason, kept in the journal.",
    none: "No running trial.",
    endsOn: "Ends on {day}",
    over: "Over for {n} days, not invoiced yet",
    left: "{n} days left",
    auto: "Invoice sent by itself at the end",
    manual: "Invoice to make by hand",
    move: "Change the end",
    newEnd: "New end of the trial",
    reason: "Reason (kept in the journal)",
    save: "Save the end",
    saved: "End of the trial saved.",
  },
  solidarity: {
    title: "Solidarity rate",
    intro:
      "A percentage taken off an organisation's invoices, with its reason and its end date. 100 % = free. It applies to the invoices whose period starts within it.",
    none: "No solidarity rate.",
    add: "Grant a solidarity rate",
    organization: "Organisation",
    percent: "Reduction (%)",
    percentHelp: "From 10 to 100. 100 %: the organisation pays nothing.",
    from: "From",
    to: "Until",
    reason: "Reason (kept in the journal)",
    save: "Grant",
    saved: "Solidarity rate granted.",
    stop: "Stop",
    stopReason: "Reason for stopping",
    stopped: "Solidarity rate stopped.",
    running: "Running",
    ended: "Ended",
    line: "-{percent} % from {from} to {to}",
    by: "granted by {name}",
  },
  uses: {
    title: "Who took the codes",
    none: "No code used yet.",
    via: {
      club: "by the club",
      hub: "by the hub",
      request: "with the membership request",
      before: "before the follow-up",
    },
    unknown: "person not known",
  },
};

export const moneyCopy: Record<Locale, Copy> = { fr, nl, en };
