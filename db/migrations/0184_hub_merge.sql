-- 11/12/2026 (hub, step 10b): merge a club into another (docs/HUB-PLATEFORME.md §4,
-- « Actions destructrices »).
--
-- The people and their accounts join the receiving club; the absorbed club is
-- archived, not erased: its seasons, matches and accounting stay readable there
-- for 90 days (two ASBL keep two sets of books). The counts moved are kept,
-- never the names.
CREATE TABLE IF NOT EXISTS hub_merge (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  absorbed_id uuid NOT NULL REFERENCES organization(id),
  target_id uuid NOT NULL REFERENCES organization(id),
  archive_id uuid NOT NULL REFERENCES hub_archive(id),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 400),
  -- The written agreement of both presidencies: the date the hub noted.
  agreed_on date NOT NULL,
  merged_by text NOT NULL REFERENCES "user"(id),
  merged_at timestamptz NOT NULL DEFAULT now(),
  counts jsonb NOT NULL DEFAULT '{}',
  CHECK (absorbed_id <> target_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS hub_merge_absorbed ON hub_merge (absorbed_id);
