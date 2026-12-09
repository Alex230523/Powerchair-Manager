# Plusieurs handisports, étape 8d : démonstration et test de bout en bout du hockey

Première partie de l'étape 8d de `docs/MULTI-SPORT.md` (ticket #189). Le §7 demandait, avant d'ouvrir un sport aux inscriptions, son club de démonstration et ses tests de bout en bout : les voici. Le hockey reste fermé à l'inscription tant qu'Alex n'a pas décidé de l'ouvrir.

- **Démo hockey** (`scripts/demo-hockey.ts`, appelé par `npm run demo:seed`, aussi sur une démo déjà en place) : la fédération « Hockey fauteuil (démo) » et le « Club démo Hockey », marqués démo. Le compte **hockey@demo.pfm** (mot de passe de la démo) en tient la présidence. L'équipe « Castors » joue en Super League : sept joueurs avec leur classe en points, leur crosse (à main ou en T) et une licence de la saison, et un match dans cinq jours dont la composition est prête (5 titulaires, 11,5 points sur 12, 3 crosses à main sur 3). Le sélecteur de comptes de démo des aperçus propose « Club de hockey ».
- **Test de bout en bout** (`tests/e2e/hockey.spec.ts`) : une équipe de division, deux titulaires ; la composition affiche « 2 / 4 titulaires · 5,5 points · 1 / 2 crosses à main » ; au bord du terrain, un but en T donne 2 - 0 et un carton jaune lance « encore 2:00 » ; axe sur les deux écrans, rien ne déborde à 390 px.
- **Correction trouvée par ce test** : un total de points qui n'est pas une classe (5,5) s'affichait avec un point (« 5.5 »). `pointsLabel` l'écrit avec la virgule de la langue.

Suite (8d bis) : indicateurs du hub par sport, audit refait avant l'ouverture, ouverture du hockey aux inscriptions si Alex le décide.
