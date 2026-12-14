# Vitesse de navigation, étape 8 : documents et tâches

Étape 8 de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran.

- **Documents** : les détails de chaque document (signatures, versions, historique, partages, tâches ouvertes) se lisent pour toute la page en une requête par sorte, au lieu de six requêtes par document. 45 → 30 requêtes pour la page de démonstration, et le nombre ne grandit plus avec les documents.
- **Tâches** : les tâches automatiques déjà créées sont reconnues en une lecture ; seules les manquantes sont insérées. 54 → 44 requêtes à chaque ouverture de l'écran Tâches.

Réponses identiques avant et après pour le président, un coach et un parent.

Tests : `documents.integration.ts` (même nombre de requêtes avec 1 et 5 documents), `todo-sources-dropout.integration.ts` (aucun INSERT à la seconde synchronisation).
