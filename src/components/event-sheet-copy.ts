import type { Locale } from "@/lib/locale";

/** Sport Easy, step 1 (docs/SPORT-EASY.md): the words of the clearer event sheet, in fr, nl, en. */
type Copy = {
  counts: string;
  coming: string;
  waiting: string;
  absent: string;
  meet: string;
  meetAt: (time: string) => string;
  meetField: string;
  meetNone: string;
  meetBefore: (minutes: number) => string;
  meetHint: string;
  map: string;
  tasks: string;
  tasksIntro: string;
  noTasks: string;
  done: string;
  forWhom: string;
  nobody: string;
  taskTitle: string;
  add: string;
  added: string;
  open: string;
  mine: string;
};

export const eventSheetCopy: Record<Locale, Copy> = {
  fr: {
    counts: "Réponses",
    coming: "Présents",
    waiting: "En attente de réponse",
    absent: "Absents",
    meet: "Rendez-vous",
    meetAt: (time) => `Rendez-vous à ${time}`,
    meetField: "Heure de rendez-vous",
    meetNone: "Pas de rendez-vous",
    meetBefore: (m) =>
      m % 60 === 0
        ? `${m / 60} h avant le début`
        : m > 60
          ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} avant le début`
          : `${m} min avant le début`,
    meetHint: "L'heure à laquelle les joueurs doivent être là, avant le début.",
    map: "Voir sur la carte",
    tasks: "Tâches",
    tasksIntro:
      "Confiez une tâche à une ou plusieurs personnes pour cet événement.",
    noTasks: "Aucune tâche pour cet événement.",
    done: "Faite",
    forWhom: "Pour qui",
    nobody: "Personne pour l'instant",
    taskTitle: "Tâche",
    add: "Ajouter la tâche",
    added: "Tâche ajoutée",
    open: "Ouvrir",
    mine: "Pour vous",
  },
  nl: {
    counts: "Antwoorden",
    coming: "Aanwezig",
    waiting: "Wacht op antwoord",
    absent: "Afwezig",
    meet: "Afspraak",
    meetAt: (time) => `Afspraak om ${time}`,
    meetField: "Uur van afspraak",
    meetNone: "Geen afspraak",
    meetBefore: (m) =>
      m % 60 === 0
        ? `${m / 60} u voor de start`
        : m > 60
          ? `${Math.floor(m / 60)} u ${String(m % 60).padStart(2, "0")} voor de start`
          : `${m} min voor de start`,
    meetHint: "Het uur waarop de spelers er moeten zijn, voor de start.",
    map: "Op de kaart bekijken",
    tasks: "Taken",
    tasksIntro: "Geef een taak aan een of meer personen voor dit evenement.",
    noTasks: "Geen taken voor dit evenement.",
    done: "Klaar",
    forWhom: "Voor wie",
    nobody: "Nog niemand",
    taskTitle: "Taak",
    add: "Taak toevoegen",
    added: "Taak toegevoegd",
    open: "Openen",
    mine: "Voor u",
  },
  en: {
    counts: "Answers",
    coming: "Coming",
    waiting: "Awaiting reply",
    absent: "Not coming",
    meet: "Meeting time",
    meetAt: (time) => `Meet at ${time}`,
    meetField: "Meeting time",
    meetNone: "No meeting time",
    meetBefore: (m) =>
      m % 60 === 0
        ? `${m / 60} h before the start`
        : m > 60
          ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")} before the start`
          : `${m} min before the start`,
    meetHint: "When the players must be there, before the start.",
    map: "Show on the map",
    tasks: "Tasks",
    tasksIntro: "Give a task to one or more people for this event.",
    noTasks: "No task for this event.",
    done: "Done",
    forWhom: "For whom",
    nobody: "Nobody yet",
    taskTitle: "Task",
    add: "Add the task",
    added: "Task added",
    open: "Open",
    mine: "For you",
  },
};

/** The choices of the editor, in minutes before the start. */
export const meetChoices = [10, 15, 20, 30, 45, 60, 90, 120] as const;
