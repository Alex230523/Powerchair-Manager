-- Plusieurs handisports, étape 5 (docs/MULTI-SPORT.md §6, ticket #189).
-- « Adapté à » d'un exercice n'est plus la liste figée PF1, PF2, both : ce sont
-- les classes du sport du club, plus « both » (toutes les classes), vérifiées
-- par le serveur dans le catalogue (src/domains/sports/catalogue.ts). La base
-- ne garde que la forme d'une classe, comme player_sport_profile (0156).
ALTER TABLE exercise DROP CONSTRAINT IF EXISTS exercise_suited_check;
ALTER TABLE exercise ADD CONSTRAINT exercise_suited_check CHECK (suited ~ '^[A-Za-z0-9._]{1,20}$');
ALTER TABLE federal_exercise DROP CONSTRAINT IF EXISTS federal_exercise_suited_check;
ALTER TABLE federal_exercise ADD CONSTRAINT federal_exercise_suited_check CHECK (suited ~ '^[A-Za-z0-9._]{1,20}$');
