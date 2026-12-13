-- 13/12/2026 (performance, docs/PERFORMANCE.md §« Mesurer en ligne »): how long
-- the site's reads take where it really runs. One row per read of the API:
-- the route (identifiers replaced by « : id »), the time until the answer
-- left, the time spent waiting for the database and the number of queries.
-- No person, no organisation, no parameter: nothing personal is kept. Rows
-- older than 7 days are removed as new ones arrive.
CREATE TABLE IF NOT EXISTS request_timing (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  route text NOT NULL CHECK (length(route) <= 120),
  total_ms integer NOT NULL CHECK (total_ms >= 0),
  db_ms integer NOT NULL CHECK (db_ms >= 0),
  queries integer NOT NULL CHECK (queries >= 0),
  cold boolean NOT NULL,
  region text NOT NULL CHECK (length(region) <= 20),
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS request_timing_at ON request_timing(at);
