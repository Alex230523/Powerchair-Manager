-- 02/12/2026: the SYLAS contract. SYLAS, the personal management system of
-- the platform's owner, reads the console's « À faire », the support tickets
-- and a few figures through a small read API (/api/sylas/v1), the contract
-- defined in the SYLAS repository (packages/contrat-sylas). SYLAS fetches;
-- the platform never pushes anything.

-- 1. The keys of SYLAS: made by an owner in the console (Opérateurs), shown
-- once, only their SHA-256 hash kept, revocable; 60 calls a minute each.
CREATE TABLE IF NOT EXISTS sylas_key (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  operator_id text NOT NULL REFERENCES "user"(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 80),
  key_hash text NOT NULL UNIQUE CHECK (key_hash ~ '^[0-9a-f]{64}$'),
  calls integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
CREATE TABLE IF NOT EXISTS sylas_key_rate (
  key_id uuid NOT NULL REFERENCES sylas_key(id) ON DELETE CASCADE,
  window_start timestamptz NOT NULL,
  count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (key_id, window_start)
);

-- 2. The tasks SYLAS reads: the console's « À faire », one row per rule and
-- organisation. Kept once settled (status done) so SYLAS, which reads only
-- what changed, learns it; never deleted. No foreign key on the organisation:
-- an organisation removed one day closes its tasks at the next reading
-- instead of blocking the removal.
CREATE TABLE IF NOT EXISTS sylas_task (
  id text PRIMARY KEY CHECK (length(id) BETWEEN 1 AND 200),
  rule text NOT NULL CHECK (length(rule) BETWEEN 2 AND 40),
  organization_id uuid NOT NULL,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 500),
  priority text NOT NULL CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  due_on date,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'done')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sylas_task_changes ON sylas_task(updated_at, id);

-- 3. A support ticket carries the time of its last change (state, priority,
-- assignment, message), set by the database on every update: SYLAS reads
-- only the tickets that changed, and never misses a reopening.
ALTER TABLE support_ticket ADD COLUMN IF NOT EXISTS updated_at timestamptz;
UPDATE support_ticket SET updated_at = greatest(created_at, last_message_at, closed_at, first_reply_at) WHERE updated_at IS NULL;
ALTER TABLE support_ticket ALTER COLUMN updated_at SET DEFAULT now();
ALTER TABLE support_ticket ALTER COLUMN updated_at SET NOT NULL;
CREATE OR REPLACE FUNCTION support_ticket_touched() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS support_ticket_touched ON support_ticket;
CREATE TRIGGER support_ticket_touched BEFORE UPDATE ON support_ticket FOR EACH ROW
  WHEN (OLD.* IS DISTINCT FROM NEW.*) EXECUTE FUNCTION support_ticket_touched();
CREATE INDEX IF NOT EXISTS support_ticket_changes ON support_ticket(updated_at, id);
