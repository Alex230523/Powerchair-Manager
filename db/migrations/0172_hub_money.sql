-- Hub, step 8 (09/12/2026): « Argent » (docs/HUB-PLATEFORME.md §3).
-- 1. Who took a discount code: the organisation, the person, the way (the
--    club itself, the hub, the request of a club without a federation), the day.
CREATE TABLE IF NOT EXISTS billing_discount_use (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  discount_id uuid NOT NULL REFERENCES billing_discount(id),
  organization_id uuid NOT NULL REFERENCES organization(id),
  subscription_id uuid REFERENCES billing_subscription(id),
  used_by text REFERENCES "user"(id),
  via text NOT NULL CHECK (via IN ('club', 'hub', 'request', 'before')),
  used_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS billing_discount_use_code ON billing_discount_use(discount_id, used_at DESC);
-- The codes taken before this step: the organisation is known, not the person.
INSERT INTO billing_discount_use(discount_id, organization_id, subscription_id, via, used_at)
SELECT s.discount_id, s.organization_id, s.id, 'before', s.created_at FROM billing_subscription s
 WHERE s.discount_id IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM billing_discount_use u WHERE u.subscription_id = s.id AND u.discount_id = s.discount_id);

-- 2. The solidarity rate: a percentage taken off an organisation's invoices
--    (100 % = free), with its reason and its end. One running at a time.
CREATE TABLE IF NOT EXISTS billing_solidarity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  percent integer NOT NULL CHECK (percent BETWEEN 10 AND 100),
  reason text NOT NULL CHECK (length(trim(reason)) BETWEEN 5 AND 500),
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  stopped_at timestamptz,
  stopped_by text REFERENCES "user"(id),
  CHECK (ends_on >= starts_on),
  CHECK ((stopped_at IS NULL) = (stopped_by IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS billing_solidarity_running ON billing_solidarity(organization_id) WHERE stopped_at IS NULL;
ALTER TABLE billing_invoice ADD COLUMN IF NOT EXISTS solidarity_cents integer NOT NULL DEFAULT 0 CHECK (solidarity_cents >= 0);
