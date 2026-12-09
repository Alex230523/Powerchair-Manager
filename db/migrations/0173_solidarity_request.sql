-- Finances aux normes ASBL, étape 6 : le tarif solidaire discret.
-- Une famille demande une aide sur une cotisation, sans justificatif ; seule
-- la présidence la lit. Le message est chiffré avec la clé des données
-- (comme la santé) et effacé à la réponse : ce qui reste, c'est la décision
-- et, si l'aide est accordée, la réduction sur la cotisation.
CREATE TABLE solidarity_request (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  receivable_id uuid NOT NULL,
  requested_by text NOT NULL REFERENCES "user"(id),
  message_sealed text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'granted', 'declined', 'withdrawn')),
  granted_cents integer CHECK (granted_cents IS NULL OR granted_cents >= 1),
  answer text NOT NULL DEFAULT '' CHECK (length(answer) <= 1000),
  answered_by text REFERENCES "user"(id),
  answered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (receivable_id, organization_id) REFERENCES dues_receivable(id, organization_id),
  CHECK ((status = 'granted') = (granted_cents IS NOT NULL)),
  CHECK (status = 'open' OR message_sealed IS NULL)
);
CREATE UNIQUE INDEX solidarity_request_one_open ON solidarity_request(receivable_id) WHERE status = 'open';
CREATE INDEX solidarity_request_org ON solidarity_request(organization_id, status, created_at);
