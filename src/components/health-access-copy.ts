import type { Locale } from "@/lib/locale";

/** Chiffrement, étape 4b : « qui a consulté mon dossier ». */
const fr = {
  title: "Qui a consulté mon dossier",
  intro: "Les personnes qui ont lu vos données de santé, ou celles de la personne que vous représentez, au cours des derniers mois. Vos propres lectures n'y sont pas.",
  none: "Personne n'a consulté ces données.",
  platform: "équipe de la plateforme",
  mine: "votre dossier",
  failed: "La liste n'a pas pu être chargée.",
};
type Copy = typeof fr;
const nl: Copy = {
  title: "Wie heeft mijn dossier bekeken",
  intro: "De personen die uw gezondheidsgegevens, of die van de persoon die u vertegenwoordigt, de voorbije maanden hebben gelezen. Uw eigen lezingen staan er niet bij.",
  none: "Niemand heeft deze gegevens bekeken.",
  platform: "team van het platform",
  mine: "uw dossier",
  failed: "De lijst kon niet worden geladen.",
};
const en: Copy = {
  title: "Who looked at my file",
  intro: "The people who read your health data, or that of the person you represent, over the last months. Your own readings are not listed.",
  none: "Nobody has looked at this data.",
  platform: "platform team",
  mine: "your file",
  failed: "The list could not be loaded.",
};
export const healthAccessCopy: Record<Locale, Copy> = { fr, nl, en };
