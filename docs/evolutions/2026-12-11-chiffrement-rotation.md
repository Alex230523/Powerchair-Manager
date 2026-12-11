# Changer la clé des données (chiffrement, étape 5)

Cette page dit ce que l'étape 5 du chiffrement des données de santé a ajouté pour changer de clé après un incident.

11/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 4.5, décision d'Alex n° 4 (rotation seulement en cas d'incident).

## Ce qui change

- Une tâche de fond `rekey` (`/api/cron/rekey`, une fois par jour) rechiffre avec la clé en
  service ce qui ne l'est pas encore. Elle s'arrête après 45 secondes et reprend au passage
  suivant ; quand tout est à jour, elle ne fait rien. Le build le fait déjà à chaque
  déploiement : la tâche termine le travail d'une grosse base.
- Hub › Santé montre une carte « Clé des données de santé » : l'empreinte de la clé en
  service et de l'ancienne, le nombre de valeurs par clé, ce qui reste à rechiffrer, le
  dernier passage de la tâche, et quand retirer l'ancienne clé. La clé elle-même ne
  s'affiche jamais.
- `npm run key:check` dit quand la rotation est finie.
- `scripts/restore-check.sh` vérifie, quand `PFM_DATA_KEY` est posée, que la copie
  restaurée se lit avec elle.
- `docs/PRODUCTION.md` § 11 décrit pas à pas comment changer la clé.

## Vérification

`npm run check`, tests d'intégration `data-key-rekey` (arrêt au délai sans écriture à
moitié, tâche planifiée), `console` (carte de la clé sans la clé) et `health-text-sealed`.
