-- Vitesse de navigation, étape 5 (docs/PERFORMANCE.md, ticket #230).
-- Index sur les colonnes que l'accueil, la cloche, Présences et le menu lisent
-- à chaque demande sans index qui commence par elles. Aucune donnée ne change.
CREATE INDEX IF NOT EXISTS organization_membership_user ON organization_membership(user_id);
CREATE INDEX IF NOT EXISTS club_person_person ON club_person(person_id);
CREATE INDEX IF NOT EXISTS team_membership_profile ON team_membership(profile_id);
CREATE INDEX IF NOT EXISTS guardian_relationship_subject ON guardian_relationship(organization_id, subject_profile_id);
CREATE INDEX IF NOT EXISTS attendance_invitation_profile ON attendance_invitation(organization_id, profile_id);
CREATE INDEX IF NOT EXISTS attendance_history_register ON attendance_history(register_id, created_at DESC);
CREATE INDEX IF NOT EXISTS task_event ON task(event_id) WHERE event_id IS NOT NULL;
