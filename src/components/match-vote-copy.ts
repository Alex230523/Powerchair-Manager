import type { Locale } from "@/lib/locale";

/** Sport Easy, step 4 (docs/SPORT-EASY.md): the man of the match and the coach's marks, in fr, nl, en. */
type Copy = {
  title: string;
  openUntil: string;
  closed: string;
  vote: string;
  voteFor: string;
  voteOf: string;
  choose: string;
  send: string;
  sent: string;
  yourVote: string;
  noVoter: string;
  results: string;
  later: string;
  cast: (n: number) => string;
  votes: (n: number) => string;
  mvp: string;
  noVote: string;
  marks: string;
  marksIntro: string;
  markOf: string;
  noMark: string;
  saveMarks: string;
  marksSaved: string;
  yourMark: string;
  errors: Record<string, string>;
};

export const matchVoteCopy: Record<Locale, Copy> = {
  fr: {
    title: "Homme du match",
    openUntil:
      "Vote ouvert jusqu'au {date}. Chaque joueur aligné vote pour un coéquipier.",
    closed: "Le vote est clos.",
    vote: "Voter",
    voteFor: "Mon homme du match",
    voteOf: "Vote de {name}",
    choose: "Choisir un joueur",
    send: "Voter",
    sent: "Vote enregistré.",
    yourVote:
      "Vote actuel : {name}. Vous pouvez le changer jusqu'à la clôture.",
    noVoter: "Seuls les joueurs alignés votent.",
    results: "Résultat du vote",
    later: "Le résultat s'affiche à la clôture du vote.",
    cast: (n) =>
      n === 1
        ? "1 vote reçu pour l'instant."
        : `${n} votes reçus pour l'instant.`,
    votes: (n) => (n === 1 ? "1 vote" : `${n} votes`),
    mvp: "Homme du match",
    noVote: "Aucun vote.",
    marks: "Notes du coach",
    marksIntro:
      "Une note de 1 à 10 par joueur aligné. Chaque joueur ne voit que la sienne.",
    markOf: "Note de {name}",
    noMark: "Pas de note",
    saveMarks: "Enregistrer les notes",
    marksSaved: "Notes enregistrées.",
    yourMark: "Note du coach pour {name} : {mark}/10",
    errors: {
      VOTE_CLOSED: "Le vote est clos.",
      INVALID_VOTE: "Choisissez un coéquipier aligné, pas vous-même.",
      MATCH_NOT_PLAYED: "Le match n'est pas encore joué.",
    },
  },
  nl: {
    title: "Man van de wedstrijd",
    openUntil:
      "Stemmen kan tot {date}. Elke opgestelde speler stemt voor een ploegmaat.",
    closed: "De stemming is gesloten.",
    vote: "Stemmen",
    voteFor: "Mijn man van de wedstrijd",
    voteOf: "Stem van {name}",
    choose: "Kies een speler",
    send: "Stemmen",
    sent: "Stem opgeslagen.",
    yourVote:
      "Huidige stem: {name}. U kunt die wijzigen tot de stemming sluit.",
    noVoter: "Alleen opgestelde spelers stemmen.",
    results: "Uitslag van de stemming",
    later: "De uitslag verschijnt als de stemming sluit.",
    cast: (n) => (n === 1 ? "Tot nu toe 1 stem." : `Tot nu toe ${n} stemmen.`),
    votes: (n) => (n === 1 ? "1 stem" : `${n} stemmen`),
    mvp: "Man van de wedstrijd",
    noVote: "Geen stemmen.",
    marks: "Scores van de coach",
    marksIntro:
      "Een score van 1 tot 10 per opgestelde speler. Elke speler ziet alleen de zijne.",
    markOf: "Score van {name}",
    noMark: "Geen score",
    saveMarks: "Scores opslaan",
    marksSaved: "Scores opgeslagen.",
    yourMark: "Score van de coach voor {name}: {mark}/10",
    errors: {
      VOTE_CLOSED: "De stemming is gesloten.",
      INVALID_VOTE: "Kies een opgestelde ploegmaat, niet uzelf.",
      MATCH_NOT_PLAYED: "De wedstrijd is nog niet gespeeld.",
    },
  },
  en: {
    title: "Man of the match",
    openUntil:
      "Voting is open until {date}. Each player in the line-up votes for a teammate.",
    closed: "Voting is closed.",
    vote: "Vote",
    voteFor: "My man of the match",
    voteOf: "Vote of {name}",
    choose: "Choose a player",
    send: "Vote",
    sent: "Vote saved.",
    yourVote: "Current vote: {name}. You may change it until voting closes.",
    noVoter: "Only the players in the line-up vote.",
    results: "Result of the vote",
    later: "The result is shown when voting closes.",
    cast: (n) => (n === 1 ? "1 vote so far." : `${n} votes so far.`),
    votes: (n) => (n === 1 ? "1 vote" : `${n} votes`),
    mvp: "Man of the match",
    noVote: "No vote.",
    marks: "Coach's marks",
    marksIntro:
      "A mark from 1 to 10 for each player in the line-up. Each player sees only his own.",
    markOf: "Mark of {name}",
    noMark: "No mark",
    saveMarks: "Save the marks",
    marksSaved: "Marks saved.",
    yourMark: "Coach's mark for {name}: {mark}/10",
    errors: {
      VOTE_CLOSED: "Voting is closed.",
      INVALID_VOTE: "Choose a teammate in the line-up, not yourself.",
      MATCH_NOT_PLAYED: "The match has not been played yet.",
    },
  },
};
