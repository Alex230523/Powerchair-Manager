-- 06/12/2026: when a player drifts away (absences in a row, or a low
-- attendance rate), the team's coaches get a task. The club sets the
-- thresholds; an empty object means the defaults (dropoutRules()).
ALTER TABLE organization ADD COLUMN IF NOT EXISTS dropout_rules jsonb NOT NULL DEFAULT '{}'::jsonb
  CHECK (jsonb_typeof(dropout_rules) = 'object');
