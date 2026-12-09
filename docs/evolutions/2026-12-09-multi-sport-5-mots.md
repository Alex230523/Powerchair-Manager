# Plusieurs handisports, étape 5 : les mots et le terrain suivent le sport

Cinquième étape de `docs/MULTI-SPORT.md` (ticket #189). Pour un club de powerchair football, tout s'affiche comme avant (« PF1 et PF2 », « Au-dessus de 10 km/h », « règles FIPFA »), sauf une phrase d'introduction des salles, devenue neutre.

- **« Adapté à » d'un exercice** propose les classes du sport du club, plus « toutes les classes » (`exerciseSuitsOf`, `src/domains/sports/catalogue.ts`). Au powerchair : PF1, PF2, « PF1 et PF2 », comme avant. Un sport à points ou à éligibilité ne propose que « Tous les joueurs » (un exercice ne s'écrit pas pour 2,5 points), et le filtre disparaît. Le serveur vérifie la valeur selon le sport du club, ou de la fédération pour la bibliothèque fédérale. Migration `0159_exercise_suited_any_sport.sql` : la base ne garde que la forme d'une classe, comme pour la classification (0156).
- **Le terrain du tableau tactique** vient du catalogue (`court` : 28 × 15 m, but de 6 m, zone de 5 × 8 m pour le powerchair). Les dessins gardent leurs mesures en mètres. Le tracé des lignes d'un autre terrain viendra avec le sport qui en a besoin.
- **La vitesse des fauteuils dans les textes** : l'aide du champ « Vitesse maximale » et la pastille « Au-dessus de … km/h » (fiche d'un fauteuil, fiche joueur) lisent la limite et l'organisme du sport (`matchSpeedOf`). Sans limite dans le sport, ni aide ni pastille. C'est la limite des règles du sport, pas celle réglée par le club dans l'atelier : la pastille dit « hors règlement », l'atelier garde son propre contrôle.
- **Salles** : « Les salles de sport adaptées, partagées entre tous les clubs… » au lieu de « Les salles où l'on joue au powerchair football… ».

Laissé tel quel, exprès :

- Le Guide et le Lexique du powerchair football : ce sont des contenus du sport. Les montrer seulement aux clubs de ce sport fait partie de l'étape 6 (menu selon le sport).
- « Powerchair Football Manager » (factures, pages publiques) : c'est le nom de la plateforme, qui change à l'étape 9.
- « Fauteuil électrique », « batteries », « pare-chocs » : justes pour le hockey en fauteuil électrique, premier sport suivant. Ils deviendront des mots par sport avec le premier sport en fauteuil manuel.

Tests : `tests/sports-catalogue.test.ts` (« PF1 et PF2 » dans les trois langues, terrain et vitesse du powerchair inchangés) ; `tests/wave16-exercises.test.ts` (forme seulement) ; en intégration, `wave16-exercises` refuse « PF3 » et « 2.5 » pour un club de powerchair et accepte « PF2 ».
