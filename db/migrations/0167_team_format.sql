-- Plusieurs handisports, étape 8c bis (docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md §3.1 et §3.3).
-- Le format de compétition d'une équipe : au hockey, la Super League et les
-- divisions n'alignent ni le même nombre de joueurs, ni les mêmes crosses, ni
-- la même durée. Les codes vivent dans le catalogue des sports, que le service
-- vérifie ; vide = le format par défaut du sport, donc rien ne change pour les
-- équipes existantes.
ALTER TABLE team ADD COLUMN IF NOT EXISTS competition_format text CHECK (competition_format IS NULL OR competition_format ~ '^[a-z_]{2,40}$');
