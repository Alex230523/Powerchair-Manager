-- Sport Easy, étape 5 (docs/SPORT-EASY.md) : les tâches tournantes (goûter,
-- lessive des maillots, transport). Une tâche type, une équipe et la liste des
-- personnes qui se relaient. Les tâches qu'elle répartit sont des tâches
-- ordinaires de la to-do (catégorie « Événements », liées à l'événement) :
-- elles se cochent, se commentent et se réattribuent comme les autres. Leur
-- clé de source « rotation:<tournante>:<événement> » empêche d'en créer deux
-- pour le même événement.
CREATE TABLE IF NOT EXISTS task_rotation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  team_id uuid NOT NULL,
  title text NOT NULL CHECK (length(trim(title)) BETWEEN 2 AND 120),
  -- Les sortes d'événements concernées ; vide = toutes.
  event_kinds text[] NOT NULL DEFAULT '{}' CHECK (event_kinds <@ ARRAY['training','friendly','meeting','tournament','camp','association','custom']::text[]),
  per_event integer NOT NULL DEFAULT 1 CHECK (per_event BETWEEN 1 AND 5),
  members uuid[] NOT NULL DEFAULT '{}' CHECK (cardinality(members) <= 60),
  archived boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1,
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, organization_id),
  FOREIGN KEY (team_id, organization_id) REFERENCES team(id, organization_id)
);
CREATE INDEX IF NOT EXISTS task_rotation_org ON task_rotation(organization_id) WHERE NOT archived;
