-- Plusieurs handisports, étape 6 (docs/MULTI-SPORT.md §5.1, §5.1 bis, §7 bis ; ticket #189).
-- 1. La demande « Créer mon club » garde le sport choisi, repris à la création du club.
ALTER TABLE club_request ADD COLUMN IF NOT EXISTS sport text NOT NULL DEFAULT 'powerchair_football' CHECK (sport ~ '^[a-z][a-z_]{1,39}$');
-- 2. Les options « reprises du powerchair » qu'un club a activées (règle du doute) :
--    des clés du catalogue, vérifiées par le serveur selon le sport du club.
ALTER TABLE organization ADD COLUMN IF NOT EXISTS sport_options text[] NOT NULL DEFAULT '{}';
-- 3. « Demander une adaptation » arrive au support du hub sous sa propre catégorie.
ALTER TABLE support_ticket DROP CONSTRAINT IF EXISTS support_ticket_category_check;
ALTER TABLE support_ticket ADD CONSTRAINT support_ticket_category_check CHECK (category IN ('question', 'billing', 'bug', 'data', 'other', 'sport'));
