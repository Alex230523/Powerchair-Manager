-- Chiffrement des données de santé, étape 4 (docs/CHIFFREMENT-SANTE.md § 4.7, ticket #187).
-- Trois nouvelles sortes de lignes au journal des accès santé :
--   player_support : un membre du staff lit les besoins d'accompagnement ou la sécurité d'un joueur ;
--   health_export  : un export qui contient de la santé (droit d'accès RGPD fait par le staff) ;
--   support_masked : pendant un accès de support du hub, de la santé a été masquée.
ALTER TABLE sensitive_access_log DROP CONSTRAINT IF EXISTS sensitive_access_log_kind_check;
ALTER TABLE sensitive_access_log ADD CONSTRAINT sensitive_access_log_kind_check
  CHECK (kind IN ('player_health', 'registration_confidential', 'sensitive_document', 'offline_book', 'trip_care', 'incident_health', 'incident_care', 'national_care', 'player_support', 'health_export', 'support_masked'));
