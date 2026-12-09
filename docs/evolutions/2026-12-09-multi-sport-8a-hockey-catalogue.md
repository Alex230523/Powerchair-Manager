# Plusieurs handisports, étape 8a : le hockey au catalogue

Première partie de l'étape 8 de `docs/MULTI-SPORT.md` (ticket #189). Rien ne change pour les clubs de powerchair football, et le hockey n'est **pas encore ouvert** à l'inscription.

- **Audit refait le 09/12/2026** (`docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` §0) : règlement de G-sport Vlaanderen du 15/09/2026 toujours en vigueur, IWAS inchangé. Précisions : pas de prolongation en championnat flamand, terrain IPCH, points de pénalité effacés en fin de saison. Vérifié dans la plateforme : pas de règle « un club par saison pour un joueur » dans les transferts, pas de montée ni de descente dans les compétitions.
- **Catalogue** : `powerchair_hockey` (IWAS, 5 joueurs dont un gardien, points 0,5 à 4,5, plafond 12, 2 × 20 min, 3/1/0, tirs au but, 15 km/h, terrain 26 × 16 m, sans corner). `openForSignup: false`. Le hub le montre « en préparation » et peut déjà y passer un club pilote.
- **Règle du doute** : option `corners` (boutons « Corner » du suivi en direct), éteinte par défaut pour le hockey. `liveEventsOf(sport, options)` donne les événements d'un club ; le serveur refuse un corner d'un club de hockey sans l'option, et le suivi en direct n'affiche plus ces boutons (`liveKinds` dans la vue du match).
- Les autres points en doute du §5 de l'audit sont des règles du hockey, pas des fonctions du powerchair : ce seront des réglages de compétition à l'étape 8c.

Suite de l'étape 8, une PR chacune : **8b** textes par sport (Guide, Lexique, textes par classe et listes de choix, visites et accueil, menu) ; **8c** règles de match du hockey (but en T à 2 points, carte verte, pénalités de 2 et 5 min au chronomètre, points de pénalité, au plus 3 ou 2 crosses à main, type de crosse au profil, format par compétition, un club par saison) ; **8d** club de démonstration, tests de bout en bout, indicateurs du hub par sport, puis ouverture à l'inscription.

Tests : `tests/sports-catalogue.test.ts` (valeurs du hockey, points et plafond, corners en option) ; en intégration, `a5-match-journey` (corner refusé à un club de hockey, accepté avec l'option) et `hub-sports` (deux sports au catalogue).
