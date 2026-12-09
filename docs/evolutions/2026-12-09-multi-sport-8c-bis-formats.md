# Plusieurs handisports, étape 8c bis : formats de compétition et composition

Suite de l'étape 8c de `docs/MULTI-SPORT.md` (ticket #189), d'après `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` §3.1 et §3.3. Rien ne change pour un club de powerchair football, sauf un compteur de plus sous la composition ; le hockey reste fermé à l'inscription.

- **Formats au catalogue** (`formats`, le premier est le défaut) : powerchair football, un seul format (4 joueurs, 2 × 20 min). Hockey : **Super League** (gardien + 4, 12 points au plus, 3 crosses à main au plus, 2 × 20 min, 10 joueurs sur la feuille) et **1re ou 2e division** (gardien + 3, pas de plafond de points dans le règlement, 2 crosses à main au plus, 2 × 10 min, 8 joueurs sur la feuille). Les valeurs du sport restent celles de son format par défaut : les tournois les lisent toujours.
- **Format de l'équipe** : nouvelle colonne `team.competition_format` (migration 0167, vide = format par défaut). La fiche de l'équipe propose « Compétition » seulement quand le sport a plusieurs formats ; le serveur refuse un format d'un autre sport (`FORMAT_UNKNOWN`) et n'enregistre rien pour un sport à format unique. Un écran qui n'envoie pas le format le laisse tel quel.
- **Composition** : sous la liste du parcours du match, une ligne « Sur le terrain » compte les titulaires cochés contre le format de l'équipe : « 5 / 5 titulaires · 11,5 / 12 points · 3 / 3 crosses à main » au hockey, « 4 / 4 titulaires » au powerchair. Elle avertit (jamais ne bloque : l'arbitre décide, et une équipe peut commencer à un de moins) quand il y a trop de titulaires, trop de points, trop de crosses à main, un titulaire sans classe, ou plus de deux PF2 au powerchair (règle FIPFA déjà au catalogue). Fonction pure `fieldCheck` dans le catalogue.

Décision : un titulaire sans classe ne compte pour rien dans le total mais est signalé ; la classe provisoire (4 points crosse à main, 1 point crosse en T) demande l'accord de la compétition, l'application ne la suppose pas.

Suite (8c ter) : pénalités de 2 et 5 minutes au chronomètre du bord de terrain, points de pénalité et suspension aux totaux impairs (second mode de règle de discipline), un club par saison dans les transferts.

Tests : `tests/sports-catalogue.test.ts` (formats, points et crosses à main, limite PF2) ; en intégration, `a6-team-board` (format enregistré au hockey, ignoré au powerchair, refusé s'il est inconnu) et `a5-match-journey` (format de l'équipe et crosse des joueurs dans la vue).
