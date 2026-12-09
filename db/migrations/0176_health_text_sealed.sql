-- Chiffrement des données de santé, étape 3 (docs/CHIFFREMENT-SANTE.md § 3.2, ticket #187).
-- Les textes libres de santé encore en clair s'écrivent désormais chiffrés dans
-- leur propre colonne (format pfm2, lié à la ligne). Un texte chiffré est plus
-- long que le texte saisi : la limite de saisie reste dans l'application (même
-- nombre de caractères qu'avant), la base garde une borne large (8 fois la
-- limite + 100 : JSON échappé au pire, base64, en-tête). Aucune donnée ne
-- change ici : `npm run key:rekey` chiffre les textes d'avant.
ALTER TABLE player_support_profile DROP CONSTRAINT IF EXISTS player_support_profile_support_needs_check;
ALTER TABLE player_support_profile ADD CONSTRAINT player_support_profile_support_needs_check CHECK (length(support_needs) <= 16100);
ALTER TABLE player_support_profile DROP CONSTRAINT IF EXISTS player_support_profile_safety_notes_check;
ALTER TABLE player_support_profile ADD CONSTRAINT player_support_profile_safety_notes_check CHECK (length(safety_notes) <= 16100);
ALTER TABLE player_sport_profile DROP CONSTRAINT IF EXISTS player_sport_profile_classification_note_check;
ALTER TABLE player_sport_profile ADD CONSTRAINT player_sport_profile_classification_note_check CHECK (length(classification_note) <= 4100);
ALTER TABLE trip_care_done DROP CONSTRAINT IF EXISTS trip_care_done_note_check;
ALTER TABLE trip_care_done ADD CONSTRAINT trip_care_done_note_check CHECK (length(note) <= 2500);
ALTER TABLE classification_session_player DROP CONSTRAINT IF EXISTS classification_session_player_comment_check;
ALTER TABLE classification_session_player ADD CONSTRAINT classification_session_player_comment_check CHECK (length(comment) <= 8100);
ALTER TABLE classification_record DROP CONSTRAINT IF EXISTS classification_record_note_check;
ALTER TABLE classification_record ADD CONSTRAINT classification_record_note_check CHECK (length(note) <= 8100);
