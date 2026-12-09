# Plusieurs handisports, étape 4 : le contrôle de vitesse suit le sport

Quatrième étape de `docs/MULTI-SPORT.md` (ticket #189). Rien ne change pour un club de powerchair football : sa limite (10 km/h par défaut, réglable dans l'atelier) et ses contrôles restent les mêmes.

- **La vitesse vient du sport.** `speedRulesOf` (`src/domains/equipment/workshop.ts`) lit la limite du club seulement si son sport en a une dans le catalogue (`speedLimitKmh` : 10 km/h au powerchair). Sinon la limite vaut `null`.
- **Sans limite, pas de contrôle.** `speedState` répond « ok » et la composition d'un match ne signale plus de fauteuil « non contrôlé » ou « trop rapide » ; l'atelier masque le réglage de la vitesse et le bloc « Vitesse » de la fiche d'un fauteuil. Le reste de l'atelier (interventions, pièces, coût, financement, pannes) reste pour tous les sports : un fauteuil manuel de basket se répare aussi.
- `overMatchSpeed` reçoit la limite du sport (le powerchair par défaut) ; `null` ne signale jamais.

Pas de migration : la colonne `chair_speed_limit_kmh` du club garde son rôle, et c'est le sport qui dit si elle s'applique.

Reste pour plus tard : les mots « fauteuil électrique », « batteries », « pare-chocs » et les catégories de matériel suivent le vocabulaire du sport à l'étape 5 ; la bulle « au-dessus de 10 km/h » de la fiche joueur lira la limite du club à cette occasion.

Tests : `tests/sports-catalogue.test.ts` (vitesse du powerchair inchangée, aucun contrôle sans limite) ; en intégration, atelier, matériel et suivi de match inchangés (`b3-workshop`, `equipment*`, `wave17-equipment`, `a5-match-journey`).
