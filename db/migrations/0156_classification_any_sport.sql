-- Plusieurs handisports, étape 2 (docs/MULTI-SPORT.md §4.4, ticket #189).
-- Les classes PF1 et PF2 ne sont plus une liste figée dans la base : chaque
-- sport a les siennes (classes BC1–BC5, points 0,5–4,5, éligible…), tenues
-- par le catalogue (src/domains/sports/catalogue.ts) et vérifiées par le
-- serveur selon le sport de l'organisation. La base ne garde que la forme
-- d'une valeur. Aucune donnée ne change : PF1, PF2, pending, not_classified
-- et review gardent cette forme.
ALTER TABLE player_sport_profile DROP CONSTRAINT IF EXISTS player_sport_profile_classification_check;
ALTER TABLE player_sport_profile ADD CONSTRAINT player_sport_profile_classification_check CHECK (classification ~ '^[A-Za-z0-9._]{1,20}$');
ALTER TABLE classification_history DROP CONSTRAINT IF EXISTS classification_history_classification_check;
ALTER TABLE classification_history ADD CONSTRAINT classification_history_classification_check CHECK (classification ~ '^[A-Za-z0-9._]{1,20}$');
ALTER TABLE classification_session_player DROP CONSTRAINT IF EXISTS classification_session_player_decision_check;
ALTER TABLE classification_session_player ADD CONSTRAINT classification_session_player_decision_check CHECK (decision IS NULL OR decision ~ '^[A-Za-z0-9._]{1,20}$');
ALTER TABLE classification_record DROP CONSTRAINT IF EXISTS classification_record_classification_check;
ALTER TABLE classification_record ADD CONSTRAINT classification_record_classification_check CHECK (classification ~ '^[A-Za-z0-9._]{1,20}$');

-- Le registre fédéral suit la personne d'un club à l'autre : la même personne
-- peut être PF2 au powerchair et BC3 en boccia, d'où le sport sur chaque
-- décision (§4.1). Les décisions existantes sont toutes du powerchair.
ALTER TABLE classification_record ADD COLUMN IF NOT EXISTS sport text NOT NULL DEFAULT 'powerchair_football'
  CHECK (sport ~ '^[a-z][a-z_]{1,39}$');
