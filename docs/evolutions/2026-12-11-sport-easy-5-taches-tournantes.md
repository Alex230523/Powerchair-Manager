# Sport Easy, étape 5 : les tâches tournantes

Quatrième étape réalisée de `docs/SPORT-EASY.md`.

- **Tâches tournantes** : dans Tâches, un bloc permet à qui planifie de créer un modèle (goûter, lessive des maillots, transport) pour une équipe, avec les personnes qui se relaient. Chaque événement à venir de l'équipe reçoit sa tâche, confiée à tour de rôle.
- **Tout reste centralisé** : les tours sont des tâches ordinaires de la catégorie « Événements », liées à l'événement, visibles dans la to-do, sur la fiche de l'événement et dans les notifications.
- **Équité** : le tour va à qui l'a eu le moins souvent, puis le moins récemment ; une personne absente est sautée.
- **Qui a fait quoi** : par modèle, un tableau des tours reçus, faits et du dernier tour de chacun (les présences « par tâche » de Sport Easy).

Migration : `0180_task_rotation.sql` (table `task_rotation`).

Fichiers : `src/domains/tasks/rotation.ts`, `rotation-kinds.ts`, `service.ts`, `src/app/api/tasks/rotations/route.ts`, `src/components/task-rotations.tsx`, `task-rotations-copy.ts`, `tasks.tsx`.

Tests : `tests/sport-easy-5.test.ts`, `tests/integration/calendar.integration.ts` (répartition, absents, pas de doublon), `tests/e2e/task-rotations.spec.ts` (création, tableau, axe, téléphone), `tests/access-matrix.ts`.
