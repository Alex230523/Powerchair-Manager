-- Hub de la plateforme, étape 3 (docs/HUB-PLATEFORME.md, ticket #185) :
-- le carnet de contacts, prospects et partenaires DE LA PLATEFORME.
-- Tables à elle, jamais celles d'un club (contact, contact_organization) :
-- le carnet d'un club appartient au club et n'est jamais copié ici.

CREATE TABLE IF NOT EXISTS hub_contact (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- client : une organisation de la plateforme ; prospect : à convaincre ; other : presse, centres, classificateurs...
  category text NOT NULL CHECK (category IN ('client', 'prospect', 'other')),
  kind text NOT NULL CHECK (kind IN ('organization', 'person')),
  -- Une personne peut appartenir à une fiche d'organisation du carnet.
  parent_id uuid REFERENCES hub_contact(id) ON DELETE CASCADE,
  -- La fiche d'un client suit son organisation ; une seule fiche par organisation.
  organization_id uuid UNIQUE REFERENCES organization(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 160),
  org_type text NOT NULL DEFAULT '' CHECK (length(org_type) <= 60),
  role text NOT NULL DEFAULT '' CHECK (length(role) <= 80),
  sports text NOT NULL DEFAULT '' CHECK (length(sports) <= 200),
  country_code text NOT NULL DEFAULT '' CHECK (country_code ~ '^([A-Z]{2}|INT)?$'),
  region text NOT NULL DEFAULT '' CHECK (length(region) <= 80),
  disabilities text[] NOT NULL DEFAULT '{}' CHECK (disabilities <@ ARRAY['cognitive','mental','motor','psychic','sensory','cardiac','chronic','multiple','polyhandicap']::text[]),
  website text NOT NULL DEFAULT '' CHECK (length(website) <= 200 AND (website = '' OR website ~* '^https?://')),
  email text NOT NULL DEFAULT '' CHECK (length(email) <= 254),
  phone text NOT NULL DEFAULT '' CHECK (length(phone) <= 40),
  status text NOT NULL DEFAULT 'to_contact' CHECK (status IN ('to_contact', 'contacted', 'talking', 'trial', 'client', 'lost')),
  next_action text NOT NULL DEFAULT '' CHECK (length(next_action) <= 200),
  next_action_on date,
  -- RGPD : pourquoi la plateforme garde ce contact, et s'il accepte d'être contacté.
  legal_basis text NOT NULL DEFAULT 'legitimate_interest' CHECK (legal_basis IN ('legitimate_interest', 'consent')),
  contact_ok boolean NOT NULL DEFAULT true,
  source text NOT NULL DEFAULT '' CHECK (length(source) <= 200),
  to_verify text NOT NULL DEFAULT '' CHECK (length(to_verify) <= 200),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 2000),
  last_exchange_at timestamptz,
  created_by text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind = 'organization' OR parent_id IS NULL OR parent_id <> id),
  CHECK (organization_id IS NULL OR kind = 'organization')
);
CREATE INDEX IF NOT EXISTS hub_contact_category ON hub_contact(category, lower(name));
CREATE INDEX IF NOT EXISTS hub_contact_parent ON hub_contact(parent_id) WHERE parent_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS hub_contact_next ON hub_contact(next_action_on) WHERE next_action_on IS NOT NULL;

