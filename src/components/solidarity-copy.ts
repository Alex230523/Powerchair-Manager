import type { Locale } from "@/lib/locale";

/** Textes de l'aide solidaire sur une cotisation (finances aux normes ASBL, étape 6). */
type Copy = {
  askTitle: string;
  askIntro: string;
  fee: string;
  message: string;
  messageHelp: string;
  send: string;
  sent: string;
  mineTitle: string;
  status: Record<"open" | "granted" | "declined" | "withdrawn", string>;
  grantedOf: string;
  withdraw: string;
  withdrawn: string;
  inboxTitle: string;
  inboxIntro: string;
  noMessage: string;
  left: string;
  amount: string;
  answer: string;
  answerHelp: string;
  grant: string;
  decline: string;
  granted: string;
  declined: string;
  summary: string;
  empty: string;
};

export const solidarityCopy: Record<Locale, Copy> = {
  fr: {
    askTitle: "Besoin d'un coup de main pour la cotisation ?",
    askIntro:
      "Seule la présidence du club lit votre demande. Aucun justificatif n'est demandé.",
    fee: "Cotisation",
    message: "Un mot pour la présidence (facultatif)",
    messageHelp: "Votre message est chiffré, puis effacé dès la réponse.",
    send: "Demander une aide",
    sent: "Demande envoyée. La présidence vous répond ici.",
    mineTitle: "Vos demandes d'aide",
    status: {
      open: "En cours",
      granted: "Accordée",
      declined: "Pas cette fois",
      withdrawn: "Retirée",
    },
    grantedOf: "Aide de {amount} déduite de la cotisation.",
    withdraw: "Retirer ma demande",
    withdrawn: "Demande retirée.",
    inboxTitle: "Demandes d'aide",
    inboxIntro:
      "Vous seuls les lisez. Une aide accordée apparaît ailleurs comme une simple réduction.",
    noMessage: "Pas de message.",
    left: "Reste à payer : {amount}",
    amount: "Aide accordée (€)",
    answer: "Réponse à la famille (facultatif)",
    answerHelp: "La famille la lit dans ses cotisations.",
    grant: "Accorder",
    decline: "Ne pas accorder",
    granted: "Aide accordée. La cotisation est réduite.",
    declined: "Réponse envoyée.",
    summary: "{count} aide(s) accordée(s), {amount} au total.",
    empty: "Aucune demande en attente.",
  },
  nl: {
    askTitle: "Hulp nodig bij het lidgeld?",
    askIntro:
      "Alleen het voorzitterschap van de club leest uw aanvraag. Er is geen bewijsstuk nodig.",
    fee: "Lidgeld",
    message: "Een woordje voor het voorzitterschap (optioneel)",
    messageHelp:
      "Uw bericht wordt versleuteld en gewist zodra er een antwoord is.",
    send: "Hulp vragen",
    sent: "Aanvraag verstuurd. Het voorzitterschap antwoordt u hier.",
    mineTitle: "Uw hulpaanvragen",
    status: {
      open: "Lopend",
      granted: "Toegekend",
      declined: "Deze keer niet",
      withdrawn: "Ingetrokken",
    },
    grantedOf: "Hulp van {amount} afgetrokken van het lidgeld.",
    withdraw: "Mijn aanvraag intrekken",
    withdrawn: "Aanvraag ingetrokken.",
    inboxTitle: "Hulpaanvragen",
    inboxIntro:
      "Alleen u leest ze. Toegekende hulp verschijnt elders als een gewone korting.",
    noMessage: "Geen bericht.",
    left: "Nog te betalen: {amount}",
    amount: "Toegekende hulp (€)",
    answer: "Antwoord aan het gezin (optioneel)",
    answerHelp: "Het gezin leest het bij zijn lidgelden.",
    grant: "Toekennen",
    decline: "Niet toekennen",
    granted: "Hulp toegekend. Het lidgeld is verlaagd.",
    declined: "Antwoord verstuurd.",
    summary: "{count} hulp(en) toegekend, {amount} in totaal.",
    empty: "Geen aanvragen in afwachting.",
  },
  en: {
    askTitle: "Need a hand with the fee?",
    askIntro:
      "Only the club's presidency reads your request. No proof is asked.",
    fee: "Fee",
    message: "A word for the presidency (optional)",
    messageHelp:
      "Your message is encrypted, then erased as soon as it is answered.",
    send: "Ask for help",
    sent: "Request sent. The presidency answers you here.",
    mineTitle: "Your requests for help",
    status: {
      open: "Open",
      granted: "Granted",
      declined: "Not this time",
      withdrawn: "Withdrawn",
    },
    grantedOf: "Help of {amount} taken off the fee.",
    withdraw: "Withdraw my request",
    withdrawn: "Request withdrawn.",
    inboxTitle: "Requests for help",
    inboxIntro:
      "Only you read them. Help granted shows elsewhere as a plain discount.",
    noMessage: "No message.",
    left: "Left to pay: {amount}",
    amount: "Help granted (€)",
    answer: "Answer to the family (optional)",
    answerHelp: "The family reads it with its fees.",
    grant: "Grant",
    decline: "Do not grant",
    granted: "Help granted. The fee is reduced.",
    declined: "Answer sent.",
    summary: "{count} help(s) granted, {amount} in total.",
    empty: "No request waiting.",
  },
};
