-- Plusieurs handisports, étape 8c ter (docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md §3.4).
-- Au hockey, la discipline compte des points de pénalité (jaune 1, rouge
-- directe 2) et suspend un match chaque fois que le total atteint un nombre
-- impair à partir de 3 : une sanction de cette cause s'appelle 'points'.
ALTER TABLE discipline_sanction DROP CONSTRAINT IF EXISTS discipline_sanction_cause_check;
ALTER TABLE discipline_sanction ADD CONSTRAINT discipline_sanction_cause_check CHECK (cause IN ('yellows', 'red', 'manual', 'points'));
