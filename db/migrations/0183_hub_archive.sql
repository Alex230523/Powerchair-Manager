-- 11/12/2026 (hub, step 10): archive an organisation (docs/HUB-PLATEFORME.md §4,
-- « Actions destructrices »).
--
-- An archive is read only for 90 days, through the suspension the platform
-- already enforces everywhere (pages, API keys, connectors, announcements).
-- What the suspension was before is kept, so cancelling gives it back as it was.
ALTER TABLE organization ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE TABLE IF NOT EXISTS hub_archive (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 400),
  export_id uuid NOT NULL REFERENCES club_export(id),
  archived_by text NOT NULL REFERENCES "user"(id),
  archived_at timestamptz NOT NULL DEFAULT now(),
  read_only_until date NOT NULL,
  previous_suspended_at timestamptz,
  previous_suspended_reason text NOT NULL DEFAULT '',
  cancelled_at timestamptz,
  cancelled_by text REFERENCES "user"(id),
  cancel_reason text NOT NULL DEFAULT '' CHECK (length(cancel_reason) <= 500),
  erased_at timestamptz,
  erased_by text REFERENCES "user"(id),
  certificate jsonb,
  CHECK (cancelled_at IS NULL OR erased_at IS NULL)
);
-- One archive running at a time for an organisation.
CREATE UNIQUE INDEX IF NOT EXISTS hub_archive_running ON hub_archive (organization_id) WHERE cancelled_at IS NULL AND erased_at IS NULL;
-- The export the hub prepares before archiving: asked by a manager, not by the presidency.
ALTER TABLE club_export ADD COLUMN IF NOT EXISTS for_archive boolean NOT NULL DEFAULT false;
ALTER TABLE mail_job DROP CONSTRAINT IF EXISTS mail_job_resource_type_check;
ALTER TABLE mail_job ADD CONSTRAINT mail_job_resource_type_check CHECK (resource_type IN ('auth','invitation','membership','team','family','registration','document','calendar','attendance','dues','training','match','license','newsletter','event_mail','funding','digest','automation','tax','open_event','account','announcement','organization'));
