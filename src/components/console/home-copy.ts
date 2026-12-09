import type { Locale } from "@/lib/locale";
import type { ThresholdKey } from "@/domains/console/home-rules";

/** Hub, step 6 (09/12/2026): the words of the home page. */
type Copy = {
  tiles: {
    organizations: string;
    clubs: string;
    federations: string;
    newThisMonth: string;
    players: string;
    playersActive: string;
    registrations: string;
    registrationsMonth: string;
    registrationsAccepted: string;
    requestsWaiting: string;
    payments: string;
    invoicesLate: string;
    duesLate: string;
    duesHint: string;
    mails: string;
    sent7: string;
    failed7: string;
    incidents: string;
    jobsLate: string;
    mailsOverdue: string;
    open: string;
    alert: string;
  };
  todo: {
    all: string;
    mine: string;
    filter: string;
    assign: string;
    nobody: string;
    takenBy: string;
    snoozedUntil: string;
    monday: string;
    later: string;
    laterDay: string;
    laterSave: string;
    wake: string;
    snoozedCount: string;
    noneMine: string;
    assigned: string;
    snoozed: string;
    woken: string;
  };
  news: {
    title: string;
    none: string;
    kinds: Record<
      "organization" | "president" | "paid" | "ticket" | "borrow",
      string
    >;
    noOrganization: string;
  };
  demo: { title: string; intro: string; visit: string; none: string; reason: string };
  trends: string;
  figures: string;
  thresholds: {
    title: string;
    intro: string;
    zero: string;
    ownerOnly: string;
    save: string;
    saved: string;
    keys: Record<ThresholdKey, string>;
  };
};

const fr: Copy = {
  tiles: {
    organizations: "Clubs et fédérations",
    clubs: "clubs",
    federations: "fédérations",
    newThisMonth: "nouvelles ce mois-ci",
    players: "Joueurs actifs",
    playersActive: "joueurs actifs dans les clubs",
    registrations: "Inscriptions du mois",
    registrationsMonth: "demandes d'inscription envoyées",
    registrationsAccepted: "acceptées",
    requestsWaiting: "clubs qui attendent une réponse",
    payments: "Paiements en retard",
    invoicesLate: "factures de la plateforme en retard",
    duesLate: "cotisations en retard dans les clubs",
    duesHint:
      "Un nombre seulement : les montants des familles restent au club.",
    mails: "Mails sur 7 jours",
    sent7: "envoyés",
    failed7: "en échec",
    incidents: "Incidents techniques",
    jobsLate: "tâches de fond en retard",
    mailsOverdue: "mails en attente depuis plus de 30 minutes",
    open: "Ouvrir",
    alert: "Seuil d'alerte atteint",
  },
  todo: {
    all: "Tout",
    mine: "Pour moi",
    filter: "Afficher",
    assign: "Confier à",
    nobody: "Personne",
    takenBy: "Pris par {name}",
    snoozedUntil: "Reporté au {day}",
    monday: "Me le rappeler lundi",
    later: "Reporter…",
    laterDay: "Jusqu'au",
    laterSave: "Reporter",
    wake: "Reprendre maintenant",
    snoozedCount: "Reportés ({n})",
    noneMine: "Rien ne vous est confié pour l'instant.",
    assigned: "C'est noté.",
    snoozed: "La ligne revient le {day}.",
    woken: "La ligne est de retour.",
  },
  news: {
    title: "Ce qui s'est passé",
    none: "Rien de neuf sur les 30 derniers jours.",
    kinds: {
      organization: "Organisation créée",
      president: "Président nommé",
      paid: "Facture payée",
      ticket: "Demande de support ouverte",
      borrow: "Accès de support ouvert",
    },
    noOrganization: "sans organisation",
  },
  demo: {
    title: "Visiter la démo",
    intro: "Ouvre l'organisation de démonstration en lecture seule pendant une heure, comme un accès de support.",
    visit: "Visiter {name}",
    none: "Aucune organisation de démonstration sur cette plateforme.",
    reason: "Visite de la démonstration depuis le hub",
  },
  trends: "Tendances sur douze mois",
  figures: "Tous les chiffres",
  thresholds: {
    title: "Seuils d'alerte",
    intro: "À partir de ce nombre, la tuile passe en orange.",
    zero: "0 : jamais d'alerte.",
    ownerOnly: "Seuls les propriétaires du hub changent les seuils.",
    save: "Enregistrer les seuils",
    saved: "Seuils enregistrés.",
    keys: {
      invoicesLate: "Factures de la plateforme en retard",
      duesLate: "Cotisations en retard dans les clubs",
      mailsFailed7: "Mails en échec sur 7 jours",
      incidents: "Incidents techniques",
      ticketsWaiting24: "Demandes de support sans réponse depuis 24 heures",
      requestsWaiting: "Clubs qui attendent une réponse",
    },
  },
};

