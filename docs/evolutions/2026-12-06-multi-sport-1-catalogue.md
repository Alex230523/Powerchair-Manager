# Plusieurs handisports, étape 1 : catalogue des sports et sport du club

Première étape de `docs/MULTI-SPORT.md` (ticket #189). Rien ne change pour un club de powerchair football.

- **Le sport d'une organisation.** Nouvelle colonne `organization.sport` (migration `0154_organization_sport.sql`), `powerchair_football` pour toutes les organisations existantes et par défaut. La base ne vérifie que la forme du code : ouvrir un sport plus tard ne demandera pas de migration.
- **Le catalogue.** `src/domains/sports/catalogue.ts`, module pur : nom dans les trois langues, fédération internationale, joueurs sur le terrain, classification (classes, points ou éligibilité), périodes, points au classement, événements de match, vitesse maximale. Il ne contient que le powerchair football, avec les valeurs déjà écrites dans le code ; `tests/sports-catalogue.test.ts` vérifie qu'elles restent égales. Aucun écran ne le lit encore pour changer un comportement : ce sera le travail des étapes 2 à 5.
- **Un club créé par sa fédération** prend le sport de la fédération (`src/domains/federation/clubs.ts`, testé dans `wave16-federation.integration.ts`).
- **Dans Réglages › Club**, la carte « Identité du club » affiche le sport, en lecture seule : il est choisi à la création, et son changement arrive à l'étape 6.
