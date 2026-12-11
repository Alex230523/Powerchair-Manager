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
  | "mvp"
  | "ratingAvg"
  | "ratingMax"
  | "ratingMin"
  | "form";
type Copy = {
  tableTitle: string;
  tableHint: string;
  show: string;
  filters: Record<"all" | "goals" | "assists" | "minutes" | "cards" | "mvp", string>;
  player: string;
  /** Short heading of each column. */
  short: Record<Column, string>;
  /** What each short heading means, written under the table. */
  long: Record<Column, string>;
  legend: string;
  empty: string;
  noCards: string;
  noMvp: string;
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
  markOf: (n: number) => string;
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
      mvp: "Homme du match",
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
      mvp: "HM",
      ratingAvg: "Note",
      ratingMax: "N+",
      ratingMin: "N-",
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
      mvp: "fois élu homme du match par ses coéquipiers",
      ratingAvg: "note moyenne du coach, sur 10",
      ratingMax: "meilleure note du coach",
      ratingMin: "moins bonne note du coach",
      form: "résultats des cinq derniers matchs, le plus récent à droite",
    },
    legend: "Légende",
    empty: "Aucun match joué sur la période.",
    noCards: "Aucun carton sur la période.",
    noMvp: "Aucun homme du match élu sur la période.",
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
    markOf: (n) => `note du coach ${n}/10`,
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
      mvp: "Man van de wedstrijd",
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
      mvp: "MvdW",
      ratingAvg: "Score",
      ratingMax: "S+",
      ratingMin: "S-",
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
      mvp: "keer verkozen tot man van de wedstrijd door de ploegmaats",
      ratingAvg: "gemiddelde score van de coach, op 10",
      ratingMax: "beste score van de coach",
      ratingMin: "laagste score van de coach",
      form: "uitslagen van de laatste vijf wedstrijden, de recentste rechts",
    },
    legend: "Legende",
    empty: "Geen gespeelde wedstrijd in de periode.",
    noCards: "Geen kaarten in de periode.",
    noMvp: "Geen man van de wedstrijd verkozen in de periode.",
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
    markOf: (n) => `score van de coach ${n}/10`,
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
      mvp: "Man of the match",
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
      mvp: "MOTM",
      ratingAvg: "Mark",
      ratingMax: "M+",
      ratingMin: "M-",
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
      mvp: "times voted man of the match by the teammates",
      ratingAvg: "the coach's average mark, out of 10",
      ratingMax: "the coach's best mark",
      ratingMin: "the coach's lowest mark",
      form: "results of the last five matches, the latest on the right",
    },
    legend: "Key",
    empty: "No match played in the period.",
    noCards: "No card in the period.",
    noMvp: "No man of the match elected in the period.",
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
    markOf: (n) => `coach's mark ${n}/10`,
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
  "mvp",
  "ratingAvg",
  "ratingMax",
  "ratingMin",
  "form",
];
