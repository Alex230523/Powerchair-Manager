import type { Locale } from "@/lib/locale";
import type { TutorialAudience } from "@/domains/tutorial/schema";

/**
 * 05/12/2026: the short tour of an important page, opened the first time a
 * person comes to it, once per account. It never opens over the welcome
 * tour, and « Visite guidée de cette page » (top bar) shows it again.
 *
 * A step points at an element marked `data-tour` (PageHeader, Tabs and the
 * main buttons of a page carry one, see docs/AIDE.md), never at a class or a
 * place in the menu, so that moving a block does not break its tour. A step
 * whose element is missing still shows, without the outline.
 */
type T3 = Record<Locale, string>;
export type PageTourStep = { target: string; title: T3; text: T3 };
export type PageTour = {
  /** Kept in user_page_tour: letters, digits and dashes. */
  id: string;
  /** The page, without the language (« /documents »); a tour is for that page only, not its sub-pages. */
  route: string;
  audiences: readonly TutorialAudience[];
  steps: PageTourStep[];
};

const at = (name: string) => `[data-tour="${name}"]`;
const everyone = [
  "president",
  "coach",
  "player",
  "parent",
  "referee",
  "federation",
] as const;

const help: PageTourStep = {
  target: at("help"),
  title: {
    fr: "L'aide de la page",
    nl: "De hulp bij de pagina",
    en: "Help for this page",
  },
  text: {
    fr: "Le point d'interrogation, en haut, explique pas à pas ce qu'on fait ici. Le panneau, à côté, remontre cette visite.",
    nl: "Het vraagteken bovenaan legt stap voor stap uit wat u hier doet. Het wegwijzertje ernaast toont deze rondleiding opnieuw.",
    en: "The question mark, at the top, explains step by step what you do here. The signpost next to it shows this tour again.",
  },
};

