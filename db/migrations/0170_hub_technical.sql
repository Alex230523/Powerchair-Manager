-- 09/12/2026 (hub, step 7): the technical pages (docs/HUB-PLATEFORME.md §3,
-- « Technique et sécurité »).
--
-- 1. The application's errors, grouped. A line is a kind of error at a place
--    (a route, a page), counted, with its first and last time. The message is
--    scrubbed before it is written (addresses, numbers, identifiers, quoted
--    values): never a personal datum.
CREATE TABLE IF NOT EXISTS app_error (
  fingerprint text PRIMARY KEY CHECK (fingerprint ~ '^[0-9a-f]{64}$'),
  place text NOT NULL CHECK (length(place) BETWEEN 1 AND 200),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  message text NOT NULL DEFAULT '' CHECK (length(message) <= 300),
  count integer NOT NULL DEFAULT 1 CHECK (count >= 1),
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by text REFERENCES "user"(id)
);
CREATE INDEX IF NOT EXISTS app_error_recent ON app_error(last_seen DESC);

-- 2. The backups and the restore checks (scripts/backup.sh,
--    scripts/restore-check.sh) say when they ran and whether they succeeded.
--    No path, no passphrase: a kind, a result, a size, an hour.
CREATE TABLE IF NOT EXISTS backup_run (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('backup', 'restore_check')),
  ok boolean NOT NULL,
  size_bytes bigint CHECK (size_bytes IS NULL OR size_bytes >= 0),
  detail text NOT NULL DEFAULT '' CHECK (length(detail) <= 300),
  finished_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS backup_run_recent ON backup_run(kind, finished_at DESC);

-- 3. The switches. What the club switched off itself (own) stays apart from
--    what the platform imposes: on the club, on its federation (all its clubs),
--    or for everyone. `disabled_modules`, which every screen and route already
--    reads, becomes the union of the three, kept by a trigger: nothing that
--    reads it changes, and the club cannot switch on what the platform cut.
ALTER TABLE organization ADD COLUMN IF NOT EXISTS own_disabled_modules text[] NOT NULL DEFAULT '{}'
  CHECK (own_disabled_modules <@ ARRAY['finance','dues','equipment','matches','licenses','reminders','communication','statistics','trips','fundraising']::text[]);
ALTER TABLE organization ADD COLUMN IF NOT EXISTS platform_disabled_modules text[] NOT NULL DEFAULT '{}'
  CHECK (platform_disabled_modules <@ ARRAY['finance','dues','equipment','matches','licenses','reminders','communication','statistics','trips','fundraising']::text[]);
UPDATE organization SET own_disabled_modules = disabled_modules WHERE own_disabled_modules = '{}' AND disabled_modules <> '{}';

CREATE TABLE IF NOT EXISTS hub_switch (
  module text PRIMARY KEY CHECK (module IN ('finance','dues','equipment','matches','licenses','reminders','communication','statistics','trips','fundraising')),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 500),
  updated_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);
-- Why the platform cut a module of one organisation (shown in the hub, never a secret).
CREATE TABLE IF NOT EXISTS hub_switch_reason (
  organization_id uuid NOT NULL REFERENCES organization(id),
  module text NOT NULL CHECK (module IN ('finance','dues','equipment','matches','licenses','reminders','communication','statistics','trips','fundraising')),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 500),
  updated_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, module)
);

/** What the platform imposes on an organisation: its own cut, its federation's, everyone's. */
CREATE OR REPLACE FUNCTION platform_forced_modules(org_platform text[], fed uuid) RETURNS text[] LANGUAGE sql STABLE AS $$
  SELECT COALESCE(array_agg(DISTINCT m ORDER BY m), '{}') FROM (
    SELECT unnest(org_platform) AS m
    UNION SELECT unnest(f.platform_disabled_modules) FROM organization f WHERE f.id = fed
    UNION SELECT module FROM hub_switch
  ) x
$$;

CREATE OR REPLACE FUNCTION organization_modules_sync() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  -- A write of disabled_modules alone (older code, a script) is the club's own choice.
  IF TG_OP = 'INSERT' THEN
    IF NEW.own_disabled_modules = '{}' THEN NEW.own_disabled_modules := NEW.disabled_modules; END IF;
  ELSIF NEW.disabled_modules IS DISTINCT FROM OLD.disabled_modules AND NEW.own_disabled_modules IS NOT DISTINCT FROM OLD.own_disabled_modules THEN
    NEW.own_disabled_modules := NEW.disabled_modules;
  END IF;
  -- The club's own list keeps its order (what it saved); the platform's cuts follow.
  NEW.disabled_modules := NEW.own_disabled_modules || ARRAY(
    SELECT m FROM unnest(platform_forced_modules(NEW.platform_disabled_modules, NEW.federation_id)) AS m
     WHERE m <> ALL(NEW.own_disabled_modules) ORDER BY m
  );
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS organization_modules_sync ON organization;
CREATE TRIGGER organization_modules_sync BEFORE INSERT OR UPDATE ON organization
  FOR EACH ROW EXECUTE FUNCTION organization_modules_sync();

-- A federation's cut reaches its clubs at once.
CREATE OR REPLACE FUNCTION organization_modules_cascade() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.kind = 'federation' AND NEW.platform_disabled_modules IS DISTINCT FROM OLD.platform_disabled_modules THEN
    UPDATE organization SET own_disabled_modules = own_disabled_modules WHERE federation_id = NEW.id;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS organization_modules_cascade ON organization;
CREATE TRIGGER organization_modules_cascade AFTER UPDATE OF platform_disabled_modules ON organization
  FOR EACH ROW EXECUTE FUNCTION organization_modules_cascade();

-- A switch for everyone reaches every organisation at once.
CREATE OR REPLACE FUNCTION hub_switch_cascade() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE organization SET own_disabled_modules = own_disabled_modules;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS hub_switch_cascade ON hub_switch;
CREATE TRIGGER hub_switch_cascade AFTER INSERT OR DELETE OR UPDATE OF module ON hub_switch
  FOR EACH STATEMENT EXECUTE FUNCTION hub_switch_cascade();
