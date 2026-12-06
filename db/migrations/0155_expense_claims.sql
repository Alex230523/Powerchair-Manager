-- Finances aux normes ASBL, étape 2 : les notes de frais des volontaires et
-- leur remboursement groupé par un fichier SEPA (pain.001).
--
-- Un volontaire dépose une dépense avancée pour le club, avec sa pièce. Un
-- responsable de l'argent la valide, jamais le demandeur lui-même (quatre
-- yeux, vérifié ici et pas seulement dans le service). Les notes validées
-- partent par lots : un fichier à importer dans la banque, puis « payé »,
-- et chaque note devient une dépense au livre, avec sa pièce.

-- Au-delà de ce montant, seule la présidence décide (200 € par défaut).
ALTER TABLE organization ADD COLUMN IF NOT EXISTS expense_threshold_cents integer NOT NULL DEFAULT 20000
  CHECK (expense_threshold_cents BETWEEN 0 AND 10000000);

CREATE TABLE IF NOT EXISTS expense_batch (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  bank_account_id uuid NOT NULL,
  message_id text NOT NULL UNIQUE CHECK (message_id ~ '^[A-Za-z0-9-]{1,35}$'),
  execution_date date NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paid', 'cancelled')),
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  paid_on date,
  paid_by text REFERENCES "user"(id),
  closed_at timestamptz,
  UNIQUE (id, organization_id),
  FOREIGN KEY (bank_account_id, organization_id) REFERENCES bank_account(id, organization_id),
  CHECK ((status = 'paid') = (paid_on IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS expense_batch_org ON expense_batch(organization_id, created_at DESC);

CREATE TABLE IF NOT EXISTS expense_claim (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  claimant_id text NOT NULL REFERENCES "user"(id),
  spent_on date NOT NULL,
  label text NOT NULL CHECK (length(trim(label)) BETWEEN 2 AND 160),
  category text NOT NULL CHECK (category IN ('event', 'equipment', 'venue', 'travel', 'competition', 'insurance', 'other')),
  amount_cents integer NOT NULL CHECK (amount_cents BETWEEN 1 AND 10000000),
  payee_name text NOT NULL CHECK (length(trim(payee_name)) BETWEEN 2 AND 70),
  payee_iban text NOT NULL CHECK (payee_iban ~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{10,30}$'),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'withdrawn', 'approved', 'rejected', 'batched', 'paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_by text REFERENCES "user"(id),
  decided_at timestamptz,
  decision_note text NOT NULL DEFAULT '' CHECK (length(decision_note) <= 500),
  batch_id uuid,
  transaction_id uuid REFERENCES finance_transaction(id),
  FOREIGN KEY (batch_id, organization_id) REFERENCES expense_batch(id, organization_id),
  -- Quatre yeux : la personne qui décide n'est jamais celle qui demande.
  CONSTRAINT expense_claim_four_eyes CHECK (decided_by IS NULL OR decided_by <> claimant_id),
  CHECK (status IN ('submitted', 'withdrawn') OR decided_by IS NOT NULL),
  CHECK (status <> 'rejected' OR length(trim(decision_note)) >= 5),
  CHECK ((status IN ('batched', 'paid')) = (batch_id IS NOT NULL)),
  CHECK ((status = 'paid') = (transaction_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS expense_claim_org ON expense_claim(organization_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS expense_claim_claimant ON expense_claim(claimant_id, created_at DESC);

-- La pièce : la loi veut une pièce pour chaque dépense ; une note sans pièce ne se dépose pas.
CREATE TABLE IF NOT EXISTS expense_claim_file (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  claim_id uuid NOT NULL REFERENCES expense_claim(id) ON DELETE CASCADE,
  filename text NOT NULL CHECK (length(trim(filename)) BETWEEN 1 AND 200),
  media_type text NOT NULL CHECK (media_type IN ('application/pdf', 'image/png', 'image/jpeg', 'image/webp')),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 5242880),
  uploaded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS expense_claim_file_claim ON expense_claim_file(claim_id);

-- Une note payée est une écriture automatique du livre, une seule par note.
ALTER TABLE finance_transaction DROP CONSTRAINT IF EXISTS finance_transaction_auto_source_check;
ALTER TABLE finance_transaction ADD CONSTRAINT finance_transaction_auto_source_check
  CHECK (auto_source IS NULL OR auto_source IN ('affiliation', 'fine', 'refereeExpense', 'transfer', 'international', 'internationalOut', 'expenseClaim'));

-- La pièce d'une note compte dans le stockage du club tant qu'elle attend ; payée, elle
-- devient la pièce de l'écriture (finance_receipt) et quitte cette table. Vue reprise de 0120.
CREATE OR REPLACE VIEW storage_file AS
SELECT d.organization_id, 'documents'::text AS category, v.id, v.filename AS name, v.size_bytes, v.uploaded_at AS created_at, 'document'::text AS origin, d.id AS ref
  FROM document_version v JOIN club_document d ON d.id = v.document_id
UNION ALL
SELECT a.organization_id, 'registrations', r.id, r.filename, r.size_bytes, r.created_at, 'registration', a.id
  FROM registration_attachment r JOIN registration_application a ON a.id = r.application_id
UNION ALL
SELECT organization_id, 'finance', id, filename, size_bytes, uploaded_at, 'receipt', transaction_id FROM finance_receipt WHERE removed_at IS NULL
UNION ALL
SELECT p.organization_id, 'funding', p.id, p.filename, p.size_bytes, p.uploaded_at, CASE WHEN t.grant_id IS NULL THEN 'partner' ELSE 'grant' END, COALESCE(t.grant_id, t.partner_id)
  FROM funding_task_proof p JOIN funding_task t ON t.id = p.task_id WHERE p.removed_at IS NULL
UNION ALL
SELECT organization_id, 'photos', organization_id, 'logo', size_bytes, updated_at, 'logo', organization_id FROM organization_logo
UNION ALL
SELECT tr.organization_id, 'photos', tr.id, t.name, tr.size_bytes, COALESCE(tr.photo_updated_at, tr.created_at), 'trophy', t.id
  FROM tournament_trophy tr JOIN tournament t ON t.id = tr.tournament_id WHERE tr.photo IS NOT NULL
UNION ALL
SELECT g.organization_id, 'photos', g.exercise_id, e.title, g.size_bytes, g.updated_at, 'exercise', e.id
  FROM exercise_diagram g JOIN exercise e ON e.id = g.exercise_id
UNION ALL
SELECT organization_id, 'photos', id, title, size_bytes, updated_at, 'award', id FROM award WHERE photo IS NOT NULL
UNION ALL
SELECT organization_id, 'other', id, signer_name, size_bytes, signed_at, 'signature', document_id FROM document_signature
UNION ALL
SELECT organization_id, 'finance', id, filename, size_bytes, uploaded_at, 'statement', id FROM bank_statement WHERE removed_at IS NULL
UNION ALL
SELECT organization_id, 'other', profile_id, copy_filename, octet_length(copy_content)::bigint, updated_at, 'licence', profile_id FROM driver_licence WHERE copy_content IS NOT NULL
UNION ALL
SELECT organization_id, 'other', id, proof_filename, octet_length(proof_content)::bigint, requested_at, 'training', profile_id FROM training_request WHERE proof_content IS NOT NULL
UNION ALL
SELECT ph.organization_id, 'photos', ph.match_id, m.opponent, octet_length(ph.content)::bigint, ph.uploaded_at, 'match_sheet', ph.match_id
  FROM match_sheet_photo ph JOIN match m ON m.id = ph.match_id
UNION ALL
SELECT t.to_organization_id, 'other', t.id, t.payment_proof_filename, octet_length(t.payment_proof)::bigint, COALESCE(t.completed_at, t.created_at), 'transfer_proof', t.id
  FROM transfer_offer t WHERE t.payment_proof IS NOT NULL
UNION ALL
SELECT organization_id, 'finance', id, filename, octet_length(content)::bigint, uploaded_at, 'expense_claim', claim_id FROM expense_claim_file;
