import type { TutorialAudience } from "@/domains/tutorial/schema";

/**
 * Wave 17 (O1): the first-connection tour. Each step points at a part of the
 * screen (a CSS selector, highlighted when it is visible). Players and parents
 * get their own steps by adding them here.
 */
export type TutorialStep = { target: string; title: string; text: string };
type Copy = {
  label: string;
  /** The tour of a page: its label, the button that shows it again, and the switch that stops them all. */
  pageLabel: string;
  pageTour: string;
  offLabel: string;
  offHelp: string;
  step: string;
  skip: string;
  previous: string;
  next: string;
  finish: string;
  settingsTitle: string;
  settingsText: string;
  replay: string;
  steps: Partial<Record<TutorialAudience, TutorialStep[]>>;
};

/**
 * 05/12/2026: a step points at an element marked `data-tour` (the menu entries
 * carry `nav-<route>`, see app-shell), never at its place in the menu: the
 * menu is being reorganised, an attribute follows the entry wherever it goes.
 */
const tour = (name: string) => `[data-tour="${name}"]`;
const targets = {
  team: ".scope-bar",
  calendar: tour("nav-calendar"),
  attendance: tour("nav-attendance"),
  tasks: tour("nav-tasks"),
  profile: ".profile-menu > summary",
  documents: tour("nav-documents"),
  referee: tour("nav-referee"),
  family: tour("nav-family"),
  dues: tour("nav-dues"),
  players: tour("nav-players"),
  setup: tour("setup-card"),
  help: tour("help"),
  clubs: tour("nav-federation-clubs"),
  licenses: tour("nav-federation-licenses"),
  designations: tour("nav-federation-referees"),
  circulars: tour("nav-circulars"),
};

