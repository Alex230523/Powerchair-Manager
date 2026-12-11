-- 11/12/2026 (hub, step 9): « Communication » (docs/HUB-PLATEFORME.md §3).
--
-- 1. Announcements: one message from the platform to everyone, a federation
--    and its clubs, a country, or some roles only. Each person receives it
--    once, in the application and, if chosen, by mail (through mail_job).
CREATE TABLE IF NOT EXISTS hub_announcement (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL CHECK (scope IN ('all', 'federation', 'country')),
  federation_id uuid REFERENCES organization(id),
  country_code text REFERENCES country(code),
  roles text[] NOT NULL DEFAULT '{}',
  -- The choice of the screen (« Présidents seulement »…), to name the audience again.
  preset text NOT NULL DEFAULT 'everyone' CHECK (preset ~ '^[a-z]{3,20}$'),
  texts jsonb NOT NULL,
  email boolean NOT NULL DEFAULT false,
  recipients integer NOT NULL DEFAULT 0 CHECK (recipients >= 0),
  sent_by text NOT NULL REFERENCES "user"(id),
  sent_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((scope = 'federation') = (federation_id IS NOT NULL)),
  CHECK ((scope = 'country') = (country_code IS NOT NULL)),
  CHECK (roles <@ ARRAY['club_president','federation_president','federation_worker','coach','referee','player','guardian']::text[])
);
CREATE INDEX IF NOT EXISTS hub_announcement_sent ON hub_announcement (sent_at DESC);
ALTER TABLE mail_job DROP CONSTRAINT IF EXISTS mail_job_resource_type_check;
ALTER TABLE mail_job ADD CONSTRAINT mail_job_resource_type_check CHECK (resource_type IN ('auth','invitation','membership','team','family','registration','document','calendar','attendance','dues','training','match','license','newsletter','event_mail','funding','digest','automation','tax','open_event','account','announcement'));

-- 2. The banner: one sentence at the top of every page (or of one federation
--    and its clubs), between two moments, with a level.
CREATE TABLE IF NOT EXISTS hub_banner (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  federation_id uuid REFERENCES organization(id),
  level text NOT NULL CHECK (level IN ('info', 'warning')),
  texts jsonb NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  stopped_at timestamptz,
  stopped_by text REFERENCES "user"(id),
  CHECK (ends_at > starts_at)
);
CREATE INDEX IF NOT EXISTS hub_banner_running ON hub_banner (ends_at) WHERE stopped_at IS NULL;

-- 3. « Nouveautés » written from the hub, next to the files of content/changelog.
--    The id has the same shape as a file's, so the « read » marks work alike.
CREATE TABLE IF NOT EXISTS hub_release (
  id text PRIMARY KEY CHECK (id ~ '^\d{4}-\d{2}-\d{2}-hub-[a-z0-9]{6,12}$'),
  day date NOT NULL,
  roles text[] NOT NULL CHECK (roles <> '{}' AND roles <@ ARRAY['player','parent','coach','president','federation','all']::text[]),
  link text NOT NULL CHECK (link ~ '^/[a-z0-9/_-]*$'),
  texts jsonb NOT NULL,
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  published_by text REFERENCES "user"(id),
  withdrawn_at timestamptz,
  withdrawn_by text REFERENCES "user"(id)
);
