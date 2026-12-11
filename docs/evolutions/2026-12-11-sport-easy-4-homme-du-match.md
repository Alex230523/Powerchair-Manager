# Sport Easy, étape 4 : l'homme du match et les notes du coach

Troisième étape réalisée de `docs/SPORT-EASY.md`.

- **Vote** : sur un match joué, chaque joueur aligné (ou son parent) choisit un coéquipier dans la page du match. Ouvert trois jours après le coup d'envoi, modifiable jusque-là. Le staff voit le décompte tout de suite, les joueurs à la clôture.
- **Notes** : le coach note chaque joueur aligné de 1 à 10 dans l'étape « Après ». Un joueur ne voit que sa note.
- **Statistiques** : colonnes HM, Note, N+ et N- dans le tableau des joueurs, pastille « Homme du match » ; élections et note moyenne dans « Mes statistiques ».

Migration : `0178_match_vote_rating.sql` (table `match_vote`, colonne `match_player.rating`).

Fichiers : `src/domains/competitions/match-vote.ts`, `src/app/api/matches/vote/route.ts`, `src/components/match-vote.tsx`, `match-vote-copy.ts`, `match-journey.tsx`, `player-stats-table.tsx`, `player-stats-copy.ts`, `my-statistics.tsx`, `src/domains/statistics/game.ts`, `game-math.ts`, `mine.ts`.

Tests : `tests/sport-easy-4.test.ts`, `tests/integration/wave16-game.integration.ts` (vote, refus, notes, clôture, statistiques), `tests/e2e/match-journey.spec.ts` (notes, axe), `tests/e2e/statistics-game.spec.ts`.
