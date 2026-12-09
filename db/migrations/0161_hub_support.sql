-- 09/12/2026 (hub, step 5): support and accounts (docs/HUB-PLATEFORME.md §4).
--
-- 1. A support access is read only unless the operator asked to write, with a
--    second reason. The accesses opened before this step could write: they
--    keep saying so, the journal stays true.
ALTER TABLE platform_borrow ADD COLUMN IF NOT EXISTS write boolean NOT NULL DEFAULT false;
ALTER TABLE platform_borrow ADD COLUMN IF NOT EXISTS write_reason text NOT NULL DEFAULT '' CHECK (length(write_reason) <= 500);
-- What was done during the access (counts by kind of action), kept with it once it ends.
ALTER TABLE platform_borrow ADD COLUMN IF NOT EXISTS summary jsonb;
UPDATE platform_borrow SET write = true WHERE NOT write AND write_reason = '' AND started_at < now();
ALTER TABLE platform_borrow DROP CONSTRAINT IF EXISTS platform_borrow_write_reason;
ALTER TABLE platform_borrow ADD CONSTRAINT platform_borrow_write_reason CHECK (NOT write OR write_reason = '' OR length(trim(write_reason)) >= 5);
-- 2. The person whose account the platform deactivates or reactivates is told
--    by mail: a mail of its own kind, outside every organisation.
ALTER TABLE mail_job DROP CONSTRAINT IF EXISTS mail_job_resource_type_check;
ALTER TABLE mail_job ADD CONSTRAINT mail_job_resource_type_check CHECK (resource_type IN ('auth','invitation','membership','team','family','registration','document','calendar','attendance','dues','training','match','license','newsletter','event_mail','funding','digest','automation','tax','open_event','account'));