export const pageTours: PageTour[] = [
  {
    id: "documents",
    route: "/documents",
    audiences: everyone,
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Les documents",
          nl: "De documenten",
          en: "The documents",
        },
        text: {
          fr: "Tous les documents du club au même endroit. Ce que le club vous demande est marqué « À fournir ».",
          nl: "Alle documenten van de club op één plaats. Wat de club u vraagt, staat als « Te bezorgen ».",
          en: "All the club's documents in one place. What the club asks you for is marked « To provide ».",
        },
      },
      {
        target: at("page-tabs"),
        title: {
          fr: "Dossiers ou liste",
          nl: "Mappen of lijst",
          en: "Folders or list",
        },
        text: {
          fr: "« Dossiers » range les documents comme sur un ordinateur. « Liste détaillée » permet de chercher par nom.",
          nl: "« Mappen » ordent de documenten zoals op een computer. Met « Gedetailleerde lijst » zoekt u op naam.",
          en: "« Folders » sorts the documents as on a computer. « Detailed list » lets you search by name.",
        },
      },
      help,
    ],
  },
  {
    id: "calendar",
    route: "/calendar",
    audiences: [
      "president",
      "coach",
      "player",
      "parent",
      "referee",
      "federation",
    ],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Le calendrier", nl: "De kalender", en: "The calendar" },
        text: {
          fr: "Les entraînements, matchs et activités du club, semaine par semaine. Touchez une activité pour voir l'heure, le lieu et qui vient.",
          nl: "De trainingen, wedstrijden en activiteiten van de club, week per week. Tik op een activiteit voor het uur, de plaats en wie komt.",
          en: "The club's sessions, matches and activities, week by week. Tap an activity to see the time, the place and who is coming.",
        },
      },
      {
        target: at("page-header"),
        title: {
          fr: "Dire si vous venez",
          nl: "Zeggen of u komt",
          en: "Say whether you come",
        },
        text: {
          fr: "Dans une activité, répondez « Présent », « Absent » ou « Incertain ». Le coach voit votre réponse tout de suite.",
          nl: "Antwoord in een activiteit « Aanwezig », « Afwezig » of « Onzeker ». De coach ziet uw antwoord meteen.",
          en: "In an activity, answer « Present », « Absent » or « Uncertain ». The coach sees your answer at once.",
        },
      },
      help,
    ],
  },
  {
    id: "attendance",
    route: "/attendance",
    audiences: ["president", "coach"],
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Les présences",
          nl: "De aanwezigheden",
          en: "Attendance",
        },
        text: {
          fr: "Ici, vous faites l'appel d'une séance et vous voyez qui a prévenu. Votre pointage reste séparé de la réponse du joueur.",
          nl: "Hier neemt u de aanwezigheden van een sessie op en ziet u wie verwittigd heeft. Uw registratie blijft los van het antwoord van de speler.",
          en: "Here you take the roll of a session and see who warned you. Your check stays apart from the player's answer.",
        },
      },
      {
        target: at("page-tabs"),
        title: {
          fr: "Appel, saison, statistiques",
          nl: "Afroepen, seizoen, statistieken",
          en: "Roll call, season, statistics",
        },
        text: {
          fr: "« Appel » pour la séance du jour, « Saison » pour tout corriger après coup, « Statistiques » pour la présence de chacun.",
          nl: "« Afroepen » voor de sessie van vandaag, « Seizoen » om achteraf te corrigeren, « Statistieken » voor ieders aanwezigheid.",
          en: "« Roll call » for today's session, « Season » to correct afterwards, « Statistics » for everyone's attendance.",
        },
      },
      help,
    ],
  },
  {
    id: "matches",
    route: "/matches",
    audiences: ["president", "coach"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les matchs", nl: "De wedstrijden", en: "Matches" },
        text: {
          fr: "Championnat, coupe, tournois et amicaux. Pour chaque match : la composition, le score et les statistiques des joueurs.",
          nl: "Competitie, beker, toernooien en vriendschappelijke wedstrijden. Per wedstrijd: de opstelling, de score en de spelersstatistieken.",
          en: "League, cup, tournaments and friendlies. For each match: the line-up, the score and the players' statistics.",
        },
      },
      {
        target: at("page-actions"),
        title: {
          fr: "Ajouter un match",
          nl: "Een wedstrijd toevoegen",
          en: "Add a match",
        },
        text: {
          fr: "Le bouton en haut à droite ajoute un match. Ouvrez ensuite le match pour choisir la composition avant le jour J.",
          nl: "De knop rechtsboven voegt een wedstrijd toe. Open daarna de wedstrijd om de opstelling te kiezen voor de dag zelf.",
          en: "The button at the top right adds a match. Then open the match to choose the line-up before the day.",
        },
      },
      help,
    ],
  },
  {
    id: "players",
    route: "/players",
    audiences: ["president", "coach"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les joueurs", nl: "De spelers", en: "Players" },
        text: {
          fr: "La fiche de chaque joueur : coordonnées, équipe, classification et documents. Seules les personnes autorisées voient les données de santé.",
          nl: "De fiche van elke speler: gegevens, team, classificatie en documenten. Alleen bevoegde personen zien de gezondheidsgegevens.",
          en: "Each player's record: contact details, team, classification and documents. Only authorised people see health data.",
        },
      },
      help,
    ],
  },
  {
    id: "dues",
    route: "/dues",
    audiences: ["president", "player", "parent"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les cotisations", nl: "Het lidgeld", en: "Fees" },
        text: {
          fr: "Ce qui est dû, ce qui est payé et les prochaines échéances. Pour payer, ouvrez une ligne : le QR et la communication structurée y sont.",
          nl: "Wat verschuldigd is, wat betaald is en de volgende vervaldagen. Om te betalen opent u een lijn: de QR en de mededeling staan erin.",
          en: "What is due, what is paid and the next due dates. To pay, open a line: the QR code and the structured reference are there.",
        },
      },
      {
        target: at("page-actions"),
        title: {
          fr: "L'attestation pour la mutuelle",
          nl: "Het attest voor het ziekenfonds",
          en: "The mutual insurance attestation",
        },
        text: {
          fr: "En haut, « Attestations pour la mutuelle » : un document qui prouve le paiement, souvent en partie remboursé par la mutualité.",
          nl: "Bovenaan, « Attesten voor het ziekenfonds »: een document dat de betaling bewijst, vaak deels terugbetaald door het ziekenfonds.",
          en: "At the top, « Mutual insurance attestations »: a document proving payment, often partly refunded by the insurer.",
        },
      },
      help,
    ],
  },
  {
    id: "finances",
    route: "/funding",
    audiences: ["president"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les finances", nl: "De financiën", en: "Finances" },
        text: {
          fr: "L'argent du club : recettes, dépenses et historique. Chaque opération garde sa pièce justificative.",
          nl: "Het geld van de club: ontvangsten, uitgaven en geschiedenis. Elke verrichting houdt haar bewijsstuk bij.",
          en: "The club's money: income, expenses and history. Each operation keeps its receipt.",
        },
      },
      {
        target: at("page-actions"),
        title: {
          fr: "Ajouter une opération",
          nl: "Een verrichting toevoegen",
          en: "Add an operation",
        },
        text: {
          fr: "Les boutons en haut ajoutent une recette ou une dépense, ou importent un extrait de banque.",
          nl: "Met de knoppen bovenaan voegt u een ontvangst of uitgave toe, of importeert u een rekeninguittreksel.",
          en: "The buttons at the top add income or an expense, or import a bank statement.",
        },
      },
      help,
    ],
  },
  {
    id: "family",
    route: "/family",
    audiences: ["parent"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Votre famille", nl: "Uw gezin", en: "Your family" },
        text: {
          fr: "Les activités, réponses, autorisations et cotisations de vos enfants, dans tous leurs clubs, au même endroit.",
          nl: "De activiteiten, antwoorden, toestemmingen en het lidgeld van uw kinderen, in al hun clubs, op één plaats.",
          en: "Your children's activities, answers, permissions and fees, in all their clubs, in one place.",
        },
      },
      help,
    ],
  },
  {
    id: "referee",
    route: "/referee",
    audiences: ["referee"],
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Votre espace arbitre",
          nl: "Uw scheidsrechtersruimte",
          en: "Your referee space",
        },
        text: {
          fr: "Vos disponibilités, les matchs qu'on vous confie et vos rapports de match.",
          nl: "Uw beschikbaarheden, de wedstrijden die u krijgt en uw wedstrijdverslagen.",
          en: "Your availability, the matches you are given and your match reports.",
        },
      },
      {
        target: at("page-actions"),
        title: {
          fr: "Accepter ou refuser",
          nl: "Aanvaarden of weigeren",
          en: "Accept or refuse",
        },
        text: {
          fr: "Répondez à chaque désignation. Un refus remet le match dans la liste de la fédération, sans souci pour vous.",
          nl: "Antwoord op elke aanduiding. Een weigering zet de wedstrijd terug op de lijst van de federatie, zonder probleem voor u.",
          en: "Answer each appointment. A refusal puts the match back on the federation's list, with no trouble for you.",
        },
      },
      help,
    ],
  },
  {
    id: "communication",
    route: "/communication",
    audiences: ["president", "coach"],
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "La communication",
          nl: "De communicatie",
          en: "Communication",
        },
        text: {
          fr: "Écrire aux membres du club par e-mail. Un mineur reçoit toujours le message par ses parents.",
          nl: "De leden van de club per e-mail schrijven. Een minderjarige krijgt het bericht altijd via zijn ouders.",
          en: "Write to club members by email. A minor always receives the message through their parents.",
        },
      },
      {
        target: at("page-tabs"),
        title: { fr: "Les onglets", nl: "De tabbladen", en: "The tabs" },
        text: {
          fr: "Un onglet par sorte de message : nouvelles, mails préparés avant un événement, groupes de destinataires.",
          nl: "Eén tabblad per soort bericht: nieuws, mails voorbereid voor een activiteit, groepen ontvangers.",
          en: "One tab per kind of message: news, emails prepared before an event, groups of recipients.",
        },
      },
      help,
    ],
  },
  {
    id: "registrations",
    route: "/registrations",
    audiences: ["president"],
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Les inscriptions",
          nl: "De inschrijvingen",
          en: "Registrations",
        },
        text: {
          fr: "Les demandes envoyées par le formulaire du club. Ouvrez-en une pour l'accepter, la mettre en attente ou demander un complément.",
          nl: "De aanvragen via het formulier van de club. Open er een om ze te aanvaarden, op de wachtlijst te zetten of iets bij te vragen.",
          en: "The requests sent through the club's form. Open one to accept it, put it on the waiting list or ask for more.",
        },
      },
      {
        target: at("page-actions"),
        title: { fr: "Le formulaire", nl: "Het formulier", en: "The form" },
        text: {
          fr: "Le bouton en haut crée ou modifie le formulaire public que les familles remplissent.",
          nl: "De knop bovenaan maakt of wijzigt het openbare formulier dat gezinnen invullen.",
          en: "The button at the top creates or edits the public form families fill in.",
        },
      },
      help,
    ],
  },
  {
    id: "equipment",
    route: "/equipment",
    audiences: ["president", "coach"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Le matériel", nl: "Het materiaal", en: "Equipment" },
        text: {
          fr: "Les fauteuils de sport du club et des joueurs : révisions, batteries, et qui les utilise.",
          nl: "De sportrolstoelen van de club en van de spelers: onderhoud, batterijen, en wie ze gebruikt.",
          en: "The club's and the players' sports wheelchairs: services, batteries, and who uses them.",
        },
      },
      {
        target: at("page-tabs"),
        title: { fr: "Les onglets", nl: "De tabbladen", en: "The tabs" },
        text: {
          fr: "Un onglet par sorte de matériel. L'atelier sert à signaler une panne et à suivre la réparation.",
          nl: "Eén tabblad per soort materiaal. In de werkplaats meldt u een defect en volgt u de herstelling.",
          en: "One tab per kind of equipment. The workshop is where you report a fault and follow the repair.",
        },
      },
      help,
    ],
  },
  {
    id: "settings",
    route: "/settings",
    audiences: ["president", "federation"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les réglages", nl: "De instellingen", en: "Settings" },
        text: {
          fr: "Tout ce qui se règle pour le club : identité, saison, équipes, argent, membres et droits. Chaque bloc ouvre sa page.",
          nl: "Alles wat u voor de club instelt: identiteit, seizoen, teams, geld, leden en rechten. Elk blok opent zijn pagina.",
          en: "Everything you set for the club: identity, season, teams, money, members and rights. Each block opens its page.",
        },
      },
      help,
    ],
  },
  {
    id: "federation-clubs",
    route: "/federation/clubs",
    audiences: ["federation"],
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Les clubs de la fédération",
          nl: "De clubs van de federatie",
          en: "The federation's clubs",
        },
        text: {
          fr: "Chaque club affilié, son président et son affiliation de l'année. Ajoutez un club pour inviter son président.",
          nl: "Elke aangesloten club, zijn voorzitter en zijn aansluiting van het jaar. Voeg een club toe om zijn voorzitter uit te nodigen.",
          en: "Each affiliated club, its president and its yearly affiliation. Add a club to invite its president.",
        },
      },
      help,
    ],
  },
  {
    id: "federation-licenses",
    route: "/federation/licenses",
    audiences: ["federation"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les licences", nl: "De licenties", en: "Licences" },
        text: {
          fr: "Les demandes de licence des clubs. Validez, refusez ou relancez : sans licence active, un joueur ne joue pas en compétition.",
          nl: "De licentieaanvragen van de clubs. Keur goed, weiger of herinner: zonder actieve licentie speelt een speler geen competitie.",
          en: "The clubs' licence requests. Approve, refuse or remind: without an active licence, a player cannot play in competition.",
        },
      },
      help,
    ],
  },
  {
    id: "federation-referees",
    route: "/federation/referees",
    audiences: ["federation"],
    steps: [
      {
        target: at("page-header"),
        title: { fr: "Les arbitres", nl: "De scheidsrechters", en: "Referees" },
        text: {
          fr: "Les arbitres de la fédération et les matchs à couvrir. Désignez un arbitre ; s'il refuse, le match revient dans la liste.",
          nl: "De scheidsrechters van de federatie en de wedstrijden zonder scheidsrechter. Duid er een aan; weigert hij, dan komt de wedstrijd terug op de lijst.",
          en: "The federation's referees and the matches to cover. Appoint a referee; if they refuse, the match goes back on the list.",
        },
      },
      help,
    ],
  },
];

/** The tour of this page for this audience, if there is one. */
export function pageTourFor(
  path: string,
  audience: TutorialAudience | null,
): PageTour | null {
  if (!audience) return null;
  const route = path.replace(/^\/(fr|nl|en)(?=\/|$)/, "") || "/";
  return (
    pageTours.find(
      (t) => t.route === route && t.audiences.includes(audience),
    ) ?? null
  );
}
