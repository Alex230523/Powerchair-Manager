# Sport Easy, étape 3 : le tableau des joueurs et « Mes statistiques »

Troisième étape de `docs/SPORT-EASY.md`, faite en premier après la validation d'Alex du 10/12/2026.

- **Tableau des joueurs** en tête de Statistiques : joués, victoires, nuls, défaites, buts, passes, minutes, cartons jaunes et rouges, forme sur les cinq derniers matchs. Export CSV et Excel comme les autres cartes.
- **Pastilles** pour classer (Tous, Buts, Passes, Minutes, Cartons) à la place d'un menu déroulant.
- **Légende** sous le tableau pour chaque sigle ; **colonne des noms figée** sur téléphone.
- **Mes statistiques** (menu « Mon espace ») : le joueur voit ses propres chiffres, le parent ceux de ses enfants ; bilan, forme, chiffres par compétition, derniers matchs.

Fichiers : `src/domains/statistics/game-math.ts` (`playerLines`, `playerTable`), `game.ts`, `mine.ts` (`myStatistics`), `src/app/api/statistics/mine/route.ts`, `src/app/[locale]/statistics/mine/page.tsx`, `src/components/player-stats-table.tsx`, `player-stats-copy.ts`, `my-statistics.tsx`, `statistics-game.tsx`, `menu.ts`, `pages.css`.

Tests : `tests/sport-easy-3.test.ts`, `tests/integration/wave16-game.integration.ts` (tableau, chacun ne voit que ses chiffres), `tests/e2e/statistics-game.spec.ts` (pastilles, légende, colonne figée, page « Mes statistiques », axe).
