-- Sport Easy, étape 1 (docs/SPORT-EASY.md) : l'heure de rendez-vous d'un événement.
-- Rangée en minutes avant le début plutôt qu'en heure fixe : un événement
-- déplacé (ou une série recopiée d'une semaine à l'autre) garde son écart,
-- sans que l'heure de rendez-vous reste au jour d'avant. NULL = pas de rendez-vous.
ALTER TABLE calendar_event
  ADD COLUMN IF NOT EXISTS meet_minutes_before integer
  CHECK (meet_minutes_before IS NULL OR meet_minutes_before BETWEEN 5 AND 240);