export const tutorialCopy: Record<"fr" | "nl" | "en", Copy> = {
  fr: {
    label: "Premiers pas",
    pageLabel: "Visite de la page",
    pageTour: "Visite guidée de cette page",
    offLabel: "Ne plus me proposer de visite guidée",
    offHelp: "Les visites ne s'ouvriront plus seules. Le bouton « Visite guidée de cette page », en haut, les montre quand vous le voulez.",
    step: "Étape {n} sur {total}",
    skip: "Passer",
    previous: "Précédent",
    next: "Suivant",
    finish: "Terminer",
    settingsTitle: "Premiers pas",
    settingsText: "La visite guidée de la première connexion.",
    replay: "Revoir la visite guidée",
    steps: {
      coach: [
        { target: targets.team, title: "La saison", text: "En haut de l'écran, choisissez la saison. Les présences, le calendrier et les statistiques ont leur propre filtre par équipe." },
        { target: targets.calendar, title: "Le calendrier", text: "Ouvrez « Calendrier » puis « Nouvel événement » et choisissez « Entraînement » pour créer une séance." },
        { target: targets.attendance, title: "L'appel des présences", text: "Dans « Présences », ouvrez la séance et cochez qui est là. Les joueurs ont pu répondre à l'avance." },
        { target: targets.tasks, title: "À faire", text: "Vos tâches, par type : transport, entraînement, documents. Cochez-les quand c'est fait." },
        { target: targets.profile, title: "Votre profil", text: "Depuis votre nom, ouvrez votre fiche : permis de conduire, formations et demande de validation." },
      ],
      player: [
        { target: targets.calendar, title: "Votre agenda", text: "Vos entraînements et matchs. Ouvrez une séance pour dire si vous serez là." },
        { target: targets.documents, title: "Vos documents", text: "Les documents que le club vous demande : déposez-les ici, le club les vérifie." },
        { target: targets.tasks, title: "À faire", text: "Ce que le club vous confie, avec la date. Cochez quand c'est fait." },
        { target: targets.profile, title: "Votre profil", text: "Depuis votre nom : votre fiche, votre photo, vos notifications et votre langue." },
      ],
      president: [
        { target: targets.setup, title: "Bien démarrer", text: "Sur l'accueil, la carte « Bien démarrer » donne les étapes pour lancer le club. Chaque étape a son bouton." },
        { target: targets.players, title: "Les joueurs", text: "Dans « Joueurs », ajoutez vos joueurs un par un ou importez une liste, puis invitez-les." },
        { target: targets.profile, title: "Inviter votre équipe", text: "Depuis votre nom, ouvrez « Réglages » puis « Membres et droits » pour inviter coachs, parents et joueurs." },
        { target: targets.dues, title: "Les cotisations", text: "Créez les cotisations de la saison. Les familles paient par QR code et vous voyez qui a payé." },
        { target: targets.help, title: "L'aide", text: "Le point d'interrogation, en haut, ouvre l'aide de la page où vous êtes." },
      ],
      parent: [
        { target: targets.family, title: "Votre famille", text: "Ici, les prochaines activités de vos enfants et ce qui attend votre réponse." },
        { target: targets.calendar, title: "Le calendrier", text: "Les entraînements et les matchs. Dites si votre enfant sera là." },
        { target: targets.documents, title: "Les documents", text: "Les documents que le club demande : déposez une photo ou un PDF." },
        { target: targets.dues, title: "Les cotisations", text: "Ce qui reste à payer. Le bouton « Payer » affiche un QR code pour votre banque." },
        { target: targets.help, title: "L'aide", text: "Le point d'interrogation, en haut, ouvre l'aide de la page où vous êtes." },
      ],
      federation: [
        { target: targets.clubs, title: "Les clubs", text: "Ajoutez un club et invitez son président. Le club reçoit ses accès par e-mail." },
        { target: targets.licenses, title: "Les licences", text: "Les licences des joueurs, club par club : à valider, valides ou expirées." },
        { target: targets.designations, title: "Les désignations", text: "Désignez un arbitre pour chaque match et suivez sa réponse." },
        { target: targets.circulars, title: "Les circulaires", text: "Écrivez à tous les clubs en une fois, et voyez qui a lu." },
        { target: targets.help, title: "L'aide", text: "Le point d'interrogation, en haut, ouvre l'aide de la page où vous êtes." },
      ],
      referee: [
        { target: targets.referee, title: "Vos désignations", text: "Les matchs qui vous sont confiés : acceptez-les ou refusez-les, et indiquez vos disponibilités." },
        { target: targets.calendar, title: "Votre agenda", text: "Toutes vos désignations au même endroit, à ajouter à votre agenda personnel." },
        { target: targets.tasks, title: "À faire", text: "Ce que la fédération vous confie : formations, rapports, étapes de votre accueil." },
        { target: targets.profile, title: "Votre profil", text: "Depuis votre nom : votre fiche, votre photo, vos notifications et votre langue." },
      ],
    },
  },
  nl: {
    label: "Eerste stappen",
    pageLabel: "Rondleiding van de pagina",
    pageTour: "Rondleiding van deze pagina",
    offLabel: "Geen rondleidingen meer voorstellen",
    offHelp: "De rondleidingen openen niet meer vanzelf. De knop « Rondleiding van deze pagina », bovenaan, toont ze wanneer u wilt.",
    step: "Stap {n} van {total}",
    skip: "Overslaan",
    previous: "Vorige",
    next: "Volgende",
    finish: "Klaar",
    settingsTitle: "Eerste stappen",
    settingsText: "De rondleiding bij de eerste aanmelding.",
    replay: "De rondleiding opnieuw bekijken",
    steps: {
      coach: [
        { target: targets.team, title: "Het seizoen", text: "Kies bovenaan het seizoen. Aanwezigheden, kalender en statistieken hebben hun eigen filter per team." },
        { target: targets.calendar, title: "De kalender", text: "Open « Kalender », dan « Nieuw evenement » en kies « Training » om een sessie aan te maken." },
        { target: targets.attendance, title: "De aanwezigheden", text: "Open in « Aanwezigheden » de sessie en vink aan wie er is. Spelers konden vooraf antwoorden." },
        { target: targets.tasks, title: "Te doen", text: "Uw taken per soort: vervoer, training, documenten. Vink ze aan wanneer ze gedaan zijn." },
        { target: targets.profile, title: "Uw profiel", text: "Open via uw naam uw fiche: rijbewijs, opleidingen en validatieaanvraag." },
      ],
      player: [
        { target: targets.calendar, title: "Uw agenda", text: "Uw trainingen en wedstrijden. Open een sessie om te laten weten of u er bent." },
        { target: targets.documents, title: "Uw documenten", text: "De documenten die de club vraagt: laad ze hier op, de club kijkt ze na." },
        { target: targets.tasks, title: "Te doen", text: "Wat de club u toevertrouwt, met de datum. Vink het aan wanneer het gedaan is." },
        { target: targets.profile, title: "Uw profiel", text: "Via uw naam: uw fiche, uw foto, uw meldingen en uw taal." },
      ],
      president: [
        { target: targets.setup, title: "Goed beginnen", text: "Op het onthaal geeft de kaart « Goed beginnen » de stappen om de club op te starten. Elke stap heeft zijn knop." },
        { target: targets.players, title: "De spelers", text: "Voeg in « Spelers » uw spelers één voor één toe of importeer een lijst, en nodig ze daarna uit." },
        { target: targets.profile, title: "Uw ploeg uitnodigen", text: "Open via uw naam « Instellingen » en dan « Leden en rechten » om coaches, ouders en spelers uit te nodigen." },
        { target: targets.dues, title: "De lidgelden", text: "Maak de lidgelden van het seizoen aan. Gezinnen betalen met een QR-code en u ziet wie betaald heeft." },
        { target: targets.help, title: "De hulp", text: "Het vraagteken bovenaan opent de hulp van de pagina waar u bent." },
      ],
      parent: [
        { target: targets.family, title: "Uw gezin", text: "Hier de volgende activiteiten van uw kinderen en wat op uw antwoord wacht." },
        { target: targets.calendar, title: "De kalender", text: "De trainingen en wedstrijden. Laat weten of uw kind er zal zijn." },
        { target: targets.documents, title: "De documenten", text: "De documenten die de club vraagt: laad een foto of een pdf op." },
        { target: targets.dues, title: "De lidgelden", text: "Wat nog te betalen is. De knop « Betalen » toont een QR-code voor uw bank." },
        { target: targets.help, title: "De hulp", text: "Het vraagteken bovenaan opent de hulp van de pagina waar u bent." },
      ],
      federation: [
        { target: targets.clubs, title: "De clubs", text: "Voeg een club toe en nodig de voorzitter uit. De club krijgt zijn toegang per e-mail." },
        { target: targets.licenses, title: "De licenties", text: "De licenties van de spelers, club per club: te valideren, geldig of vervallen." },
        { target: targets.designations, title: "De aanduidingen", text: "Duid voor elke wedstrijd een scheidsrechter aan en volg zijn antwoord." },
        { target: targets.circulars, title: "De omzendbrieven", text: "Schrijf alle clubs in één keer aan, en zie wie gelezen heeft." },
        { target: targets.help, title: "De hulp", text: "Het vraagteken bovenaan opent de hulp van de pagina waar u bent." },
      ],
      referee: [
        { target: targets.referee, title: "Uw aanduidingen", text: "De wedstrijden die u worden toevertrouwd: aanvaard of weiger ze, en geef uw beschikbaarheden op." },
        { target: targets.calendar, title: "Uw agenda", text: "Al uw aanduidingen op één plaats, toe te voegen aan uw eigen agenda." },
        { target: targets.tasks, title: "Te doen", text: "Wat de federatie u toevertrouwt: opleidingen, verslagen, stappen van uw onthaal." },
        { target: targets.profile, title: "Uw profiel", text: "Via uw naam: uw fiche, uw foto, uw meldingen en uw taal." },
      ],
    },
  },
  en: {
    label: "First steps",
    pageLabel: "Page tour",
    pageTour: "Guided tour of this page",
    offLabel: "Stop offering guided tours",
    offHelp: "Tours will no longer open by themselves. The « Guided tour of this page » button, at the top, shows them whenever you like.",
    step: "Step {n} of {total}",
    skip: "Skip",
    previous: "Previous",
    next: "Next",
    finish: "Finish",
    settingsTitle: "First steps",
    settingsText: "The guided tour of the first connection.",
    replay: "Replay the guided tour",
    steps: {
      coach: [
        { target: targets.team, title: "The season", text: "At the top of the screen, choose the season. Attendance, the calendar and the statistics have their own filter by team." },
        { target: targets.calendar, title: "The calendar", text: "Open « Calendar », then « New event » and choose « Training » to create a session." },
        { target: targets.attendance, title: "Taking attendance", text: "In « Attendance », open the session and tick who is there. Players could answer beforehand." },
        { target: targets.tasks, title: "To do", text: "Your tasks, by type: transport, training, documents. Tick them once done." },
        { target: targets.profile, title: "Your profile", text: "From your name, open your file: driving licence, courses and validation request." },
      ],
      player: [
        { target: targets.calendar, title: "Your calendar", text: "Your training sessions and matches. Open a session to say whether you will be there." },
        { target: targets.documents, title: "Your documents", text: "The documents the club asks you for: upload them here, the club checks them." },
        { target: targets.tasks, title: "To do", text: "What the club gives you to do, with the date. Tick it once done." },
        { target: targets.profile, title: "Your profile", text: "From your name: your file, your photo, your notifications and your language." },
      ],
      president: [
        { target: targets.setup, title: "Getting started", text: "On the home page, the « Getting started » card gives the steps to launch the club. Each step has its button." },
        { target: targets.players, title: "The players", text: "In « Players », add your players one by one or import a list, then invite them." },
        { target: targets.profile, title: "Invite your team", text: "From your name, open « Settings » then « Members and rights » to invite coaches, parents and players." },
        { target: targets.dues, title: "The dues", text: "Create the season's dues. Families pay by QR code and you see who has paid." },
        { target: targets.help, title: "Help", text: "The question mark, at the top, opens the help of the page you are on." },
      ],
      parent: [
        { target: targets.family, title: "Your family", text: "Here, your children's next activities and what is waiting for your answer." },
        { target: targets.calendar, title: "The calendar", text: "Training sessions and matches. Say whether your child will be there." },
        { target: targets.documents, title: "The documents", text: "The documents the club asks for: upload a photo or a PDF." },
        { target: targets.dues, title: "The dues", text: "What is left to pay. The « Pay » button shows a QR code for your bank." },
        { target: targets.help, title: "Help", text: "The question mark, at the top, opens the help of the page you are on." },
      ],
      federation: [
        { target: targets.clubs, title: "The clubs", text: "Add a club and invite its president. The club receives its access by e-mail." },
        { target: targets.licenses, title: "The licences", text: "The players' licences, club by club: to approve, valid or expired." },
        { target: targets.designations, title: "The appointments", text: "Appoint a referee for each match and follow the answer." },
        { target: targets.circulars, title: "The circulars", text: "Write to every club at once, and see who has read it." },
        { target: targets.help, title: "Help", text: "The question mark, at the top, opens the help of the page you are on." },
      ],
      referee: [
        { target: targets.referee, title: "Your appointments", text: "The matches given to you: accept or decline them, and give your availability." },
        { target: targets.calendar, title: "Your calendar", text: "All your appointments in one place, to add to your own calendar." },
        { target: targets.tasks, title: "To do", text: "What the federation gives you to do: training, reports, steps of your welcome." },
        { target: targets.profile, title: "Your profile", text: "From your name: your file, your photo, your notifications and your language." },
      ],
    },
  },
};
