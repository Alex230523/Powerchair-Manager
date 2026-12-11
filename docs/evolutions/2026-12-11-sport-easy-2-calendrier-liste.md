# Sport Easy, étape 2 : le calendrier en liste, « À venir » puis « Terminés »

Deuxième étape réalisée de `docs/SPORT-EASY.md`.

- **Deux blocs** dans la vue Liste : « À venir » d'abord, dans l'ordre ; « Terminés » ensuite, le plus récent en haut. Chacun a son bouton pour charger la suite.
- **Match** : la compétition s'affiche sur la ligne, et le résultat (« Victoire 3-1 ») dès que le score est enregistré.
- **Réponses** : présents, absents et sans réponse en trois chiffres avec une icône.

Fichiers : `src/components/calendar-board.tsx` (`EventList`, `Days`, `Answers`), `calendar.tsx` (chargement en deux parties), `calendar-planner-copy.ts`, `src/domains/calendar/service.ts` et `schema.ts` (`part`, matchs de la période), `src/app/pages.css`.

Tests : `tests/integration/calendar.integration.ts` (compétition et score, ordre des deux parties), `tests/e2e/calendar.spec.ts` (« À venir », « Terminés », résultat, axe).
