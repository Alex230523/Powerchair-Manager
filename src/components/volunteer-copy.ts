import type { Locale } from "@/lib/locale";

/** Finances aux normes ASBL, étape 3 : les textes du défraiement des volontaires et des signaux légaux. */
type Copy = {
  kind: string;
  kinds: Record<"actual" | "flat" | "mileage", string>;
  days: string;
  daysHelp: string;
  km: string;
  vehicle: string;
  vehicles: Record<"car" | "bike", string>;
  computed: string;
  fileOptional: string;
  detailFlat: string;
  detailMileage: string;
  standingTitle: string;
  regimeActual: string;
  regimeFlat: string;
  regimeHelpActual: string;
  regimeHelpFlat: string;
  flatUsed: string;
  carKmUsed: string;
  near: string;
  reached: string;
  unknown: string;
  unconfirmed: string;
  source: string;
  volunteersTitle: string;
  volunteersHelp: string;
  volunteersEmpty: string;
  colVolunteer: string;
  colRegime: string;
  colFlat: string;
  colCarKm: string;
  sportCap: string;
  setRegimeTitle: string;
  person: string;
  regime: string;
  sport: string;
  sportHelp: string;
  save: string;
  saved: string;
  signalsTitle: string;
  sizeOk: string;
  sizeNear: string;
  sizeReached: string;
  vatNone: string;
  vatOk: string;
  vatNear: string;
  vatReached: string;
  signalsNote: string;
  states: Record<"ok" | "check" | "near" | "reached" | "unknown", string>;
};

