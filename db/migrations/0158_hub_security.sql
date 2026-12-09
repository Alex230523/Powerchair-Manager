-- 07/12/2026 (hub, step 4): the double authentication of the platform's
-- operators, and their rights page by page.
--
-- The second factor is kept per account, not per row of platform_operator:
-- the first owners come from PFM_OPERATOR_EMAILS and have no row there. The
-- secret is sealed with the data key; the backup codes are kept as hashes
-- only, so they can be printed once and never shown again.
CREATE TABLE IF NOT EXISTS operator_second_factor (
  user_id text PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
  secret_sealed text NOT NULL,
  confirmed_at timestamptz,
  last_step bigint,
  backup_hashes text[] NOT NULL DEFAULT '{}',
  failures integer NOT NULL DEFAULT 0 CHECK (failures >= 0),
  locked_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- A session of the application opens the hub only once the code was given in
-- it. Deleted with the session: signing out closes the hub too.
CREATE TABLE IF NOT EXISTS operator_hub_unlock (
  session_id text PRIMARY KEY REFERENCES session(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('code', 'backup', 'setup')),
  unlocked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS operator_hub_unlock_user ON operator_hub_unlock(user_id);
-- Only the boxes an owner changed: the defaults live in the code
-- (src/domains/console/hub-access.ts) and repeat the rights of before.
CREATE TABLE IF NOT EXISTS hub_role_access (
  role text NOT NULL CHECK (role IN ('support', 'finance', 'readonly')),
  page text NOT NULL CHECK (page ~ '^[a-z]{2,30}$'),
  level text NOT NULL CHECK (level IN ('none', 'read', 'write')),
  updated_by text REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role, page)
);
