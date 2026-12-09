# Plusieurs handisports, étape 8c : le match de hockey, premier lot

Troisième partie de l'étape 8 de `docs/MULTI-SPORT.md` (ticket #189), d'après `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` §3. Rien ne change pour un club de powerchair football ; le hockey reste fermé à l'inscription.

- **Crosse du joueur** : nouvelle colonne `player_sport_profile.stick` (`hand`, `t_stick` ou vide ; migration 0165). La fiche sportive d'un joueur de hockey propose « Crosse à main » ou « Crosse en T » ; un sport sans crosse n'enregistre rien. La classe se choisit parmi celles du sport (points au hockey).
- **But en T à 2 points** : le catalogue dit ce que vaut chaque but (`goalPoints`) ; `scoreOf` et `tally` comptent le score selon le sport, partout où il était compté (bord de terrain, parcours du match, direct public, validation). Au bord du terrain, le formulaire du but propose « But en T (2 points) » et le côté adverse un bouton « +2 ». Le serveur refuse un but en T d'un joueur dont la fiche ne dit pas « crosse en T » (`NOT_T_STICK`). Pour le joueur, un but en T reste un but.
- **Carton vert** : nouvel événement `green` au hockey, proposé avec le jaune et le rouge.

Suite (8c bis) : pénalités de 2 et 5 minutes au chronomètre, points de pénalité et suspension aux totaux impairs, au plus 3 (ou 2) crosses à main sur le terrain, plafond de 12 points à la composition, format par compétition (Super League ou division), un club par saison dans les transferts.

Tests : `tests/sports-catalogue.test.ts` (score selon le sport, carton vert, crosse) ; en intégration, `a5-match-journey` (but en T refusé sans crosse en T, compté deux sinon) et `multi-sport-8b` (crosse gardée sur la fiche, classe hors sport refusée).
