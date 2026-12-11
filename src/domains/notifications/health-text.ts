import { openText, sealText } from "./crypto";

/**
 * Chiffrement, étape 3 (docs/CHIFFREMENT-SANTE.md § 3.2) : les textes libres
 * de santé qui restaient en clair. Chaque texte est lié à sa ligne et à son
 * champ (AAD) : copié dans une autre ligne ou un autre champ, il ne se lit
 * plus. Les AAD vivent ici seulement, et `SEALED_TEXT_COLUMNS`
 * (data-key-check.ts) les refait pour le rechiffrement.
 */
export const healthTextAad = {
  supportNeeds: (profileId: string) => "player-support-needs:" + profileId,
  safetyNotes: (profileId: string) => "player-safety-notes:" + profileId,
  careDone: (tripId: string, instructionId: string, day: string) => `care-done:${tripId}:${instructionId}:${day}`,
  classificationNote: (profileId: string) => "classification-note:" + profileId,
  classificationRecord: (recordId: string) => "classification-record:" + recordId,
  sessionComment: (lineId: string) => "classification-comment:" + lineId,
  // Étape 3b : le nom du fichier déposé d'un document sensible (« certificat_epilepsie_Lucas.pdf »).
  documentFilename: (versionId: string) => "document-filename:" + versionId,
};

/** Les deux textes du profil d'accompagnement, chiffrés pour l'écriture. */
export function sealSupport(profileId: string, supportNeeds: string, safetyNotes: string) {
  return {
    supportNeeds: sealText(supportNeeds, healthTextAad.supportNeeds(profileId)),
    safetyNotes: sealText(safetyNotes, healthTextAad.safetyNotes(profileId)),
  };
}

/** Les deux textes du profil d'accompagnement, en clair pour un écran qui y a droit. */
export function openSupport(profileId: string, row: { support_needs?: string | null; safety_notes?: string | null } | undefined) {
  return {
    support_needs: openText(row?.support_needs, healthTextAad.supportNeeds(profileId)),
    safety_notes: openText(row?.safety_notes, healthTextAad.safetyNotes(profileId)),
  };
}
