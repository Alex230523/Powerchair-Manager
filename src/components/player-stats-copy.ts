import type { Locale } from "@/lib/locale";

/** Sport Easy, step 3 (docs/SPORT-EASY.md): the players' table and « Mes statistiques », in fr, nl, en. */
type Column =
  | "matches"
  | "won"
  | "drawn"
  | "lost"
  | "goals"
  | "assists"
  | "minutes"
  | "yellow"
  | "red"
  | "form";
type Copy = {
  tableTitle: string;
  tableHint: string;
  show: string;
  filters: Record<"all" | "goals" | "assists" | "minutes" | "cards", string>;
  player: string;
  /** Short heading of each column. */
  short: Record<Column, string>;
  /** What each short heading means, written under the table. */
  long: Record<Column, string>;
  legend: string;
  empty: string;
  noCards: string;
  mineTitle: string;
  mineIntro: string;
  season: string;
  noSeason: string;
  nobody: string;
  noMatch: string;
  byCompetition: string;
  competition: string;
  kinds: Record<string, string>;
  recent: string;
  vs: string;
  at: string;
  goalsOf: (n: number) => string;
};

export const playerStatsCopy: Record<Locale, Copy> = {
  fr: {
    tableTitle: "Tableau des joueurs",
    tableHint: "Tous les joueurs qui ont joué un match sur la période.",
    show: "Trier par",
    filters: {
      all: "Tous",
      goals: "Buts",
      assists: "Passes",
      minutes: "Minutes",
      cards: "Cartons",
    },
    player: "Joueur",
    short: {
      matches: "J",
      won: "V",
      drawn: "N",
      lost: "D",
      goals: "B",
      assists: "P",
      minutes: "Min",
      yellow: "CJ",
      red: "CR",
      form: "Forme",
    },
    long: {
      matches: "matchs joués",
      won: "victoires",
      drawn: "matchs nuls",
      lost: "défaites",
      goals: "buts marqués",
      assists: "passes décisives",
      minutes: "minutes jouées",
      yellow: "cartons jaunes",
      red: "cartons rouges",
      form: "résultats des cinq derniers matchs, le plus récent à droite",
    },
    legend: "Légende",
    empty: "Aucun match joué sur la période.",
    noCards: "Aucun carton sur la période.",
    mineTitle: "Mes statistiques",
    mineIntro:
      "Vos matchs de la saison : résultats, buts, passes et temps de jeu.",
    season: "Saison",
    noSeason: "Aucune saison n'est encore ouverte.",
    nobody: "Aucune fiche de joueur n'est liée à votre compte.",
    noMatch: "Pas encore de match joué cette saison.",
    byCompetition: "Par compétition",
    competition: "Compétition",
    kinds: {
      league: "Championnat",
      cup: "Coupe",
      tournament: "Tournoi",
      friendly: "Amical",
    },
    recent: "Derniers matchs",
    vs: "contre",
    at: "chez",
    goalsOf: (n) => (n === 1 ? "1 but" : `${n} buts`),
  },
  nl: {
    tableTitle: "Spelerstabel",
    tableHint: "Alle spelers die in de periode een wedstrijd speelden.",
    show: "Sorteren op",
    filters: {
      all: "Alle",
      goals: "Doelpunten",
      assists: "Assists",
      minutes: "Minuten",
      cards: "Kaarten",
    },
    player: "Speler",
    short: {
      matches: "G",
      won: "W",
      drawn: "GL",
      lost: "V",
      goals: "D",
      assists: "A",
      minutes: "Min",
      yellow: "GK",
      red: "RK",
      form: "Vorm",
    },
    long: {
      matches: "gespeelde wedstrijden",
      won: "overwinningen",
      drawn: "gelijke spelen",
      lost: "nederlagen",
      goals: "doelpunten",
      assists: "assists",
      minutes: "gespeelde minuten",
      yellow: "gele kaarten",
      red: "rode kaarten",
      form: "uitslagen van de laatste vijf wedstrijden, de recentste rechts",
    },
    legend: "Legende",
    empty: "Geen gespeelde wedstrijd in de periode.",
    noCards: "Geen kaarten in de periode.",
    mineTitle: "Mijn statistieken",
    mineIntro:
      "Je wedstrijden van het seizoen: uitslagen, doelpunten, assists en speeltijd.",
    season: "Seizoen",
    noSeason: "Er is nog geen seizoen geopend.",
    nobody: "Er is geen spelersfiche aan je account gekoppeld.",
    noMatch: "Nog geen gespeelde wedstrijd dit seizoen.",
    byCompetition: "Per competitie",
    competition: "Competitie",
    kinds: {
      league: "Kampioenschap",
      cup: "Beker",
      tournament: "Toernooi",
      friendly: "Vriendschappelijk",
    },
    recent: "Laatste wedstrijden",
    vs: "tegen",
    at: "bij",
    goalsOf: (n) => (n === 1 ? "1 doelpunt" : `${n} doelpunten`),
  },
  en: {
    tableTitle: "Players' table",
    tableHint: "Every player who played a match in the period.",
    show: "Sort by",
    filters: {
      all: "All",
      goals: "Goals",
      assists: "Assists",
      minutes: "Minutes",
      cards: "Cards",
    },
    player: "Player",
    short: {
      matches: "P",
      won: "W",
      drawn: "D",
      lost: "L",
      goals: "G",
      assists: "A",
      minutes: "Min",
      yellow: "YC",
      red: "RC",
      form: "Form",
    },
    long: {
      matches: "matches played",
      won: "wins",
      drawn: "draws",
      lost: "losses",
      goals: "goals scored",
      assists: "assists",
      minutes: "minutes played",
      yellow: "yellow cards",
      red: "red cards",
      form: "results of the last five matches, the latest on the right",
    },
    legend: "Key",
    empty: "No match played in the period.",
    noCards: "No card in the period.",
    mineTitle: "My statistics",
    mineIntro:
      "Your matches this season: results, goals, assists and playing time.",
    season: "Season",
    noSeason: "No season is open yet.",
    nobody: "No player file is linked to your account.",
    noMatch: "No match played this season yet.",
    byCompetition: "By competition",
    competition: "Competition",
    kinds: {
      league: "League",
      cup: "Cup",
      tournament: "Tournament",
      friendly: "Friendly",
    },
    recent: "Latest matches",
    vs: "vs",
    at: "at",
    goalsOf: (n) => (n === 1 ? "1 goal" : `${n} goals`),
  },
};

export const tableColumns: Column[] = [
  "matches",
  "won",
  "drawn",
  "lost",
  "goals",
  "assists",
  "minutes",
  "yellow",
  "red",
  "form",
];
