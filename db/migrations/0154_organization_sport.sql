-- Plusieurs handisports, étape 1 (docs/MULTI-SPORT.md §4.1 et §4.4, ticket #189).
-- Un club joue UN sport, une fédération aussi. Toutes les organisations
-- existantes jouent au powerchair football : rien ne change pour elles.
-- La liste des sports vit dans le catalogue (src/domains/sports/catalogue.ts) :
-- la base vérifie seulement la forme du code, pour qu'ouvrir un sport ne
-- demande pas de migration.
ALTER TABLE organization ADD COLUMN IF NOT EXISTS sport text NOT NULL DEFAULT 'powerchair_football'
  CHECK (sport ~ '^[a-z][a-z_]{1,39}$');
