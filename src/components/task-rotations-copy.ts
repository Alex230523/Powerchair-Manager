import type { Locale } from "@/lib/locale";

/** Sport Easy, step 5 (docs/SPORT-EASY.md): the rotating tasks, in fr, nl, en. */
type Copy = {
  title: string;
  intro: string;
  add: string;
  edit: string;
  editOf: string;
  name: string;
  suggestions: string[];
  team: string;
  kinds: string;
  allKinds: string;
  kindsHint: string;
  perEvent: string;
  people: string;
  noPeople: string;
  save: string;
  cancel: string;
  saved: (n: number) => string;
  distribute: string;
  distributed: (n: number) => string;
  archive: string;
  archived: string;
  each: (n: number) => string;
  next: string;
  noNext: string;
  turns: string;
  member: string;
  given: string;
  done: string;
  last: string;
  legend: string;
  empty: string;
  errors: Record<string, string>;
};

export const rotationsCopy: Record<Locale, Copy> = {
  fr: {
    title: "Tâches tournantes",
    intro:
      "Une tâche qui passe d'une personne à l'autre à chaque événement de l'équipe : goûter, lessive des maillots, transport.",
    add: "Nouvelle tâche tournante",
    edit: "Modifier",
    editOf: "Modifier « {name} »",
    name: "Tâche",
    suggestions: [
      "Goûter",
      "Lessive des maillots",
      "Transport",
      "Rangement du matériel",
    ],
    team: "Équipe",
    kinds: "Événements concernés",
    allKinds: "Tous les événements",
    kindsHint: "Rien de coché : tous les événements de l'équipe.",
    perEvent: "Personnes par événement",
    people: "Personnes qui se relaient",
    noPeople: "Aucun joueur ni coach dans cette équipe.",
    save: "Enregistrer",
    cancel: "Annuler",
    saved: (n) =>
      n
        ? `Tâche tournante enregistrée, ${n} tâche${n > 1 ? "s" : ""} répartie${n > 1 ? "s" : ""}.`
        : "Tâche tournante enregistrée.",
    distribute: "Répartir les 8 prochaines semaines",
    distributed: (n) =>
      n
        ? `${n} tâche${n > 1 ? "s" : ""} répartie${n > 1 ? "s" : ""}.`
        : "Tous les événements à venir ont déjà leur tâche.",
    archive: "Arrêter",
    archived:
      "Tâche tournante arrêtée. Les tâches déjà données restent dans la liste.",
    each: (n) =>
      n === 1 ? "1 personne par événement" : `${n} personnes par événement`,
    next: "Prochains tours",
    noNext:
      "Aucun tour à venir. Ajoutez des événements à l'équipe, puis répartissez.",
    turns: "Qui a fait quoi",
    member: "Personne",
    given: "Tours",
    done: "Faits",
    last: "Dernier tour",
    legend:
      "Tours : tâches données à la personne. Faits : tâches cochées comme faites.",
    empty: "Aucune tâche tournante pour l'instant.",
    errors: {},
  },
  nl: {
    title: "Beurtrollen",
    intro:
      "Een taak die bij elke activiteit van de ploeg naar iemand anders gaat: vieruurtje, truitjes wassen, vervoer.",
    add: "Nieuwe beurtrol",
    edit: "Wijzigen",
    editOf: "« {name} » wijzigen",
    name: "Taak",
    suggestions: [
      "Vieruurtje",
      "Truitjes wassen",
      "Vervoer",
      "Materiaal opruimen",
    ],
    team: "Ploeg",
    kinds: "Betrokken activiteiten",
    allKinds: "Alle activiteiten",
    kindsHint: "Niets aangevinkt: alle activiteiten van de ploeg.",
    perEvent: "Personen per activiteit",
    people: "Wie elkaar aflost",
    noPeople: "Geen spelers of coaches in deze ploeg.",
    save: "Opslaan",
    cancel: "Annuleren",
    saved: (n) =>
      n
        ? `Beurtrol opgeslagen, ${n} ta${n > 1 ? "ken" : "ak"} verdeeld.`
        : "Beurtrol opgeslagen.",
    distribute: "De volgende 8 weken verdelen",
    distributed: (n) =>
      n
        ? `${n} ta${n > 1 ? "ken" : "ak"} verdeeld.`
        : "Alle komende activiteiten hebben al hun taak.",
    archive: "Stoppen",
    archived: "Beurtrol gestopt. Al gegeven taken blijven in de lijst.",
    each: (n) =>
      n === 1 ? "1 persoon per activiteit" : `${n} personen per activiteit`,
    next: "Volgende beurten",
    noNext:
      "Geen komende beurt. Voeg activiteiten toe aan de ploeg en verdeel dan.",
    turns: "Wie deed wat",
    member: "Persoon",
    given: "Beurten",
    done: "Gedaan",
    last: "Laatste beurt",
    legend:
      "Beurten: taken gegeven aan de persoon. Gedaan: taken afgevinkt als gedaan.",
    empty: "Nog geen beurtrol.",
    errors: {},
  },
  en: {
    title: "Rotating tasks",
    intro:
      "A task that passes from one person to the next at each event of the team: snacks, washing the shirts, transport.",
    add: "New rotating task",
    edit: "Edit",
    editOf: "Edit « {name} »",
    name: "Task",
    suggestions: [
      "Snacks",
      "Washing the shirts",
      "Transport",
      "Putting the equipment away",
    ],
    team: "Team",
    kinds: "Events concerned",
    allKinds: "All events",
    kindsHint: "Nothing ticked: every event of the team.",
    perEvent: "People per event",
    people: "People taking turns",
    noPeople: "No player or coach in this team.",
    save: "Save",
    cancel: "Cancel",
    saved: (n) =>
      n
        ? `Rotating task saved, ${n} task${n > 1 ? "s" : ""} given.`
        : "Rotating task saved.",
    distribute: "Give out the next 8 weeks",
    distributed: (n) =>
      n
        ? `${n} task${n > 1 ? "s" : ""} given.`
        : "Every coming event already has its task.",
    archive: "Stop",
    archived:
      "Rotating task stopped. The tasks already given stay in the list.",
    each: (n) => (n === 1 ? "1 person per event" : `${n} people per event`),
    next: "Next turns",
    noNext: "No turn to come. Add events to the team, then give out.",
    turns: "Who did what",
    member: "Person",
    given: "Turns",
    done: "Done",
    last: "Last turn",
    legend: "Turns: tasks given to the person. Done: tasks ticked as done.",
    empty: "No rotating task yet.",
    errors: {},
  },
};
