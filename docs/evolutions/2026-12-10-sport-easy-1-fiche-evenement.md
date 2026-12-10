# Sport Easy, étape 1 : une fiche d'événement plus claire

Première étape de `docs/SPORT-EASY.md`, choisie par Alex le 10/12/2026.

- **Heure de rendez-vous** : nouveau champ « Heure de rendez-vous » dans le formulaire d'un événement (minutes avant le début, migration `0177_event_meet_time.sql`). Elle apparaît sur la fiche, sur la ligne de la liste et dans l'abonnement iCal. Une semaine recopiée la garde.
- **Réponses en tête** : présents, en attente, absents en grands chiffres en haut de la fiche.
- **Carte** : lien « Voir sur la carte » à côté de l'adresse sur la fiche.
- **Tâches de l'événement** : listées sur la fiche (les siennes pour un joueur, toutes pour ceux qui planifient) ; ceux qui planifient en ajoutent une et la confient à des invités.

Fichiers : `src/components/event-sheet.tsx`, `event-sheet-copy.ts`, `calendar.tsx`, `calendar-board.tsx`, `src/domains/calendar/` (schéma, service, iCal), `src/domains/tasks/service.ts` (`eventTasks`), `src/app/api/tasks/route.ts`.

Tests : `tests/integration/calendar.integration.ts` (rendez-vous, iCal, tâches visibles selon le rôle), `tests/e2e/calendar.spec.ts` (formulaire, liste, fiche, ajout d'une tâche, axe).
