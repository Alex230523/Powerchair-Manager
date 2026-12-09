-- Plusieurs handisports, étape 8c (docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md §3.1 et §3.3).
-- Au hockey, un joueur tient une crosse à main ou une crosse en T : le nombre
-- de crosses à main sur le terrain est limité, et un but en T vaut 2 points.
-- Vide pour un sport sans crosse (powerchair football) ou tant que le club ne l'a pas dit.
ALTER TABLE player_sport_profile ADD COLUMN IF NOT EXISTS stick text CHECK (stick IN ('hand', 't_stick'));
