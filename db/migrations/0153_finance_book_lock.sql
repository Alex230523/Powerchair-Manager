-- Finances aux normes ASBL, étape 1 (docs/finances/CONFORMITE-ASBL.md).
-- Le livre des recettes et dépenses d'une ASBL tenu sur ordinateur doit
-- garantir la continuité, la régularité et l'irréversibilité des écritures
-- (AR du 21 octobre 2018, art. 4 et 6). D'où trois règles, posées dans la
-- base pour qu'aucun module (cotisations, banque, subsides, annulation…) ne
-- puisse les contourner :
--  1. chaque opération reçoit un numéro de pièce continu, jamais réutilisé ;
--  2. une opération ne se supprime jamais physiquement ;
--  3. une période clôturée (ou un exercice approuvé par l'AG) ne change plus :
--     ni ajout daté dedans, ni modification, ni annulation, ni retrait de pièce.

ALTER TABLE finance_transaction ADD COLUMN IF NOT EXISTS entry_no integer;

CREATE TABLE IF NOT EXISTS finance_counter (
 organization_id uuid PRIMARY KEY REFERENCES organization(id),
 last_no integer NOT NULL CHECK(last_no >= 0)
);

-- Numéros des opérations déjà saisies : dans l'ordre de leur saisie.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM finance_transaction WHERE entry_no IS NULL) THEN
    UPDATE finance_transaction t SET entry_no = n.no + COALESCE((SELECT last_no FROM finance_counter c WHERE c.organization_id = t.organization_id), 0)
      FROM (SELECT id, row_number() OVER (PARTITION BY organization_id ORDER BY created_at, id) AS no FROM finance_transaction WHERE entry_no IS NULL) n
     WHERE n.id = t.id;
    INSERT INTO finance_counter(organization_id, last_no)
      SELECT organization_id, max(entry_no) FROM finance_transaction GROUP BY organization_id
      ON CONFLICT (organization_id) DO UPDATE SET last_no = EXCLUDED.last_no;
  END IF;
END $$;
ALTER TABLE finance_transaction ALTER COLUMN entry_no SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS finance_transaction_entry_no ON finance_transaction(organization_id, entry_no);

-- Clôture : tout ce qui est daté jusqu'à ce jour inclus est figé.
ALTER TABLE organization ADD COLUMN IF NOT EXISTS finance_locked_until date;

CREATE TABLE IF NOT EXISTS finance_lock_event (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 organization_id uuid NOT NULL REFERENCES organization(id),
 action text NOT NULL CHECK(action IN ('close','reopen')),
 previous_until date,
 locked_until date,
 reason text NOT NULL DEFAULT '' CHECK(length(reason) <= 500),
 created_by text NOT NULL REFERENCES "user"(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(action = 'close' OR length(trim(reason)) >= 10)
);
CREATE INDEX IF NOT EXISTS finance_lock_event_org ON finance_lock_event(organization_id, created_at DESC);

-- Vrai si le jour donné est figé pour ce club : clôturé, ou dans un exercice
-- dont les comptes sont approuvés par l'AG ou déposés (version en cours).
CREATE OR REPLACE FUNCTION finance_day_closed(org uuid, d date) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (SELECT 1 FROM organization o WHERE o.id = org AND o.finance_locked_until IS NOT NULL AND d <= o.finance_locked_until)
      OR EXISTS (SELECT 1 FROM annual_accounts a WHERE a.organization_id = org AND a.superseded_at IS NULL
                   AND a.status IN ('approved', 'filed') AND d BETWEEN a.year_start AND a.year_end)
$$;

CREATE OR REPLACE FUNCTION finance_transaction_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'FINANCE_NO_DELETE' USING ERRCODE = 'P0001';
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF finance_day_closed(NEW.organization_id, NEW.occurred_on) THEN
      RAISE EXCEPTION 'FINANCE_PERIOD_CLOSED' USING ERRCODE = 'P0001';
    END IF;
    INSERT INTO finance_counter(organization_id, last_no) VALUES (NEW.organization_id, 1)
      ON CONFLICT (organization_id) DO UPDATE SET last_no = finance_counter.last_no + 1
      RETURNING last_no INTO NEW.entry_no;
    RETURN NEW;
  END IF;
  IF NEW.entry_no IS DISTINCT FROM OLD.entry_no OR NEW.organization_id IS DISTINCT FROM OLD.organization_id THEN
    RAISE EXCEPTION 'FINANCE_ENTRY_FIXED' USING ERRCODE = 'P0001';
  END IF;
  -- Les liens d'analyse (équipe, déplacement, fonds affecté, créance) peuvent
  -- encore se ranger ; ce qui figure au livre, non.
  IF (NEW.occurred_on, NEW.label, NEW.direction, NEW.category, NEW.amount_cents, NEW.method, NEW.counterparty, NEW.reference, NEW.cancelled_at, NEW.deleted_at)
     IS DISTINCT FROM
     (OLD.occurred_on, OLD.label, OLD.direction, OLD.category, OLD.amount_cents, OLD.method, OLD.counterparty, OLD.reference, OLD.cancelled_at, OLD.deleted_at)
     AND (finance_day_closed(OLD.organization_id, OLD.occurred_on) OR finance_day_closed(NEW.organization_id, NEW.occurred_on)) THEN
    RAISE EXCEPTION 'FINANCE_PERIOD_CLOSED' USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS finance_transaction_guard ON finance_transaction;
CREATE TRIGGER finance_transaction_guard BEFORE INSERT OR UPDATE OR DELETE ON finance_transaction
  FOR EACH ROW EXECUTE FUNCTION finance_transaction_guard();

-- Une pièce justificative se conserve sept ans : une fois la période close,
-- elle ne se retire plus (on peut toujours en ajouter une).
CREATE OR REPLACE FUNCTION finance_receipt_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR (NEW.removed_at IS DISTINCT FROM OLD.removed_at) OR (NEW.content IS DISTINCT FROM OLD.content) THEN
    IF EXISTS (SELECT 1 FROM finance_transaction t WHERE t.id = OLD.transaction_id AND finance_day_closed(t.organization_id, t.occurred_on)) THEN
      RAISE EXCEPTION 'FINANCE_PERIOD_CLOSED' USING ERRCODE = 'P0001';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS finance_receipt_guard ON finance_receipt;
CREATE TRIGGER finance_receipt_guard BEFORE UPDATE OR DELETE ON finance_receipt
  FOR EACH ROW EXECUTE FUNCTION finance_receipt_guard();