const nl: Copy = {
  tiles: {
    organizations: "Clubs en federaties",
    clubs: "clubs",
    federations: "federaties",
    newThisMonth: "nieuw deze maand",
    players: "Actieve spelers",
    playersActive: "actieve spelers in de clubs",
    registrations: "Inschrijvingen van de maand",
    registrationsMonth: "inschrijvingsaanvragen verstuurd",
    registrationsAccepted: "aanvaard",
    requestsWaiting: "clubs die op een antwoord wachten",
    payments: "Achterstallige betalingen",
    invoicesLate: "achterstallige facturen van het platform",
    duesLate: "achterstallige bijdragen in de clubs",
    duesHint:
      "Alleen een aantal: de bedragen van de gezinnen blijven bij de club.",
    mails: "Mails over 7 dagen",
    sent7: "verstuurd",
    failed7: "mislukt",
    incidents: "Technische incidenten",
    jobsLate: "achtergrondtaken te laat",
    mailsOverdue: "mails die langer dan 30 minuten wachten",
    open: "Openen",
    alert: "Alarmdrempel bereikt",
  },
  todo: {
    all: "Alles",
    mine: "Voor mij",
    filter: "Tonen",
    assign: "Toevertrouwen aan",
    nobody: "Niemand",
    takenBy: "Opgenomen door {name}",
    snoozedUntil: "Uitgesteld tot {day}",
    monday: "Herinner me maandag",
    later: "Uitstellen…",
    laterDay: "Tot",
    laterSave: "Uitstellen",
    wake: "Nu hervatten",
    snoozedCount: "Uitgesteld ({n})",
    noneMine: "Er is u voorlopig niets toevertrouwd.",
    assigned: "Genoteerd.",
    snoozed: "De regel komt terug op {day}.",
    woken: "De regel is terug.",
  },
  news: {
    title: "Wat er gebeurd is",
    none: "Niets nieuws in de laatste 30 dagen.",
    kinds: {
      organization: "Organisatie aangemaakt",
      president: "Voorzitter benoemd",
      paid: "Factuur betaald",
      ticket: "Supportvraag geopend",
      borrow: "Supporttoegang geopend",
    },
    noOrganization: "zonder organisatie",
  },
  demo: {
    title: "De demo bezoeken",
    intro: "Opent de demo-organisatie een uur lang alleen-lezen, zoals een supporttoegang.",
    visit: "{name} bezoeken",
    none: "Geen demo-organisatie op dit platform.",
    reason: "Bezoek aan de demo vanuit de hub",
  },
  trends: "Trends over twaalf maanden",
  figures: "Alle cijfers",
  thresholds: {
    title: "Alarmdrempels",
    intro: "Vanaf dit aantal wordt de tegel oranje.",
    zero: "0: nooit een alarm.",
    ownerOnly: "Alleen de eigenaars van de hub wijzigen de drempels.",
    save: "Drempels opslaan",
    saved: "Drempels opgeslagen.",
    keys: {
      invoicesLate: "Achterstallige facturen van het platform",
      duesLate: "Achterstallige bijdragen in de clubs",
      mailsFailed7: "Mislukte mails over 7 dagen",
      incidents: "Technische incidenten",
      ticketsWaiting24: "Supportvragen zonder antwoord sinds 24 uur",
      requestsWaiting: "Clubs die op een antwoord wachten",
    },
  },
};

const en: Copy = {
  tiles: {
    organizations: "Clubs and federations",
    clubs: "clubs",
    federations: "federations",
    newThisMonth: "new this month",
    players: "Active players",
    playersActive: "active players in the clubs",
    registrations: "Registrations this month",
    registrationsMonth: "registration requests sent",
    registrationsAccepted: "accepted",
    requestsWaiting: "clubs waiting for an answer",
    payments: "Late payments",
    invoicesLate: "late platform invoices",
    duesLate: "late dues in the clubs",
    duesHint: "A count only: the families' amounts stay with the club.",
    mails: "Mails over 7 days",
    sent7: "sent",
    failed7: "failed",
    incidents: "Technical incidents",
    jobsLate: "background jobs late",
    mailsOverdue: "mails waiting for more than 30 minutes",
    open: "Open",
    alert: "Alert threshold reached",
  },
  todo: {
    all: "All",
    mine: "For me",
    filter: "Show",
    assign: "Give to",
    nobody: "Nobody",
    takenBy: "Taken by {name}",
    snoozedUntil: "Put off until {day}",
    monday: "Remind me on Monday",
    later: "Put off…",
    laterDay: "Until",
    laterSave: "Put off",
    wake: "Bring back now",
    snoozedCount: "Put off ({n})",
    noneMine: "Nothing is given to you for now.",
    assigned: "Noted.",
    snoozed: "The line comes back on {day}.",
    woken: "The line is back.",
  },
  news: {
    title: "What happened",
    none: "Nothing new in the last 30 days.",
    kinds: {
      organization: "Organisation created",
      president: "President named",
      paid: "Invoice paid",
      ticket: "Support request opened",
      borrow: "Support access opened",
    },
    noOrganization: "no organisation",
  },
  demo: {
    title: "Visit the demo",
    intro: "Opens the demonstration organisation read only for an hour, like a support access.",
    visit: "Visit {name}",
    none: "No demonstration organisation on this platform.",
    reason: "Visit of the demonstration from the hub",
  },
  trends: "Twelve-month trends",
  figures: "All the figures",
  thresholds: {
    title: "Alert thresholds",
    intro: "From this number, the tile turns orange.",
    zero: "0: never an alert.",
    ownerOnly: "Only the hub's owners change the thresholds.",
    save: "Save the thresholds",
    saved: "Thresholds saved.",
    keys: {
      invoicesLate: "Late platform invoices",
      duesLate: "Late dues in the clubs",
      mailsFailed7: "Failed mails over 7 days",
      incidents: "Technical incidents",
      ticketsWaiting24: "Support requests unanswered for 24 hours",
      requestsWaiting: "Clubs waiting for an answer",
    },
  },
};

export const homeCopy: Record<Locale, Copy> = { fr, nl, en };
