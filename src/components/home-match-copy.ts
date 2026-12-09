import type { Locale } from "@/lib/locale";

/** Design overhaul, step 4: the next match and the team's form on the home. */
export const matchCopy: Record<
  Locale,
  {
    nextMatch: string;
    kinds: Record<string, string>;
    against: string;
    home: string;
    away: string;
    answers: string;
    present: string;
    noAnswers: string;
    open: string;
    form: string;
    formOf: string;
    letters: { win: string; draw: string; loss: string };
    words: { win: string; draw: string; loss: string };
    legend: string;
    last: string;
    result: string;
  }
> = {
  fr: {
    nextMatch: "Prochain match",
    kinds: {
      league: "championnat",
      cup: "coupe",
      tournament: "tournoi",
      friendly: "amical",
    },
    against: "contre",
    home: "à domicile",
    away: "à l'extérieur",
    answers: "{answered} sur {invited} ont répondu",
    present: "{n} présents",
    noAnswers: "Pas encore d'invitations envoyées.",
    open: "Ouvrir le match",
    form: "Forme",
    formOf: "Forme · {team}",
    letters: { win: "V", draw: "N", loss: "D" },
    words: { win: "Victoire", draw: "Nul", loss: "Défaite" },
    legend: "V victoire · N nul · D défaite",
    last: "Dernier : contre {opponent}",
    result: "{word} contre {opponent}, {ours} à {theirs}",
  },
  nl: {
    nextMatch: "Volgende wedstrijd",
    kinds: {
      league: "competitie",
      cup: "beker",
      tournament: "toernooi",
      friendly: "vriendschappelijk",
    },
    against: "tegen",
    home: "thuis",
    away: "uit",
    answers: "{answered} van {invited} hebben geantwoord",
    present: "{n} aanwezig",
    noAnswers: "Nog geen uitnodigingen verstuurd.",
    open: "Wedstrijd openen",
    form: "Vorm",
    formOf: "Vorm · {team}",
    letters: { win: "W", draw: "G", loss: "V" },
    words: { win: "Winst", draw: "Gelijk", loss: "Verlies" },
    legend: "W winst · G gelijk · V verlies",
    last: "Laatste: tegen {opponent}",
    result: "{word} tegen {opponent}, {ours} tegen {theirs}",
  },
  en: {
    nextMatch: "Next match",
    kinds: {
      league: "league",
      cup: "cup",
      tournament: "tournament",
      friendly: "friendly",
    },
    against: "against",
    home: "at home",
    away: "away",
    answers: "{answered} of {invited} have answered",
    present: "{n} present",
    noAnswers: "No invitations sent yet.",
    open: "Open the match",
    form: "Form",
    formOf: "Form · {team}",
    letters: { win: "W", draw: "D", loss: "L" },
    words: { win: "Win", draw: "Draw", loss: "Loss" },
    legend: "W win · D draw · L loss",
    last: "Last: against {opponent}",
    result: "{word} against {opponent}, {ours} to {theirs}",
  },
};