CREATE TABLE IF NOT EXISTS hub_exchange (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contact_id uuid NOT NULL REFERENCES hub_contact(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('call', 'email', 'meeting', 'note')),
  happened_on date NOT NULL DEFAULT CURRENT_DATE,
  summary text NOT NULL CHECK (length(summary) BETWEEN 1 AND 2000),
  operator_id text REFERENCES "user"(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hub_exchange_contact ON hub_exchange(contact_id, happened_on DESC);

-- Les prestataires de la plateforme : ce qu'ils font, combien, jusqu'à quand, et s'ils touchent aux données.
CREATE TABLE IF NOT EXISTS hub_partner (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE CHECK (length(name) BETWEEN 1 AND 120),
  service text NOT NULL DEFAULT '' CHECK (length(service) <= 200),
  cost_cents integer CHECK (cost_cents IS NULL OR cost_cents >= 0),
  period text NOT NULL DEFAULT 'free' CHECK (period IN ('free', 'month', 'year', 'usage', 'once')),
  contract_until date,
  notice_days integer NOT NULL DEFAULT 30 CHECK (notice_days BETWEEN 0 AND 365),
  touches_data boolean NOT NULL DEFAULT false,
  data_note text NOT NULL DEFAULT '' CHECK (length(data_note) <= 500),
  website text NOT NULL DEFAULT '' CHECK (length(website) <= 200 AND (website = '' OR website ~* '^https?://')),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 2000),
  ended_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Les prestataires de docs/PRODUCTION.md, tous sous-traitants au sens du RGPD.
INSERT INTO hub_partner(name, service, period, touches_data, data_note, website) VALUES
  ('Vercel', 'Hébergement de l''application (offre Hobby)', 'free', true, 'Exécute l''application : toutes les données y transitent. Fonctions à Francfort.', 'https://vercel.com'),
  ('Neon', 'Base PostgreSQL (offre Free, Francfort)', 'free', true, 'Stocke toutes les données de la plateforme.', 'https://neon.tech'),
  ('Brevo', 'Envoi des e-mails (offre gratuite, SMTP)', 'free', true, 'Reçoit l''adresse et le contenu de chaque e-mail envoyé.', 'https://www.brevo.com'),
  ('Mollie', 'Paiement en ligne des factures de la plateforme', 'usage', true, 'Reçoit le montant, la référence et l''identité du payeur.', 'https://www.mollie.com'),
  ('Anthropic', 'Assistant Claude de la console', 'usage', true, 'Reçoit les questions et les chiffres envoyés à l''assistant, sans donnée de santé.', 'https://www.anthropic.com')
ON CONFLICT (name) DO NOTHING;

-- Les prospects publics : des ORGANISATIONS, jamais un nom de personne (docs/HUB-PLATEFORME.md,
-- « Ce que le carnet contient dès le premier jour », et docs/prospects/organisations-handisport.csv).
INSERT INTO hub_contact(category, kind, name, org_type, sports, country_code, region, website, status, source, to_verify)
SELECT 'prospect', 'organization', v.name, v.org_type, v.sports, v.country, v.region, v.website, 'to_contact', v.source, v.to_verify
  FROM (VALUES
    ('Sportéa (anciennement FéMA)', 'Fédération', 'Sport adapté multisport, dont foot-fauteuil et boccia', 'BE', 'Wallonie-Bruxelles', 'https://www.sportea.be', 'sportea.be, EPFA (06/12/2026)', ''),
    ('Ligue Handisport Francophone (LHF)', 'Fédération', 'Multisport handisport', 'BE', 'Wallonie-Bruxelles', 'https://www.handisport.be', 'handisport.be (06/12/2026)', ''),
    ('G-sport Vlaanderen (ancien Parantee-Psylos)', 'Fédération', 'Multisport, dont powerchair hockey et boccia', 'BE', 'Flandre', 'https://www.gsportvlaanderen.be', 'gsportvlaanderen.be (06/12/2026)', 'Lien avec Parantee-Psylos'),
    ('BelgiumPowerChairFootball', 'Association', 'Powerchair football', 'BE', 'Bruxelles', '', 'busibee.be (ASBL créée le 04/10/2023)', 'Site web'),
    ('APHC (Antwerp Powerchair Hockey Collective)', 'Club', 'Powerchair hockey', 'BE', 'Anvers', 'https://www.aphcollective.be', 'G-sport Vlaanderen (2v2 Antwerp Cup 2025)', ''),
    ('Spinnaker Sport', 'Club', 'Hockey (type non vérifié)', 'BE', '', 'https://www.spinnaker-sport.be/hockey', 'Recherche web (06/12/2026)', 'Sport exact'),
    ('Hockey Together', 'Association', 'Para-hockey (déficience intellectuelle)', 'BE', 'Wallonie-Bruxelles', '', 'handisport.be/sport/para-hockey', 'Site web'),
    ('Association Wallonie-Bruxelles de Basketball (AWBB)', 'Fédération partenaire', 'Basket fauteuil (avec la LHF)', 'BE', 'Wallonie-Bruxelles', 'https://www.awbb.be', 'handisport.be', 'Rôle exact'),
    ('Hockey Wallonie-Bruxelles', 'Fédération partenaire', 'Para-hockey', 'BE', 'Wallonie-Bruxelles', '', 'handisport.be/sport/para-hockey', 'Site web'),
    ('Fédération Volley Wallonie-Bruxelles', 'Fédération partenaire', 'Volley assis', 'BE', 'Wallonie-Bruxelles', '', 'handisport.be/sport/volley-assis', 'Site web et rôle'),
    ('ACFF (Association des Clubs Francophones de Football)', 'Fédération partenaire', 'Cécifoot', 'BE', 'Wallonie-Bruxelles', '', 'handisport.be/sport/cecifoot', 'Rôle exact'),
    ('Fédération Française Handisport', 'Fédération', 'Multisport, dont foot fauteuil électrique', 'FR', '', 'https://www.handisport.org', 'handisport.org, EPFA', ''),
    ('The Wheelchair Football Association', 'Fédération', 'Powerchair football', 'GB', 'Angleterre', 'https://thewfa.org.uk', 'EPFA', ''),
    ('Scottish Powerchair Football Association', 'Fédération', 'Powerchair football', 'GB', 'Écosse', 'https://thespfa.org', 'EPFA', ''),
    ('Association of Irish Powerchair Football', 'Fédération', 'Powerchair football', 'IE', '', 'https://aipf.ie', 'EPFA', ''),
    ('Irish Football Association', 'Fédération', 'Powerchair football', 'GB', 'Irlande du Nord', 'https://www.irishfa.com', 'EPFA', ''),
    ('Powerchair Football Germany', 'Fédération', 'Powerchair football', 'DE', '', 'https://e-rolli-fussball.de', 'EPFA', ''),
    ('E-Rolli Fußball Österreich', 'Fédération', 'Powerchair football', 'AT', '', 'https://erolifussball.at', 'EPFA', ''),
    ('Swiss Powerchair Football Association', 'Fédération', 'Powerchair football', 'CH', '', '', 'EPFA', 'Site web'),
    ('Powerchair Football Denmark', 'Fédération', 'Powerchair football', 'DK', '', '', 'EPFA', 'Site web'),
    ('Suomen Palloliitto', 'Fédération', 'Powerchair football', 'FI', '', '', 'EPFA', 'Site web'),
    ('Asociación de Clubes Powerchair Football España', 'Fédération', 'Powerchair football', 'ES', '', 'https://acpfe.es', 'EPFA', ''),
    ('Federazione Italiana Paralimpica Powerchair Sport', 'Fédération', 'Powerchair football', 'IT', '', 'https://fipps.it', 'EPFA', ''),
    ('FIPFA', 'Fédération internationale', 'Powerchair football', 'INT', '', 'https://fipfa.org', 'handisport.be/sport/foot-fauteuil', ''),
    ('IWAS Powerchair Hockey (IPCH)', 'Fédération internationale', 'Powerchair hockey', 'INT', '', 'https://powerchairhockey.org', 'powerchairhockey.org', ''),
    ('IWBF', 'Fédération internationale', 'Basket fauteuil', 'INT', '', 'https://iwbf.org', 'iwbf.org', ''),
    ('World Boccia', 'Fédération internationale', 'Boccia', 'INT', '', '', 'handisport.be/sport/boccia', 'Site web'),
    ('IBSA', 'Fédération internationale', 'Goalball et cécifoot', 'INT', '', '', 'handisport.be/sport/goalball', 'Site web'),
    ('IHF (handball fauteuil)', 'Fédération internationale', 'Handball fauteuil', 'INT', '', 'https://www.ihf.info', 'ihf.info', '')
  ) AS v(name, org_type, sports, country, region, website, source, to_verify)
 WHERE NOT EXISTS (SELECT 1 FROM hub_contact h WHERE lower(h.name) = lower(v.name));
