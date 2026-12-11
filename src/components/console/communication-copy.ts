import type { Locale } from "@/lib/locale";

/** Hub, step 9 (11/12/2026): the words of « Annonces », « Bandeau » and « Nouveautés ». */
type Copy = {
  languages: { fr: string; nl: string; en: string };
  otherLanguages: string;
  otherLanguagesHelp: string;
  readOnly: string;
  announcements: {
    intro: string;
    write: string;
    scope: string;
    scopes: { all: string; federation: string; country: string };
    federation: string;
    country: string;
    who: string;
    presets: Record<string, string>;
    title: string;
    body: string;
    email: string;
    emailHelp: string;
    check: string;
    count: string;
    countNone: string;
    send: string;
    sent: string;
    history: string;
    none: string;
    line: string;
    withEmail: string;
    appOnly: string;
  };
  banner: {
    intro: string;
    showing: string;
    planned: string;
    none: string;
    everyone: string;
    for: string;
    until: string;
    from: string;
    stop: string;
    stopped: string;
    write: string;
    text: string;
    level: string;
    levels: { info: string; warning: string };
    where: string;
    starts: string;
    ends: string;
    preview: string;
    save: string;
    saved: string;
    past: string;
  };
  releases: {
    intro: string;
    write: string;
    day: string;
    roles: string;
    roleNames: Record<string, string>;
    link: string;
    linkHelp: string;
    title: string;
    text: string;
    save: string;
    saved: string;
    list: string;
    none: string;
    draft: string;
    published: string;
    withdrawn: string;
    publish: string;
    publishedDone: string;
    withdraw: string;
    withdrawnDone: string;
    read: string;
    files: string;
  };
};

