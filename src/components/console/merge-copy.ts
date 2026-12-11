import type { Locale } from "@/lib/locale";

/** Hub, step 10b (11/12/2026): the words of the merge card on a club's page. */
type Copy = {
  title: string;
  intro: string;
  ownersOnly: string;
  into: string;
  choose: string;
  preview: string;
  moves: string;
  people: string;
  linked: string;
  duplicates: string;
  accounts: string;
  stays: string;
  history: string;
  notCarried: string;
  warnFederation: string;
  warnNoPresidency: string;
  exports: string;
  exportOf: string;
  exportReady: string;
  exportPending: string;
  exportMissing: string;
  prepare: string;
  prepared: string;
  merge: string;
  confirm: string;
  agreed: string;
  agreedOn: string;
  reason: string;
  typeName: string;
  merged: string;
  mergedInto: string;
  mergedFrom: string;
  close: string;
};

export const mergeCopy: Record<Locale, Copy> = {
  fr: {
    title: "Fusionner dans un autre club",
    intro: "Les membres de ce club et leurs comptes rejoignent un autre club du même sport. Ce club-ci est archivé : saisons, matchs et comptes y restent lisibles 90 jours.",
    ownersOnly: "Seul un propriétaire du hub peut fusionner deux clubs.",
    into: "Club d'accueil",
    choose: "Choisir un club",
    preview: "Voir l'aperçu",
    moves: "Ce qui rejoint {target}",
    people: "{n} personnes ajoutées aux membres, sans équipe",
    linked: "{n} déjà membres du club d'accueil, reliées sans doublon",
    duplicates: "{n} doublons probables (même nom, même date de naissance), reliés sans doublon",
    accounts: "{n} comptes de joueurs, parents et coachs, avec le même rôle",
    stays: "Ce qui reste dans {absorbed}, archivé",
    history: "{seasons} saisons, {teams} équipes, {transactions} écritures, {invoices} factures",
    notCarried: "Non repris : {presidency} membres de la présidence et {coaches} coachs d'une seule équipe. Le club d'accueil les invite s'il le souhaite. Les données de santé et les accords de publication ne passent pas d'un club à l'autre.",
    warnFederation: "Les deux clubs ne sont pas dans la même fédération.",
    warnNoPresidency: "Le club d'accueil n'a pas de présidence : personne ne sera prévenu de son côté.",
    exports: "Les deux exports complets doivent être prêts depuis moins de 7 jours.",
    exportOf: "{club} : {state}",
    exportReady: "prêt",
    exportPending: "en préparation",
    exportMissing: "à préparer",
    prepare: "Préparer les exports",
    prepared: "Exports demandés.",
    merge: "Fusionner",
    confirm: "On ne revient pas en arrière : les membres vivront dans le club d'accueil, ce club-ci restera archivé.",
    agreed: "Les deux présidences ont donné leur accord par écrit",
    agreedOn: "Date de l'accord",
    reason: "Raison",
    typeName: "Tapez le nom du club absorbé pour confirmer : {name}",
    merged: "Clubs fusionnés.",
    mergedInto: "Fusionné dans {target} le {date} (accord du {agreed}).",
    mergedFrom: "{absorbed} a rejoint ce club le {date} (accord du {agreed}).",
    close: "Fermer",
  },
  nl: {
    title: "Fuseren met een andere club",
    intro: "De leden van deze club en hun accounts gaan naar een andere club van dezelfde sport. Deze club wordt gearchiveerd: seizoenen, wedstrijden en rekeningen blijven er 90 dagen leesbaar.",
    ownersOnly: "Alleen een eigenaar van de hub kan twee clubs fuseren.",
    into: "Ontvangende club",
    choose: "Kies een club",
    preview: "Overzicht bekijken",
    moves: "Wat naar {target} gaat",
    people: "{n} personen toegevoegd aan de leden, zonder ploeg",
    linked: "{n} al lid van de ontvangende club, gekoppeld zonder dubbel",
    duplicates: "{n} waarschijnlijke dubbels (zelfde naam, zelfde geboortedatum), gekoppeld zonder dubbel",
    accounts: "{n} accounts van spelers, ouders en coaches, met dezelfde rol",
    stays: "Wat in {absorbed} blijft, gearchiveerd",
    history: "{seasons} seizoenen, {teams} ploegen, {transactions} boekingen, {invoices} facturen",
    notCarried: "Niet overgenomen: {presidency} leden van het voorzitterschap en {coaches} coaches van één ploeg. De ontvangende club nodigt hen uit als ze dat wil. Gezondheidsgegevens en toestemmingen voor publicatie gaan niet van de ene club naar de andere.",
    warnFederation: "De twee clubs zitten niet in dezelfde federatie.",
    warnNoPresidency: "De ontvangende club heeft geen voorzitterschap: aan die kant wordt niemand verwittigd.",
    exports: "Beide volledige exports moeten minder dan 7 dagen klaar zijn.",
    exportOf: "{club}: {state}",
    exportReady: "klaar",
    exportPending: "in voorbereiding",
    exportMissing: "voor te bereiden",
    prepare: "Exports voorbereiden",
    prepared: "Exports aangevraagd.",
    merge: "Fuseren",
    confirm: "Dit kan niet ongedaan gemaakt worden: de leden zitten dan in de ontvangende club, deze club blijft gearchiveerd.",
    agreed: "Beide voorzitterschappen gaven schriftelijk hun akkoord",
    agreedOn: "Datum van het akkoord",
    reason: "Reden",
    typeName: "Typ de naam van de opgenomen club om te bevestigen: {name}",
    merged: "Clubs gefuseerd.",
    mergedInto: "Gefuseerd met {target} op {date} (akkoord van {agreed}).",
    mergedFrom: "{absorbed} heeft zich op {date} bij deze club aangesloten (akkoord van {agreed}).",
    close: "Sluiten",
  },
  en: {
    title: "Merge into another club",
    intro: "This club's members and their accounts join another club of the same sport. This club is archived: seasons, matches and accounts stay readable there for 90 days.",
    ownersOnly: "Only an owner of the hub can merge two clubs.",
    into: "Receiving club",
    choose: "Choose a club",
    preview: "See the preview",
    moves: "What joins {target}",
    people: "{n} people added to the members, without a team",
    linked: "{n} already members of the receiving club, linked without a duplicate",
    duplicates: "{n} probable duplicates (same name, same birth date), linked without a duplicate",
    accounts: "{n} accounts of players, parents and coaches, with the same role",
    stays: "What stays in {absorbed}, archived",
    history: "{seasons} seasons, {teams} teams, {transactions} entries, {invoices} invoices",
    notCarried: "Not carried over: {presidency} members of the presidency and {coaches} coaches of one team. The receiving club invites them if it wants. Health data and publication consents do not pass from one club to the other.",
    warnFederation: "The two clubs are not in the same federation.",
    warnNoPresidency: "The receiving club has no presidency: nobody will be told on its side.",
    exports: "Both full exports must have been ready for less than 7 days.",
    exportOf: "{club}: {state}",
    exportReady: "ready",
    exportPending: "being prepared",
    exportMissing: "to prepare",
    prepare: "Prepare the exports",
    prepared: "Exports requested.",
    merge: "Merge",
    confirm: "There is no way back: the members will live in the receiving club, this club stays archived.",
    agreed: "Both presidencies gave their written agreement",
    agreedOn: "Date of the agreement",
    reason: "Reason",
    typeName: "Type the name of the absorbed club to confirm: {name}",
    merged: "Clubs merged.",
    mergedInto: "Merged into {target} on {date} (agreement of {agreed}).",
    mergedFrom: "{absorbed} joined this club on {date} (agreement of {agreed}).",
    close: "Close",
  },
};
