-- Sport Easy, étape 4 (docs/SPORT-EASY.md) : l'homme du match et les notes.
-- Un vote par joueur aligné (un parent vote pour son enfant), pour un
-- coéquipier du même match, jamais pour soi. La fenêtre de vote se lit sur le
-- match (joué, et pas plus de trois jours après le coup d'envoi) : aucune
-- colonne à tenir à jour.
CREATE TABLE IF NOT EXISTS match_vote (
  match_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  voter_profile_id uuid NOT NULL,
  voted_profile_id uuid NOT NULL,
  voted_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_id, voter_profile_id),
  FOREIGN KEY (match_id, voter_profile_id) REFERENCES match_player(match_id, profile_id) ON DELETE CASCADE,
  FOREIGN KEY (match_id, voted_profile_id) REFERENCES match_player(match_id, profile_id) ON DELETE CASCADE,
  FOREIGN KEY (match_id, organization_id) REFERENCES match(id, organization_id),
  CHECK (voter_profile_id <> voted_profile_id)
);
CREATE INDEX IF NOT EXISTS match_vote_voted ON match_vote(organization_id, voted_profile_id);
-- La note du coach, de 1 à 10, par joueur aligné. NULL = pas noté.
ALTER TABLE match_player ADD COLUMN IF NOT EXISTS rating smallint CHECK (rating IS NULL OR rating BETWEEN 1 AND 10);
