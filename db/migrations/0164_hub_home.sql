-- 09/12/2026 (hub, step 6): the home page (docs/HUB-PLATEFORME.md §3, « Accueil »).
--
-- 1. A line of « À faire aujourd'hui » can be taken by an operator and put off
--    to a later day. The lines themselves are still computed by the rules: only
--    who takes them and until when they wait is kept, by rule.
CREATE TABLE IF NOT EXISTS hub_todo_state (
  rule_key text PRIMARY KEY CHECK (rule_key ~ '^[a-zA-Z0-9]{2,40}$'),
  assigned_to text REFERENCES "user"(id),
  snoozed_until date,
  updated_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- 2. The alert thresholds of the tiles: from this value, the tile turns orange
--    and says so. Zero means no alert. Missing rows use the defaults of the code.
CREATE TABLE IF NOT EXISTS hub_threshold (
  key text PRIMARY KEY CHECK (key IN ('invoicesLate', 'duesLate', 'mailsFailed7', 'incidents', 'ticketsWaiting24', 'requestsWaiting')),
  value integer NOT NULL CHECK (value BETWEEN 0 AND 100000),
  updated_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
