-- Finances aux normes ASBL, étape 7 : les ventes groupées (gaufres,
-- calendriers, tombola). Le club achète un stock, en confie une part à une
-- équipe ou à une personne, puis enregistre les retours : des invendus
-- rendus, un versement, ou les deux. Chaque versement est une recette
-- numérotée du livre (écriture automatique, source 'groupSale'). Le reste dû
-- ne s'écrit nulle part : il se recalcule depuis les retours, ce qui permet
-- d'annuler un retour sans rien « remettre » à la main.
CREATE TABLE group_sale (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organization(id),
  name text NOT NULL CHECK (length(trim(name)) BETWEEN 2 AND 120),
  item_label text NOT NULL CHECK (length(trim(item_label)) BETWEEN 1 AND 60),
  unit_price_cents integer NOT NULL CHECK (unit_price_cents BETWEEN 1 AND 100000000),
  unit_cost_cents integer CHECK (unit_cost_cents IS NULL OR unit_cost_cents BETWEEN 0 AND 100000000),
  total_quantity integer NOT NULL CHECK (total_quantity BETWEEN 1 AND 1000000),
  supplier_name text NOT NULL DEFAULT '' CHECK (length(supplier_name) <= 160),
  supplier_invoice_cents integer CHECK (supplier_invoice_cents IS NULL OR supplier_invoice_cents BETWEEN 0 AND 1000000000),
  closed_at timestamptz,
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX group_sale_org ON group_sale(organization_id, created_at);

-- Une part du stock confiée à une équipe ou à une personne. Le nom est
-- recopié : une équipe archivée ou une personne partie reste lisible.
CREATE TABLE group_sale_allocation (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES group_sale(id) ON DELETE CASCADE,
  team_id uuid REFERENCES team(id) ON DELETE SET NULL,
  person_id uuid REFERENCES club_person(id) ON DELETE SET NULL,
  holder_name text NOT NULL CHECK (length(trim(holder_name)) BETWEEN 1 AND 160),
  quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 1000000),
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (team_id IS NULL OR person_id IS NULL)
);
CREATE INDEX group_sale_allocation_sale ON group_sale_allocation(sale_id);

-- Un retour : des invendus rendus, un versement, ou les deux. Il ne
-- s'efface pas : il s'annule, et l'annulation annule aussi sa recette.
CREATE TABLE group_sale_return (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  allocation_id uuid NOT NULL REFERENCES group_sale_allocation(id) ON DELETE CASCADE,
  returned_quantity integer NOT NULL DEFAULT 0 CHECK (returned_quantity BETWEEN 0 AND 1000000),
  paid_cents integer NOT NULL DEFAULT 0 CHECK (paid_cents BETWEEN 0 AND 1000000000),
  method text NOT NULL DEFAULT 'cash' CHECK (method IN ('cash', 'transfer')),
  occurred_on date NOT NULL,
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 300),
  transaction_id uuid REFERENCES finance_transaction(id),
  created_by text NOT NULL REFERENCES "user"(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  cancelled_by text REFERENCES "user"(id),
  CHECK (returned_quantity > 0 OR paid_cents > 0),
  CHECK ((paid_cents > 0) = (transaction_id IS NOT NULL))
);
CREATE INDEX group_sale_return_allocation ON group_sale_return(allocation_id);

ALTER TABLE finance_transaction DROP CONSTRAINT IF EXISTS finance_transaction_auto_source_check;
ALTER TABLE finance_transaction ADD CONSTRAINT finance_transaction_auto_source_check
  CHECK (auto_source IS NULL OR auto_source IN ('affiliation', 'fine', 'refereeExpense', 'transfer', 'international', 'internationalOut', 'expenseClaim', 'groupSale'));
