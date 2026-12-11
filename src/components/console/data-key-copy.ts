import type { Locale } from "@/lib/locale";

/** Chiffrement, étape 5 : la clé des données dans Hub › Santé. */
const fr = {
  title: "Clé des données de santé",
  current: "Clé en service (empreinte)",
  previous: "Ancienne clé, pendant un changement",
  none: "Non posée",
  noPrevious: "Aucune",
  counts: "Valeurs chiffrées par clé",
  labels: { legacy: "Ancien format", clear: "Pas encore chiffré" } as Record<string, string>,
  lastRekey: "Dernier rechiffrement planifié",
  resealed: (n: number) => (n === 1 ? "1 valeur rechiffrée" : `${n} valeurs rechiffrées`),
  partial: "Interrompu par le délai, reprendra au prochain passage",
  neverRun: "Pas encore lancé",
  ok: "Tout est chiffré avec la clé en service.",
  pending: (n: number) => (n === 1 ? "1 valeur attend d'être rechiffrée avec la clé en service." : `${n} valeurs attendent d'être rechiffrées avec la clé en service.`),
  done: "Plus rien sous l'ancienne clé : retirez PFM_DATA_KEY_PREVIOUS chez l'hébergeur.",
  unknown: (fps: string) => `Des valeurs sont chiffrées avec une clé absente (${fps}). Reposez la clé correspondante avant toute écriture (copie de secours, comparez les empreintes).`,
  howTo: "Changer de clé après un incident : docs/PRODUCTION.md, « Changer la clé des données ». La clé ne s'affiche jamais ici, seulement son empreinte.",
};
type Copy = typeof fr;
const nl: Copy = {
  title: "Sleutel van de gezondheidsgegevens",
  current: "Sleutel in gebruik (vingerafdruk)",
  previous: "Oude sleutel, tijdens een wissel",
  none: "Niet ingesteld",
  noPrevious: "Geen",
  counts: "Versleutelde waarden per sleutel",
  labels: { legacy: "Oud formaat", clear: "Nog niet versleuteld" },
  lastRekey: "Laatste geplande herversleuteling",
  resealed: (n: number) => (n === 1 ? "1 waarde herversleuteld" : `${n} waarden herversleuteld`),
  partial: "Onderbroken door de tijdslimiet, gaat verder bij de volgende ronde",
  neverRun: "Nog niet gestart",
  ok: "Alles is versleuteld met de sleutel in gebruik.",
  pending: (n: number) => (n === 1 ? "1 waarde wacht op herversleuteling met de sleutel in gebruik." : `${n} waarden wachten op herversleuteling met de sleutel in gebruik.`),
  done: "Niets meer onder de oude sleutel: verwijder PFM_DATA_KEY_PREVIOUS bij de host.",
  unknown: (fps: string) => `Sommige waarden zijn versleuteld met een ontbrekende sleutel (${fps}). Zet die sleutel terug voor elke wijziging (reservekopie, vergelijk de vingerafdrukken).`,
  howTo: "De sleutel wisselen na een incident: docs/PRODUCTION.md, « Changer la clé des données ». De sleutel verschijnt hier nooit, alleen de vingerafdruk.",
};
const en: Copy = {
  title: "Health data key",
  current: "Key in use (fingerprint)",
  previous: "Old key, during a change",
  none: "Not set",
  noPrevious: "None",
  counts: "Sealed values per key",
  labels: { legacy: "Old format", clear: "Not sealed yet" },
  lastRekey: "Last scheduled re-encryption",
  resealed: (n: number) => (n === 1 ? "1 value re-encrypted" : `${n} values re-encrypted`),
  partial: "Stopped by the time limit, resumes on the next run",
  neverRun: "Not run yet",
  ok: "Everything is sealed with the key in use.",
  pending: (n: number) => (n === 1 ? "1 value is waiting to be re-encrypted with the key in use." : `${n} values are waiting to be re-encrypted with the key in use.`),
  done: "Nothing left under the old key: remove PFM_DATA_KEY_PREVIOUS from the host.",
  unknown: (fps: string) => `Some values are sealed with a key that is not set (${fps}). Set that key again before any write (backup copy, compare the fingerprints).`,
  howTo: "Changing the key after an incident: docs/PRODUCTION.md, « Changer la clé des données ». The key is never shown here, only its fingerprint.",
};
export const dataKeyCopy: Record<Locale, Copy> = { fr, nl, en };
