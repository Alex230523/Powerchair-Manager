-- Finances aux normes ASBL, étape 4 : l'export pour le comptable en partie double.
--
-- Chaque catégorie du livre (par sens) et chaque trésorerie (banque, caisse,
-- autre) correspond à un compte du plan comptable minimum normalisé des
-- associations. PCM propose des comptes (src/domains/accounts/pcmn.ts) ; une
-- ligne ici est le choix du club ou de son comptable, qui l'emporte.
CREATE TABLE IF NOT EXISTS pcmn_mapping (
  organization_id uuid NOT NULL REFERENCES organization(id) ON DELETE CASCADE,
  -- « in:dues », « out:venue », « treasury:bank » : la liste vit dans le code.
  key text NOT NULL CHECK (key ~ '^(in|out):[a-z]+$' OR key IN ('treasury:bank', 'treasury:cash', 'treasury:other')),
  account text NOT NULL CHECK (account ~ '^[0-9]{3,10}$'),
  updated_by text NOT NULL REFERENCES "user"(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, key)
);
