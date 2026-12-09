-- Finances aux normes ASBL, étape 3 : le défraiement des volontaires.
--
-- Un volontaire est défrayé soit au forfait, soit sur frais réels prouvés,
-- jamais les deux la même année civile ; seule exception, les kilomètres en
-- voiture (2 000 par an au plus) en plus du forfait. Le régime se choisit
-- par personne et par année ; sans choix, ce sont les frais réels.
-- Les montants légaux (forfait, plafonds, indemnité kilométrique) ne sont
-- pas en base : ils vivent datés et sourcés dans src/domains/legal-values.

CREATE TABLE IF NOT EXISTS volunteer_regime (
  organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES "user"(id),
  year integer NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  regime text NOT NULL CHECK (regime IN ('flat', 'actual')),
  -- Plafond annuel majoré : entraîneur, arbitre, steward… et transport de malades.
  sport boolean NOT NULL DEFAULT false,
  set_by text NOT NULL REFERENCES "user"(id),
  set_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, user_id, year)
);

-- Une note est désormais de trois sortes : des frais réels (avec pièce), un
-- forfait (des jours), ou des kilomètres (voiture ou vélo). Le montant d'un
-- forfait ou de kilomètres est calculé par PCM au tarif du jour de la dépense.
ALTER TABLE expense_claim ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'actual' CHECK (kind IN ('actual', 'flat', 'mileage'));
ALTER TABLE expense_claim ADD COLUMN IF NOT EXISTS days integer CHECK (days BETWEEN 1 AND 366);
ALTER TABLE expense_claim ADD COLUMN IF NOT EXISTS km integer CHECK (km BETWEEN 1 AND 10000);
ALTER TABLE expense_claim ADD COLUMN IF NOT EXISTS vehicle text CHECK (vehicle IN ('car', 'bike'));
-- Le tarif appliqué, gardé avec la note : un tarif corrigé plus tard ne change pas une note déposée.
ALTER TABLE expense_claim ADD COLUMN IF NOT EXISTS rate integer CHECK (rate BETWEEN 1 AND 100000000);
ALTER TABLE expense_claim DROP CONSTRAINT IF EXISTS expense_claim_kind_fields;
ALTER TABLE expense_claim ADD CONSTRAINT expense_claim_kind_fields CHECK (
  (kind = 'actual' AND days IS NULL AND km IS NULL AND vehicle IS NULL AND rate IS NULL)
  OR (kind = 'flat' AND days IS NOT NULL AND km IS NULL AND vehicle IS NULL AND rate IS NOT NULL)
  OR (kind = 'mileage' AND days IS NULL AND km IS NOT NULL AND vehicle IS NOT NULL AND rate IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS expense_claim_claimant_year ON expense_claim(organization_id, claimant_id, spent_on);
