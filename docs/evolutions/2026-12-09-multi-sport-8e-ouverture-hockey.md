# Multi-sport, étape 8e : audit refait et hockey ouvert (09/12/2026)

Ticket #189, PR #249.

## Ce qui change pour l'utilisateur

- Un club ou une fédération qui s'inscrit peut choisir **Hockey en fauteuil
  électrique** à côté du powerchair football. Le choix apparaît dans le
  formulaire « Rejoindre / créer un club » et dans « Créer une organisation »
  du hub. Le powerchair reste proposé en premier.
- Un club existant peut passer au hockey dans Réglages › Club, tant qu'il n'a
  ni match, ni classification, ni tournoi (règle de l'étape 6).

## Pourquoi maintenant

L'audit a été refait juste avant l'ouverture (`docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md`
§0 bis). Le règlement de G-sport Vlaanderen est toujours celui du 15/09/2026 et
la page de l'IWAS n'a pas changé. Les trois garde-fous du §7 de
`docs/MULTI-SPORT.md` sont remplis : club de démonstration, tests de bout en
bout et règlement relu. Alex a choisi d'ouvrir le 09/12/2026.

## Fichiers

- `src/domains/sports/catalogue.ts` : `openForSignup: true` pour `powerchair_hockey`.
- Tests : `tests/sports-catalogue.test.ts`, `tests/integration/hub-sports.integration.ts`,
  `tests/integration/multi-sport-6.integration.ts`.

## Reste à faire

Poser les cinq questions du §6 de l'audit à G-sport Vlaanderen. Départage des
classements, feuille de match élargie, inventaire des crosses et prêt interne
entre équipes restent à construire (§4).
