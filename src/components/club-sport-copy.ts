import type { Locale } from "@/lib/locale";

/**
 * Multi-sport, step 6: the words of Settings › Club › « Votre sport »
 * (docs/MULTI-SPORT.md §5.1 bis and §7 bis). `options` names each option
 * of the doubt rule by its catalogue key; a key without a name shows as is.
 */
const fr = {
  title: "Votre sport",
  current: "Votre club pratique : {sport}.",
  change: "Changer de sport",
  changeHelp: "Possible tant qu'aucun match, aucun tournoi et aucune classification n'existe. Les options de l'ancien sport sont retirées.",
  confirm: "Votre club passera au {sport}. Les classes, les règles de match et le matériel suivront ce sport. Continuer ?",
  changed: "Sport changé.",
  lockedPlayed: "Des matchs, des tournois ou des classifications existent : pour changer de sport, écrivez à l'équipe de la plateforme.",
  lockedFederation: "Votre club joue le sport de sa fédération.",
  lockedHub: "Le sport d'une fédération se change par l'équipe de la plateforme.",
  optionsTitle: "Options reprises du powerchair football",
  optionsIntro:
    "Ces fonctions ont été conçues pour le powerchair football. Nous ne sommes pas encore sûrs qu'elles conviennent à votre sport. Vous pouvez les activer telles quelles, ou nous écrire pour que nous les adaptions à votre sport.",
  save: "Enregistrer les options",
  saved: "Options enregistrées.",
  adapt: "Demander une adaptation",
  adaptSubject: "Adaptation au {sport} : {option}",
  adaptAll: "une fonction",
  options: { corners: "Boutons « Corner » du suivi en direct" } as Record<string, string>,
  unavailable: "Le sport du club ne peut pas être lu pour l'instant.",
  errors: {
    SPORT_LOCKED: "Des matchs, des tournois ou des classifications existent déjà : le sport ne change plus ici.",
    SPORT_NOT_OPEN: "Ce sport n'est pas encore ouvert dans votre pays.",
    SPORT_FROM_FEDERATION: "Votre club joue le sport de sa fédération.",
  } as Record<string, string>,
};
type Copy = typeof fr;
const nl: Copy = {
  title: "Uw sport",
  current: "Uw club beoefent: {sport}.",
  change: "Van sport veranderen",
  changeHelp: "Mogelijk zolang er geen wedstrijd, toernooi of classificatie bestaat. De opties van de vorige sport worden verwijderd.",
  confirm: "Uw club gaat over naar {sport}. Klassen, wedstrijdregels en materiaal volgen deze sport. Doorgaan?",
  changed: "Sport gewijzigd.",
  lockedPlayed: "Er bestaan wedstrijden, toernooien of classificaties: schrijf het team van het platform om van sport te veranderen.",
  lockedFederation: "Uw club speelt de sport van zijn federatie.",
  lockedHub: "De sport van een federatie wordt gewijzigd door het team van het platform.",
  optionsTitle: "Opties overgenomen van powerchair football",
  optionsIntro:
    "Deze functies werden ontworpen voor powerchair football. We zijn nog niet zeker dat ze bij uw sport passen. U kunt ze zo inschakelen, of ons schrijven zodat we ze aanpassen aan uw sport.",
  save: "Opties opslaan",
  saved: "Opties opgeslagen.",
  adapt: "Een aanpassing vragen",
  adaptSubject: "Aanpassing aan {sport}: {option}",
  adaptAll: "een functie",
  options: { corners: "Knoppen « Corner » van de live-opvolging" },
  unavailable: "De sport van de club kan nu niet gelezen worden.",
  errors: {
    SPORT_LOCKED: "Er bestaan al wedstrijden, toernooien of classificaties: de sport verandert hier niet meer.",
    SPORT_NOT_OPEN: "Deze sport is nog niet open in uw land.",
    SPORT_FROM_FEDERATION: "Uw club speelt de sport van zijn federatie.",
  },
};
const en: Copy = {
  title: "Your sport",
  current: "Your club plays: {sport}.",
  change: "Change sport",
  changeHelp: "Possible while there is no match, no tournament and no classification. The options of the former sport are removed.",
  confirm: "Your club will move to {sport}. Classes, match rules and equipment will follow this sport. Continue?",
  changed: "Sport changed.",
  lockedPlayed: "Matches, tournaments or classifications exist: to change sport, write to the platform's team.",
  lockedFederation: "Your club plays its federation's sport.",
  lockedHub: "A federation's sport is changed by the platform's team.",
  optionsTitle: "Options taken from powerchair football",
  optionsIntro:
    "These functions were designed for powerchair football. We are not yet sure they suit your sport. You can switch them on as they are, or write to us so that we adapt them to your sport.",
  save: "Save the options",
  saved: "Options saved.",
  adapt: "Ask for an adaptation",
  adaptSubject: "Adapting to {sport}: {option}",
  adaptAll: "a function",
  options: { corners: "« Corner » buttons of live tracking" },
  unavailable: "The club's sport cannot be read for now.",
  errors: {
    SPORT_LOCKED: "Matches, tournaments or classifications already exist: the sport no longer changes here.",
    SPORT_NOT_OPEN: "This sport is not open in your country yet.",
    SPORT_FROM_FEDERATION: "Your club plays its federation's sport.",
  },
};
export const clubSportCopy: Record<Locale, Copy> = { fr, nl, en };
export const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