export const communicationCopy: Record<Locale, Copy> = {
  fr: {
    languages: { fr: "Français", nl: "Néerlandais", en: "Anglais" },
    otherLanguages: "Autres langues (facultatif)",
    otherLanguagesHelp: "Sans traduction, la personne lit le français.",
    readOnly: "Vous pouvez lire cette page, pas la modifier.",
    announcements: {
      intro:
        "Un message de la plateforme à tous, à une fédération et ses clubs, à un pays ou à certains rôles. Chaque personne le reçoit une fois, dans ses notifications.",
      write: "Écrire une annonce",
      scope: "Pour",
      scopes: {
        all: "Toute la plateforme",
        federation: "Une fédération et ses clubs",
        country: "Un pays",
      },
      federation: "Fédération",
      country: "Pays",
      who: "Qui",
      presets: {
        everyone: "Tous les membres",
        presidents: "Présidents seulement",
        staff: "Présidents, équipe fédérale et coachs",
        coaches: "Coachs",
        referees: "Arbitres",
        families: "Joueurs et parents",
      },
      title: "Titre",
      body: "Message",
      email: "Envoyer aussi par e-mail",
      emailHelp:
        "Chacun garde ses propres réglages : qui a coupé les e-mails ne le reçoit que dans l'application.",
      check: "Compter les destinataires",
      count: "{n} personnes dans {o} organisations recevront cette annonce.",
      countNone: "Personne ne correspond à ces destinataires.",
      send: "Envoyer à {n} personnes",
      sent: "Annonce envoyée.",
      history: "Annonces envoyées",
      none: "Aucune annonce envoyée pour l'instant.",
      line: "{who} · {n} destinataires · {read} lues · par {name}",
      withEmail: "notification et e-mail",
      appOnly: "notification seulement",
    },
    banner: {
      intro:
        "Une phrase en haut de toutes les pages, ou de celles d'une fédération et de ses clubs, entre deux moments. Par exemple : « Mise à jour samedi entre 7 h et 8 h ».",
      showing: "Affiché maintenant",
      planned: "Prévu",
      none: "Aucun bandeau en cours ni prévu.",
      everyone: "toute la plateforme",
      for: "pour {name}",
      until: "jusqu'au {date}",
      from: "du {from} au {to}",
      stop: "Retirer",
      stopped: "Bandeau retiré.",
      write: "Poser un bandeau",
      text: "Phrase",
      level: "Niveau",
      levels: { info: "Information", warning: "Attention" },
      where: "Où",
      starts: "Début",
      ends: "Fin",
      preview: "Aperçu",
      save: "Poser le bandeau",
      saved: "Bandeau posé.",
      past: "Anciens bandeaux",
    },
    releases: {
      intro:
        "Une note de version écrite ici rejoint la page « Nouveautés » de chacun, à côté de celles livrées avec l'application. Elle reste un brouillon jusqu'à « Publier ».",
      write: "Écrire une nouveauté",
      day: "Date",
      roles: "Pour qui",
      roleNames: {
        all: "Tout le monde",
        president: "Présidents",
        coach: "Coachs",
        player: "Joueurs",
        parent: "Parents",
        federation: "Fédérations",
      },
      link: "Page à ouvrir",
      linkHelp:
        "Le chemin de la page, par exemple /calendar. « / » pour l'accueil.",
      title: "Titre",
      text: "Texte",
      save: "Enregistrer le brouillon",
      saved: "Brouillon enregistré.",
      list: "Nouveautés écrites dans le hub",
      none: "Aucune nouveauté écrite ici pour l'instant.",
      draft: "Brouillon",
      published: "Publiée",
      withdrawn: "Retirée",
      publish: "Publier",
      publishedDone: "Nouveauté publiée.",
      withdraw: "Retirer",
      withdrawnDone: "Nouveauté retirée.",
      read: "{n} lectures",
      files:
        "Les nouveautés livrées avec l'application (dossier content/changelog) restent écrites avec le code.",
    },
  },
  nl: {
    languages: { fr: "Frans", nl: "Nederlands", en: "Engels" },
    otherLanguages: "Andere talen (optioneel)",
    otherLanguagesHelp: "Zonder vertaling leest de persoon het Frans.",
    readOnly: "U kunt deze pagina lezen, niet wijzigen.",
    announcements: {
      intro:
        "Een bericht van het platform aan iedereen, aan een federatie en haar clubs, aan een land of aan bepaalde rollen. Iedereen ontvangt het één keer, in de meldingen.",
      write: "Een aankondiging schrijven",
      scope: "Voor",
      scopes: {
        all: "Het hele platform",
        federation: "Een federatie en haar clubs",
        country: "Een land",
      },
      federation: "Federatie",
      country: "Land",
      who: "Wie",
      presets: {
        everyone: "Alle leden",
        presidents: "Alleen voorzitters",
        staff: "Voorzitters, federatieteam en coaches",
        coaches: "Coaches",
        referees: "Scheidsrechters",
        families: "Spelers en ouders",
      },
      title: "Titel",
      body: "Bericht",
      email: "Ook per e-mail versturen",
      emailHelp:
        "Iedereen houdt zijn eigen instellingen: wie e-mails uitschakelde, ontvangt het alleen in de applicatie.",
      check: "Ontvangers tellen",
      count: "{n} personen in {o} organisaties ontvangen deze aankondiging.",
      countNone: "Niemand past bij deze ontvangers.",
      send: "Versturen naar {n} personen",
      sent: "Aankondiging verstuurd.",
      history: "Verstuurde aankondigingen",
      none: "Nog geen aankondiging verstuurd.",
      line: "{who} · {n} ontvangers · {read} gelezen · door {name}",
      withEmail: "melding en e-mail",
      appOnly: "alleen melding",
    },
    banner: {
      intro:
        "Eén zin bovenaan alle pagina's, of die van een federatie en haar clubs, tussen twee momenten. Bijvoorbeeld: « Update zaterdag tussen 7 en 8 uur ».",
      showing: "Nu getoond",
      planned: "Gepland",
      none: "Geen banner actief of gepland.",
      everyone: "het hele platform",
      for: "voor {name}",
      until: "tot {date}",
      from: "van {from} tot {to}",
      stop: "Verwijderen",
      stopped: "Banner verwijderd.",
      write: "Een banner plaatsen",
      text: "Zin",
      level: "Niveau",
      levels: { info: "Informatie", warning: "Let op" },
      where: "Waar",
      starts: "Begin",
      ends: "Einde",
      preview: "Voorbeeld",
      save: "Banner plaatsen",
      saved: "Banner geplaatst.",
      past: "Vorige banners",
    },
    releases: {
      intro:
        "Een versienota die hier geschreven wordt, komt op ieders pagina « Nieuw », naast die van de applicatie. Ze blijft een concept tot « Publiceren ».",
      write: "Een nieuwigheid schrijven",
      day: "Datum",
      roles: "Voor wie",
      roleNames: {
        all: "Iedereen",
        president: "Voorzitters",
        coach: "Coaches",
        player: "Spelers",
        parent: "Ouders",
        federation: "Federaties",
      },
      link: "Pagina om te openen",
      linkHelp:
        "Het pad van de pagina, bijvoorbeeld /calendar. « / » voor de startpagina.",
      title: "Titel",
      text: "Tekst",
      save: "Concept bewaren",
      saved: "Concept bewaard.",
      list: "Nieuwigheden geschreven in de hub",
      none: "Hier nog geen nieuwigheid geschreven.",
      draft: "Concept",
      published: "Gepubliceerd",
      withdrawn: "Ingetrokken",
      publish: "Publiceren",
      publishedDone: "Nieuwigheid gepubliceerd.",
      withdraw: "Intrekken",
      withdrawnDone: "Nieuwigheid ingetrokken.",
      read: "{n} keer gelezen",
      files:
        "De nieuwigheden van de applicatie (map content/changelog) blijven met de code geschreven.",
    },
  },
  en: {
    languages: { fr: "French", nl: "Dutch", en: "English" },
    otherLanguages: "Other languages (optional)",
    otherLanguagesHelp: "Without a translation, the person reads the French.",
    readOnly: "You can read this page, not change it.",
    announcements: {
      intro:
        "A message from the platform to everyone, a federation and its clubs, a country or some roles. Each person receives it once, in their notifications.",
      write: "Write an announcement",
      scope: "For",
      scopes: {
        all: "The whole platform",
        federation: "A federation and its clubs",
        country: "A country",
      },
      federation: "Federation",
      country: "Country",
      who: "Who",
      presets: {
        everyone: "All members",
        presidents: "Presidents only",
        staff: "Presidents, federation staff and coaches",
        coaches: "Coaches",
        referees: "Referees",
        families: "Players and parents",
      },
      title: "Title",
      body: "Message",
      email: "Also send by email",
      emailHelp:
        "Everyone keeps their own settings: who switched emails off receives it in the application only.",
      check: "Count the recipients",
      count: "{n} people in {o} organisations will receive this announcement.",
      countNone: "Nobody matches these recipients.",
      send: "Send to {n} people",
      sent: "Announcement sent.",
      history: "Sent announcements",
      none: "No announcement sent yet.",
      line: "{who} · {n} recipients · {read} read · by {name}",
      withEmail: "notification and email",
      appOnly: "notification only",
    },
    banner: {
      intro:
        "One sentence at the top of every page, or of a federation's and its clubs', between two moments. For example: « Update on Saturday between 7 and 8 am ».",
      showing: "Showing now",
      planned: "Planned",
      none: "No banner showing or planned.",
      everyone: "the whole platform",
      for: "for {name}",
      until: "until {date}",
      from: "from {from} to {to}",
      stop: "Remove",
      stopped: "Banner removed.",
      write: "Set a banner",
      text: "Sentence",
      level: "Level",
      levels: { info: "Information", warning: "Warning" },
      where: "Where",
      starts: "Start",
      ends: "End",
      preview: "Preview",
      save: "Set the banner",
      saved: "Banner set.",
      past: "Past banners",
    },
    releases: {
      intro:
        "A release note written here joins everyone's « What's new » page, next to the ones shipped with the application. It stays a draft until « Publish ».",
      write: "Write a release note",
      day: "Date",
      roles: "For whom",
      roleNames: {
        all: "Everyone",
        president: "Presidents",
        coach: "Coaches",
        player: "Players",
        parent: "Parents",
        federation: "Federations",
      },
      link: "Page to open",
      linkHelp:
        "The page's path, for example /calendar. « / » for the home page.",
      title: "Title",
      text: "Text",
      save: "Save the draft",
      saved: "Draft saved.",
      list: "Release notes written in the hub",
      none: "No release note written here yet.",
      draft: "Draft",
      published: "Published",
      withdrawn: "Withdrawn",
      publish: "Publish",
      publishedDone: "Release note published.",
      withdraw: "Withdraw",
      withdrawnDone: "Release note withdrawn.",
      read: "{n} reads",
      files:
        "The release notes shipped with the application (content/changelog folder) are still written with the code.",
    },
  },
};