export const volunteerCopy: Record<Locale, Copy> = {
  fr: {
    kind: "Sorte de note",
    kinds: { actual: "Frais réels (avec ticket)", flat: "Forfait de volontaire", mileage: "Kilomètres" },
    days: "Nombre de jours d'activité",
    daysHelp: "Le forfait légal du jour est appliqué, {amount} par jour.",
    km: "Kilomètres parcourus",
    vehicle: "Avec",
    vehicles: { car: "Voiture", bike: "Vélo" },
    computed: "Montant calculé par Parasport Manager au tarif légal du jour de l'activité.",
    fileOptional: "Facultatif pour un forfait ou des kilomètres (un itinéraire, par exemple).",
    detailFlat: "Forfait : {n} jour(s)",
    detailMileage: "{n} km ({vehicle})",
    standingTitle: "Votre défraiement en {year}",
    regimeActual: "Frais réels",
    regimeFlat: "Forfait",
    regimeHelpActual: "Le club vous rembourse ce que vous avez payé, sur ticket, et vos kilomètres.",
    regimeHelpFlat: "Le club vous verse un forfait par jour d'activité, plus vos kilomètres. Pas de frais réels cette année.",
    flatUsed: "Forfait demandé : {used} sur {cap} par an",
    carKmUsed: "Voiture : {used} km sur {cap} par an",
    near: "Le plafond approche.",
    reached: "Plafond atteint.",
    unknown: "Plafond légal de cette année pas encore connu.",
    unconfirmed: "Montant publié sous réserve de confirmation.",
    source: "Source",
    volunteersTitle: "Volontaires en {year}",
    volunteersHelp: "Chaque volontaire est défrayé soit au forfait, soit sur frais réels, jamais les deux la même année. Au-delà du plafond, toute la somme devient une rémunération imposable.",
    volunteersEmpty: "Aucun volontaire n'a encore de note ou de régime cette année.",
    colVolunteer: "Volontaire",
    colRegime: "Régime",
    colFlat: "Forfait",
    colCarKm: "Voiture",
    sportCap: "plafond sportif",
    setRegimeTitle: "Régime d'un volontaire",
    person: "Personne",
    regime: "Régime pour {year}",
    sport: "Volontaire sportif (entraîneur, arbitre, steward…) ou transport de malades",
    sportHelp: "Ces volontaires ont un plafond annuel plus haut.",
    save: "Enregistrer le régime",
    saved: "Régime enregistré.",
    signalsTitle: "À vérifier avec un comptable",
    sizeOk: "Recettes de l'exercice : {receipts}, sous le seuil de la comptabilité simplifiée ({threshold}).",
    sizeNear: "Recettes de l'exercice : {receipts}, proches du seuil de la comptabilité simplifiée ({threshold}). Au-delà, avec un autre critère dépassé, le club tient une comptabilité en partie double.",
    sizeReached: "Recettes de l'exercice : {receipts}, au-delà du seuil de la comptabilité simplifiée ({threshold}). Vérifiez les autres critères (avoirs, travailleurs) : la partie double peut devenir obligatoire.",
    vatNone: "Aucun sponsoring encaissé cette année.",
    vatOk: "Sponsoring encaissé : {sponsor}. Le sponsoring peut être soumis à la TVA ; la franchise des petites entreprises s'arrête à {threshold} par an.",
    vatNear: "Sponsoring encaissé : {sponsor}, proche de la franchise de TVA ({threshold} par an). Parlez-en à un comptable avant d'aller plus loin.",
    vatReached: "Sponsoring encaissé : {sponsor}, au-delà de la franchise de TVA ({threshold} par an). Le club doit vérifier ses obligations TVA.",
    signalsNote: "Parasport Manager signale, il ne conclut pas : les recettes du livre comptent tout, la loi exclut les recettes non récurrentes.",
    states: { ok: "En ordre", check: "À vérifier", near: "Seuil proche", reached: "Seuil dépassé", unknown: "Inconnu" },
  },
  nl: {
    kind: "Soort nota",
    kinds: { actual: "Werkelijke kosten (met bonnetje)", flat: "Vrijwilligersforfait", mileage: "Kilometers" },
    days: "Aantal activiteitsdagen",
    daysHelp: "Het wettelijke dagforfait wordt toegepast, {amount} per dag.",
    km: "Afgelegde kilometers",
    vehicle: "Met",
    vehicles: { car: "Auto", bike: "Fiets" },
    computed: "Bedrag berekend door Parasport Manager aan het wettelijke tarief van de dag van de activiteit.",
    fileOptional: "Facultatief voor een forfait of kilometers (bijvoorbeeld een routebeschrijving).",
    detailFlat: "Forfait: {n} dag(en)",
    detailMileage: "{n} km ({vehicle})",
    standingTitle: "Uw vergoeding in {year}",
    regimeActual: "Werkelijke kosten",
    regimeFlat: "Forfait",
    regimeHelpActual: "De club betaalt terug wat u betaald hebt, op bonnetje, en uw kilometers.",
    regimeHelpFlat: "De club betaalt een forfait per activiteitsdag, plus uw kilometers. Dit jaar geen werkelijke kosten.",
    flatUsed: "Gevraagd forfait: {used} van {cap} per jaar",
    carKmUsed: "Auto: {used} km van {cap} per jaar",
    near: "Het plafond komt dichtbij.",
    reached: "Plafond bereikt.",
    unknown: "Wettelijk plafond van dit jaar nog niet gekend.",
    unconfirmed: "Bedrag gepubliceerd onder voorbehoud van bevestiging.",
    source: "Bron",
    volunteersTitle: "Vrijwilligers in {year}",
    volunteersHelp: "Elke vrijwilliger krijgt ofwel het forfait, ofwel werkelijke kosten, nooit beide in hetzelfde jaar. Boven het plafond wordt het hele bedrag een belastbaar loon.",
    volunteersEmpty: "Nog geen enkele vrijwilliger heeft dit jaar een nota of een stelsel.",
    colVolunteer: "Vrijwilliger",
    colRegime: "Stelsel",
    colFlat: "Forfait",
    colCarKm: "Auto",
    sportCap: "sportplafond",
    setRegimeTitle: "Stelsel van een vrijwilliger",
    person: "Persoon",
    regime: "Stelsel voor {year}",
    sport: "Sportvrijwilliger (trainer, scheidsrechter, steward…) of ziekenvervoer",
    sportHelp: "Deze vrijwilligers hebben een hoger jaarplafond.",
    save: "Stelsel opslaan",
    saved: "Stelsel opgeslagen.",
    signalsTitle: "Na te kijken met een boekhouder",
    sizeOk: "Ontvangsten van het boekjaar: {receipts}, onder de drempel van de vereenvoudigde boekhouding ({threshold}).",
    sizeNear: "Ontvangsten van het boekjaar: {receipts}, dicht bij de drempel van de vereenvoudigde boekhouding ({threshold}). Daarboven, met een ander overschreden criterium, voert de club een dubbele boekhouding.",
    sizeReached: "Ontvangsten van het boekjaar: {receipts}, boven de drempel van de vereenvoudigde boekhouding ({threshold}). Controleer de andere criteria (activa, werknemers): dubbele boekhouding kan verplicht worden.",
    vatNone: "Dit jaar geen sponsoring ontvangen.",
    vatOk: "Ontvangen sponsoring: {sponsor}. Sponsoring kan aan btw onderworpen zijn; de vrijstelling voor kleine ondernemingen stopt bij {threshold} per jaar.",
    vatNear: "Ontvangen sponsoring: {sponsor}, dicht bij de btw-vrijstelling ({threshold} per jaar). Bespreek het met een boekhouder voor u verder gaat.",
    vatReached: "Ontvangen sponsoring: {sponsor}, boven de btw-vrijstelling ({threshold} per jaar). De club moet zijn btw-verplichtingen nakijken.",
    signalsNote: "Parasport Manager signaleert, het besluit niets: de ontvangsten in het boek tellen alles, de wet sluit niet-recurrente ontvangsten uit.",
    states: { ok: "In orde", check: "Na te kijken", near: "Drempel dichtbij", reached: "Drempel overschreden", unknown: "Onbekend" },
  },
  en: {
    kind: "Kind of claim",
    kinds: { actual: "Actual costs (with receipt)", flat: "Volunteer flat allowance", mileage: "Kilometres" },
    days: "Number of activity days",
    daysHelp: "The legal daily allowance applies, {amount} a day.",
    km: "Kilometres travelled",
    vehicle: "By",
    vehicles: { car: "Car", bike: "Bike" },
    computed: "Amount computed by Parasport Manager at the legal rate of the activity's date.",
    fileOptional: "Optional for a flat allowance or kilometres (a route, for example).",
    detailFlat: "Flat allowance: {n} day(s)",
    detailMileage: "{n} km ({vehicle})",
    standingTitle: "Your allowance in {year}",
    regimeActual: "Actual costs",
    regimeFlat: "Flat allowance",
    regimeHelpActual: "The club reimburses what you paid, on receipt, and your kilometres.",
    regimeHelpFlat: "The club pays a flat allowance per activity day, plus your kilometres. No actual costs this year.",
    flatUsed: "Flat allowance claimed: {used} of {cap} a year",
    carKmUsed: "Car: {used} km of {cap} a year",
    near: "The cap is getting close.",
    reached: "Cap reached.",
    unknown: "This year's legal cap is not known yet.",
    unconfirmed: "Amount published subject to confirmation.",
    source: "Source",
    volunteersTitle: "Volunteers in {year}",
    volunteersHelp: "Each volunteer receives either the flat allowance or actual costs, never both in the same year. Above the cap, the whole sum becomes taxable pay.",
    volunteersEmpty: "No volunteer has a claim or a scheme this year yet.",
    colVolunteer: "Volunteer",
    colRegime: "Scheme",
    colFlat: "Flat allowance",
    colCarKm: "Car",
    sportCap: "sports cap",
    setRegimeTitle: "A volunteer's scheme",
    person: "Person",
    regime: "Scheme for {year}",
    sport: "Sports volunteer (coach, referee, steward…) or patient transport",
    sportHelp: "These volunteers have a higher yearly cap.",
    save: "Save the scheme",
    saved: "Scheme saved.",
    signalsTitle: "To check with an accountant",
    sizeOk: "Receipts of the financial year: {receipts}, under the simplified accounting threshold ({threshold}).",
    sizeNear: "Receipts of the financial year: {receipts}, close to the simplified accounting threshold ({threshold}). Above it, with another criterion exceeded, the club keeps double-entry accounts.",
    sizeReached: "Receipts of the financial year: {receipts}, above the simplified accounting threshold ({threshold}). Check the other criteria (assets, workers): double entry may become mandatory.",
    vatNone: "No sponsorship received this year.",
    vatOk: "Sponsorship received: {sponsor}. Sponsorship may be subject to VAT; the small business exemption ends at {threshold} a year.",
    vatNear: "Sponsorship received: {sponsor}, close to the VAT exemption ({threshold} a year). Talk to an accountant before going further.",
    vatReached: "Sponsorship received: {sponsor}, above the VAT exemption ({threshold} a year). The club must check its VAT obligations.",
    signalsNote: "Parasport Manager flags, it does not conclude: the book's receipts count everything, the law leaves out non-recurring receipts.",
    states: { ok: "In order", check: "To check", near: "Threshold close", reached: "Threshold exceeded", unknown: "Unknown" },
  },
};
