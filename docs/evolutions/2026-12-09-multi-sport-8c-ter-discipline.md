# Plusieurs handisports, étape 8c ter : discipline, pénalités et transferts du hockey

Dernière partie de l'étape 8c de `docs/MULTI-SPORT.md` (ticket #189), d'après `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` §3.4 et §3.5. Rien ne change pour le powerchair football ; le hockey reste fermé à l'inscription.

- **Points de pénalité** (catalogue `penaltyPoints`) : dans une fédération de hockey, la discipline ne compte plus des jaunes mais des points : jaune 1, rouge directe 2. Un match de suspension est proposé chaque fois que le total atteint un nombre impair à partir de 3 (cause « Points de pénalité », nouvelle valeur `points` de `discipline_sanction.cause`, migration 0168). Une rouge directe propose ses propres matchs (réglage de la fédération) plus ceux du total impair qu'elle atteint, en une seule sanction. Le nombre de matchs par total impair est le réglage « Matchs de suspension » de la fédération (1 par défaut) ; le seuil de jaunes n'est pas affiché pour le hockey. « Proches du seuil » liste les joueurs à un point d'un total impair. Les points s'effacent en fin de saison comme les jaunes (réglage « remise à zéro »).
- **Pénalités au bord du terrain** (catalogue `penaltyMinutes`) : au hockey, un jaune lance un compte à rebours de 2 minutes pour le joueur, un rouge 5 minutes d'infériorité. Ils se comptent en temps de jeu, sur le chronomètre du bord de terrain (la pause les arrête), et se ferment d'un bouton. Ils restent sur le téléphone, sans rien écrire en base.
- **Un club par saison** (catalogue `oneClubPerSeason`) : dans le module Transferts, une offre vers un club de hockey porte l'avertissement « A déjà joué cette saison pour son club » quand le joueur a joué un match de championnat ou de coupe pour son club pendant la saison de l'offre. C'est un avertissement et pas un refus : le règlement prévoit des dérogations, que la fédération accorde en validant.
- La crosse du joueur suit désormais sa fiche lors d'un transfert, comme sa classe.

Décisions : une sanction par carton (une rouge qui atteint aussi un total impair donne une seule sanction, qui additionne les deux) ; pas de deuxième vert = jaune automatique, l'arbitre inscrit le jaune dans son rapport ; « pénalité de match 2 » (rouge avec suspension) reste une décision de la fédération.

Suite : 8d, démo par sport, tests de bout en bout, indicateurs du hub par sport, ouverture du hockey.

Tests : `tests/discipline.test.ts` (totaux impairs), `tests/sports-catalogue.test.ts` ; en intégration, `discipline` (jaunes puis rouge au hockey), `wave17-transfers` (avertissement au hockey seulement).
