-- 05/12/2026: guided tours page by page, and the welcome tour for every role.
-- The welcome tour (wave 17, O1) gains the club president and the
-- federation; « parent » was already allowed.
ALTER TABLE user_tutorial DROP CONSTRAINT IF EXISTS user_tutorial_audience_check;
ALTER TABLE user_tutorial ADD CONSTRAINT user_tutorial_audience_check CHECK (audience IN ('coach', 'player', 'parent', 'referee', 'president', 'federation'));

-- 1. The tour of a page, seen once per account. The tour's id names the page
-- and the audience (« documents-family »); the texts live in the code.
CREATE TABLE IF NOT EXISTS user_page_tour (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  tour text NOT NULL CHECK (tour ~ '^[a-z0-9-]{2,60}$'),
  seen_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tour)
);

-- 2. « Ne plus me proposer de visite » (Réglages › Mon compte): one switch
-- for every tour, the welcome tour included. Asking for a tour again still
-- works.
CREATE TABLE IF NOT EXISTS user_help_preference (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  tours_off boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
