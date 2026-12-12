-- Sport Easy, étape 6 (docs/SPORT-EASY.md) : les adversaires et les
-- compétitions ne sont plus du texte libre. Chaque club tient son carnet
-- d'adversaires (lieu, contact, notes) et sa liste de compétitions ; un match
-- les désigne par leur identifiant. Les colonnes texte match.opponent et
-- match.competition restent : elles portent le nom affiché, recopié à chaque
-- enregistrement et à chaque renommage, et une cinquantaine d'écrans les lisent.
-- Deux noms qui ne diffèrent que par la casse ou les espaces sont le même.
CREATE TABLE IF NOT EXISTS club_opponent (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
  city text NOT NULL DEFAULT '' CHECK (length(city) <= 120),
  contact_name text NOT NULL DEFAULT '' CHECK (length(contact_name) <= 120),
  contact_email text NOT NULL DEFAULT '' CHECK (length(contact_email) <= 200),
  contact_phone text NOT NULL DEFAULT '' CHECK (length(contact_phone) <= 40),
  notes text NOT NULL DEFAULT '' CHECK (length(notes) <= 1000),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS club_opponent_name ON club_opponent(organization_id, lower(regexp_replace(trim(name), '\s+', ' ', 'g')));

CREATE TABLE IF NOT EXISTS club_competition (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
  kind text NOT NULL CHECK (kind IN ('league', 'cup', 'tournament', 'friendly')),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS club_competition_name ON club_competition(organization_id, lower(regexp_replace(trim(name), '\s+', ' ', 'g')));

ALTER TABLE match
  ADD COLUMN IF NOT EXISTS opponent_id uuid,
  ADD COLUMN IF NOT EXISTS competition_id uuid,
  -- La « journée » d'un championnat (J5), vide hors championnat.
  ADD COLUMN IF NOT EXISTS matchday smallint CHECK (matchday BETWEEN 1 AND 99);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'match_opponent_fk') THEN
    ALTER TABLE match ADD CONSTRAINT match_opponent_fk FOREIGN KEY (opponent_id, organization_id) REFERENCES club_opponent(id, organization_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'match_competition_fk') THEN
    ALTER TABLE match ADD CONSTRAINT match_competition_fk FOREIGN KEY (competition_id, organization_id) REFERENCES club_competition(id, organization_id);
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS match_opponent ON match(opponent_id) WHERE opponent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS match_competition ON match(competition_id) WHERE competition_id IS NOT NULL;

-- Reprise : les noms déjà saisis deviennent des fiches, avec l'orthographe du
-- match le plus récent, puis chaque match est relié à la sienne.
INSERT INTO club_opponent(organization_id, name)
SELECT DISTINCT ON (organization_id, lower(regexp_replace(trim(opponent), '\s+', ' ', 'g')))
       organization_id, regexp_replace(trim(opponent), '\s+', ' ', 'g')
  FROM match
 ORDER BY organization_id, lower(regexp_replace(trim(opponent), '\s+', ' ', 'g')), starts_at DESC
ON CONFLICT DO NOTHING;
UPDATE match m SET opponent_id = o.id
  FROM club_opponent o
 WHERE m.opponent_id IS NULL AND o.organization_id = m.organization_id
   AND lower(regexp_replace(trim(o.name), '\s+', ' ', 'g')) = lower(regexp_replace(trim(m.opponent), '\s+', ' ', 'g'));

-- Le type d'une compétition est celui de la majorité de ses matchs.
INSERT INTO club_competition(organization_id, name, kind)
SELECT DISTINCT ON (organization_id, key) organization_id, name, kind
  FROM (SELECT organization_id, lower(regexp_replace(trim(competition), '\s+', ' ', 'g')) AS key,
               regexp_replace(trim(competition), '\s+', ' ', 'g') AS name, kind, count(*) OVER (PARTITION BY organization_id, lower(regexp_replace(trim(competition), '\s+', ' ', 'g')), kind) AS n, starts_at
          FROM match WHERE length(trim(competition)) >= 2) s
 ORDER BY organization_id, key, n DESC, starts_at DESC
ON CONFLICT DO NOTHING;
UPDATE match m SET competition_id = c.id
  FROM club_competition c
 WHERE m.competition_id IS NULL AND c.organization_id = m.organization_id
   AND lower(regexp_replace(trim(c.name), '\s+', ' ', 'g')) = lower(regexp_replace(trim(m.competition), '\s+', ' ', 'g'));
-- Le nom affiché suit la fiche : « FC  Lions » et « fc lions » ne comptent plus
-- pour deux adversaires dans les statistiques.
UPDATE match m SET opponent = o.name FROM club_opponent o WHERE o.id = m.opponent_id AND m.opponent <> o.name;
UPDATE match m SET competition = c.name FROM club_competition c WHERE c.id = m.competition_id AND m.competition <> c.name;
