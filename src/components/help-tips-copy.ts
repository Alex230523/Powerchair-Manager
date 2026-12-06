import type { Locale } from "@/lib/locale";

/**
 * 05/12/2026: the texts of the « (i) » bubbles (InfoTip), in one place so that
 * the same word is explained the same way everywhere. Each text: one or two
 * sentences, everyday words, « vous ». `label` is what a screen reader says
 * for the button (« Qu'est-ce que … ? »).
 */
export type HelpTipId =
  | "roleClubPresident"
  | "roleCoach"
  | "rolePlayer"
  | "roleGuardian"
  | "roleReferee"
  | "roleFederationPresident"
  | "roleFederationWorker";
type Tip = { label: string; text: string };

export const helpTips: Record<Locale, Record<HelpTipId, Tip>> = {
  fr: {
    roleClubPresident: {
      label: "Que peut faire un président de club ?",
      text: "Vous gérez tout le club : membres, équipes, argent et réglages. Vous pouvez confier une partie du travail à d'autres.",
    },
    roleCoach: {
      label: "Que peut faire un coach ?",
      text: "Vous préparez les entraînements et les matchs de vos équipes, faites l'appel et suivez vos joueurs.",
    },
    rolePlayer: {
      label: "Que peut faire un joueur ?",
      text: "Vous voyez votre agenda, dites si vous venez, déposez vos documents et payez votre cotisation.",
    },
    roleGuardian: {
      label: "Que peut faire un parent ?",
      text: "Vous faites tout cela pour votre enfant : répondre aux invitations, déposer ses documents, payer.",
    },
    roleReferee: {
      label: "Que peut faire un arbitre ?",
      text: "Vous recevez les matchs qu'on vous confie, les acceptez ou les refusez, et donnez vos disponibilités.",
    },
    roleFederationPresident: {
      label: "Que peut faire un président de fédération ?",
      text: "Vous gérez la fédération : clubs, licences, compétitions et arbitres. Vous pouvez confier une partie du travail.",
    },
    roleFederationWorker: {
      label: "Que peut faire un collaborateur de fédération ?",
      text: "Vous travaillez pour la fédération, sur les parties que sa présidence vous a confiées.",
    },
  },
  nl: {
    roleClubPresident: {
      label: "Wat kan een clubvoorzitter doen?",
      text: "U beheert de hele club: leden, teams, geld en instellingen. U kunt een deel van het werk aan anderen toevertrouwen.",
    },
    roleCoach: {
      label: "Wat kan een coach doen?",
      text: "U bereidt de trainingen en wedstrijden van uw teams voor, neemt de aanwezigheden op en volgt uw spelers.",
    },
    rolePlayer: {
      label: "Wat kan een speler doen?",
      text: "U ziet uw agenda, laat weten of u komt, laadt uw documenten op en betaalt uw lidgeld.",
    },
    roleGuardian: {
      label: "Wat kan een ouder doen?",
      text: "U doet dat allemaal voor uw kind: op uitnodigingen antwoorden, documenten opladen, betalen.",
    },
    roleReferee: {
      label: "Wat kan een scheidsrechter doen?",
      text: "U krijgt de wedstrijden die u worden toevertrouwd, aanvaardt of weigert ze, en geeft uw beschikbaarheden op.",
    },
    roleFederationPresident: {
      label: "Wat kan een federatievoorzitter doen?",
      text: "U beheert de federatie: clubs, licenties, competities en scheidsrechters. U kunt een deel van het werk toevertrouwen.",
    },
    roleFederationWorker: {
      label: "Wat kan een medewerker van de federatie doen?",
      text: "U werkt voor de federatie, aan de delen die het voorzitterschap u heeft toevertrouwd.",
    },
  },
  en: {
    roleClubPresident: {
      label: "What can a club president do?",
      text: "You run the whole club: members, teams, money and settings. You can hand part of the work to others.",
    },
    roleCoach: {
      label: "What can a coach do?",
      text: "You prepare your teams' training sessions and matches, take attendance and follow your players.",
    },
    rolePlayer: {
      label: "What can a player do?",
      text: "You see your calendar, say whether you come, upload your documents and pay your dues.",
    },
    roleGuardian: {
      label: "What can a parent do?",
      text: "You do all this for your child: answer invitations, upload documents, pay.",
    },
    roleReferee: {
      label: "What can a referee do?",
      text: "You receive the matches given to you, accept or decline them, and give your availability.",
    },
    roleFederationPresident: {
      label: "What can a federation president do?",
      text: "You run the federation: clubs, licences, competitions and referees. You can hand part of the work to others.",
    },
    roleFederationWorker: {
      label: "What can a federation worker do?",
      text: "You work for the federation, on the parts its presidency has given you.",
    },
  },
};

/** The bubble that explains a role, by its name in the database. */
export const roleTip: Record<string, HelpTipId> = {
  club_president: "roleClubPresident",
  coach: "roleCoach",
  player: "rolePlayer",
  guardian: "roleGuardian",
  referee: "roleReferee",
  federation_president: "roleFederationPresident",
  federation_worker: "roleFederationWorker",
};
