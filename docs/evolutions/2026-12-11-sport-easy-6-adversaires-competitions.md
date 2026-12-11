# Sport Easy, étape 6 : le carnet des adversaires et les compétitions

Cinquième et dernière étape validée de `docs/SPORT-EASY.md`.

- **Plus de texte libre** : l'adversaire et la compétition d'un match sont des fiches du club. Le formulaire propose les noms connus ; un nouveau nom crée sa fiche. « fc lions » et « FC Lions » sont la même équipe.
- **Carnet des adversaires** (sous la liste des matchs) : ville, contact, notes, bilan contre chacun, dernier et prochain match. Renommer une fiche renomme ses matchs ; deux fiches pour le même club se fusionnent.
- **Compétitions** : type, nombre de matchs, bilan, dernière journée ; renommer, fusionner, archiver.
- **Journée** : un match de championnat porte sa journée, affichée « J5 » sur la ligne du match et dans le calendrier.
- **Statistiques** : bilan par compétition dans la carte « Compétitions ».

Migration : `0181_opponents_competitions.sql` (tables `club_opponent`, `club_competition`, colonnes `match.opponent_id`, `competition_id`, `matchday`, reprise des noms existants).

Fichiers : `src/domains/competitions/registry.ts`, `service.ts`, `schema.ts`, `friendly.ts`, `src/domains/tournaments/service.ts`, `src/domains/statistics/game.ts`, `src/domains/calendar/service.ts`, `src/app/api/matches/registry/route.ts`, `src/components/match-book.tsx`, `match-book-copy.ts`, `matches.tsx`, `match-cards.tsx`, `calendar-board.tsx`, `statistics-game.tsx`, `access-copy.ts`.

Tests : `tests/sport-easy-6.test.ts`, `tests/integration/wave3.integration.ts` (une fiche par nom, renommage, nom pris, fusion, archivage, autre club), `tests/e2e/match-book.spec.ts` (formulaire, carnet, axe, téléphone), `tests/access-matrix.ts`.
