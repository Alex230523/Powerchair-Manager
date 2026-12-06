-- Plusieurs handisports, étape 3 (docs/MULTI-SPORT.md §5.4, ticket #189).
-- Les événements du suivi en direct ne sont plus une liste figée au powerchair
-- (but, corner…) : chaque sport a les siens dans le catalogue
-- (src/domains/sports/catalogue.ts), vérifiés par le serveur selon le sport du
-- club. La base ne garde que la forme d'un code. La seconde règle (les
-- événements d'équipe sans joueur) ne change pas.
ALTER TABLE match_live_event DROP CONSTRAINT IF EXISTS match_live_event_kind_check;
ALTER TABLE match_live_event ADD CONSTRAINT match_live_event_kind_check CHECK (kind ~ '^[a-z][a-z_]{1,29}$');
