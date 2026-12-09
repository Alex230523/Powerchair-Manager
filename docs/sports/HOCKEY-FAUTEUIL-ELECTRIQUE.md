# Audit du hockey en fauteuil électrique (powerchair hockey)

Audit du 06/12/2026, premier sport ouvert après le powerchair football (choix
d'Alex du 06/12/2026). Il suit la règle du « doute » de `docs/MULTI-SPORT.md`
(§7 bis) : ce qui n'est pas confirmé par un règlement ne fait **pas** partie des
réglages du hockey, et reste proposé en option, « repris du powerchair ».

**Refait avant l'ouverture** (étape 8 du ticket #189) : voir le §0 bis. La
relecture par G-sport Vlaanderen ou par un club de hockey belge reste à faire.

## 0. Audit refait le 09/12/2026 (étape 8a)

Relu : le règlement de G-sport Vlaanderen (toujours celui du **15/09/2026**,
« goedgekeurd op de raad van bestuur », 47 pages, aucune version plus récente
sur [la page du sport](https://www.gsportvlaanderen.be/sporten/powerchair-hockey-en-h-hockey)),
la page « How to play » de l'IWAS (modifiée le 11/08/2026) et les
[règles de jeu IPCH 2018](https://parasport.dk/media/2391/game_rules2018.pdf).

- **Rien ne change** dans les §3.1 à §3.6 : effectifs, plafond de 12 points en
  Super League, au plus 2 crosses à main en 1re et 2e division (c'est leur seule
  règle de composition : aucun plafond de points), durées, but en T à 2 points,
  cartes et points de pénalité (qui **s'effacent à la fin de la saison**),
  15 km/h, un club par saison, classement et départage.
- **Précisé** : le championnat flamand n'a ni prolongation ni but en or ;
  une égalité au classement final se tranche par une séance de tirs au but
  (5 tireurs, puis un par un). Le but en or de 10 min reste une règle IWAS des
  matchs à élimination.
- **Précisé** : le terrain IPCH, 26 × 16 m (24 × 14 au moins), but de 2,50 m
  de large et 20 cm de haut, zone de but en demi-cercle de 1,75 m de rayon.
  Aucun rond central n'est décrit, seulement un point central.
- **Nouveau** : la page de la saison 2026-2027 annonce l'inscription des
  équipes du 1er août au 1er octobre (le règlement dit « avant le 15 août »
  pour les formulaires, « avant le 1er octobre » pour la liste des équipes) ;
  une feuille de match pour les arbitres existe en tableur (01/09/2022).
- **Vérifié dans la plateforme** (les deux « à vérifier » du §4) :
  - le module Transferts n'a **pas** de règle « un club par saison pour un
    joueur » (il a un plafond par club et par paire de clubs) : à construire
    avec les règles de match du hockey ;
  - les compétitions n'ont **ni montée ni descente** : rien à reprendre, la
    fédération les décide hors de la plateforme pour l'instant.

**Ce que l'étape 8a met dans le catalogue** (`powerchair_hockey`,
`src/domains/sports/catalogue.ts`) : IWAS, 5 joueurs dont un gardien, points de
0,5 à 4,5 par demi-point avec un plafond de 12, 2 × 20 min, 3/1/0, tirs au but,
15 km/h, terrain IPCH, événements du direct sans corner. Le sport reste
**fermé à l'inscription** (§7 de `MULTI-SPORT.md` : pas sans club de
démonstration ni tests de bout en bout) ; l'équipe de la plateforme peut déjà y
passer un club pilote depuis le hub.

**Relecture de la règle du doute (§5 ci-dessous).** Une option « reprise du
powerchair » est une fonction **du powerchair** dont aucun règlement du hockey
ne confirme qu'elle s'applique. Une seule est dans ce cas aujourd'hui : les
boutons « Corner » du suivi en direct (option `corners`, éteinte par défaut).
Les autres lignes du §5 sont des **règles du hockey** encore incertaines, pas
des fonctions du powerchair : elles deviendront des réglages de la compétition
(éteints par défaut) quand les règles de match du hockey seront construites.

## 0 bis. Audit refait avant l'ouverture (09/12/2026, après l'étape 8d)

Relu le 09/12/2026 au soir, après la fusion de la PR #243 :

- **Règlement de G-sport Vlaanderen** : toujours le seul en ligne, celui du
  **15/09/2026**. La page du sport ne publie aucune autre version, et sa
  dernière nouvelle date du 19/05/2026. Les seuls autres documents sont la
  feuille de match des arbitres (01/09/2022) et le déroulé d'une journée de
  compétition (16/09/2025).
- **Page « How to play » de l'IWAS** : toujours modifiée le 11/08/2026. Elle
  confirme 5 joueurs dont un gardien, au plus 3 crosses à main, 2 × 20 min,
  un temps mort d'une minute par équipe et par mi-temps, un plafond de
  12 points, 15 km/h, et le but en or seulement pour les matchs à élimination.
- **Conclusion : rien à changer** dans les §3.1 à §3.6 ni dans le catalogue.

**Ce qui est construit depuis l'audit du 06/12** (verdicts du §4 mis à jour) :
classification en points (étapes 2 et 8b), type de crosse (8c), but en T à
2 points et carton vert (8c), formats Super League et divisions avec contrôle
de la composition (8c bis), points de pénalité, chronos des pénalités et
avertissement « un club par saison » (8c ter), vitesse lue du sport (étape 4),
terrain IPCH au tableau tactique (étape 5), club de démonstration
`hockey@demo.pfm`, test de bout en bout et chiffres par sport au hub (8d).

**Garde-fous du §7 de `MULTI-SPORT.md`** : club de démonstration, tests de bout
en bout et relecture du règlement en vigueur sont tous trois remplis.

**Ce qui reste sans réponse** (questions du §6, jamais posées) : plafond de
points en division, âges et affiliation, H-hockey, amendes, version française.
Le hockey reste aussi incomplet sur le départage des classements, la feuille de
match élargie, l'inventaire des crosses et le prêt interne entre équipes (§4).
Ce sont des réglages de compétition ou de matériel ; aucun n'empêche un club de
s'inscrire, de gérer ses membres et de jouer ses matchs.

**Décision d'Alex (09/12/2026) : le hockey est ouvert à l'inscription.** Un
nouveau club ou une nouvelle fédération peut le choisir à sa création, depuis
l'écran d'inscription comme depuis le hub. Les questions du §6 restent à poser
à G-sport Vlaanderen ; leurs réponses changeront des réglages, pas l'ouverture.

## 1. Les sources

| Source                                                                                                                                                                      | Ce qu'elle fixe                                                                     | Lue le     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ---------- |
| [Règlement de la compétition flamande, G-sport Vlaanderen (15/09/2026)](https://www.gsportvlaanderen.be/uploads/documents/20260915_G-sport-Vlaanderen_PCH_Reglement.pdf)    | championnat belge : divisions, joueurs, durée, points, cartes, transferts, matériel | 06/12/2026 |
| [IWAS Powerchair Hockey, « How to play »](https://powerchairhockey.org/powerchairhockey/how-to-play/)                                                                       | règles internationales                                                              | 06/12/2026 |
| [IWAS Powerchair Hockey, classification affinée (22/10/2018)](https://powerchairhockey.org/classification-system-refined)                                                   | classes de 0,5 à 4,5, plafond de 12                                                 | 06/12/2026 |
| [World Abilitysport, manuel de classification (02/12/2016)](https://worldabilitysport.org/news/final-version-of-the-iwas-powerchair-hockey-classification-manual-released/) | classe = profil des bras + profil du tronc                                          | 06/12/2026 |
| [G-sport Vlaanderen, saison 2025-2026](https://www.gsportvlaanderen.be/powerchair-hockey-competitieseizoen-2025-2026)                                                       | calendrier, classements depuis 2014-2015, horaires sur Tournify                     | 06/12/2026 |
| [G-sport Vlaanderen, journée de classification](https://www.gsportvlaanderen.be/activiteiten/classificatie-powerchair-hockey-2)                                             | 50 €, sur demande                                                                   | 06/12/2026 |
| [2v2 Antwerp Powerchairhockey Cup](https://www.gsportvlaanderen.be/activiteiten/2v2-antwerp-powerchairhockey-cup-2025)                                                      | tournoi international, 16 équipes, vitesse 18 km/h                                  | 06/12/2026 |

**Correction de la proposition du 06/12** : la première version de
`MULTI-SPORT.md` annonçait « classes PH1 / PH2 » et « 3 périodes de 15 min ».
C'est faux pour la Belgique et l'IWAS : ces chiffres venaient d'une page sur le
règlement canadien. Les valeurs justes sont ci-dessous.

## 2. Le sport en Belgique

- **Organisateur** : G-sport Vlaanderen (Flandre). Aucune compétition trouvée
  côté LHF. Le championnat est **belge** : le premier de la Super League est
  champion de Belgique ; des équipes étrangères peuvent jouer mais pas être
  championnes.
- **Saison** : du 1er octobre au 30 juin. Inscription des équipes avant le
  15 août, liste des joueurs avant le 1er octobre.
- **Divisions** : Super League (samedi), 1re et 2e division (mercredi), et des
  divisions plus basses si besoin. Au moins trois équipes par division, chacune
  rencontre toutes les autres au moins une fois. Montée du premier, descente du
  dernier (sauf décision contraire).
- **Deux pratiques** : « récréative » (sans classification) et « compétitive ».
- **Tournois** : par exemple la 2v2 Antwerp Powerchairhockey Cup (16 équipes de
  plusieurs pays), la Flanders Cup.
- **H-hockey** : cité à côté du powerchair hockey par G-sport Vlaanderen, **sans
  description**. Non couvert ici.

## 3. Les règles, une par une

### 3.1 Joueurs et équipe

| Règle                        | Super League                        | 1re et 2e division               |
| ---------------------------- | ----------------------------------- | -------------------------------- |
| Sur le terrain               | 1 gardien + 4 joueurs de champ      | 1 gardien + 3 joueurs de champ   |
| Commencer avec un de moins   | permis (il compte pour 1 point)     | permis                           |
| En dessous                   | match perdu 0-10                    | match perdu 0-10                 |
| Minimum pendant le match     | 3 joueurs, gardien compris          | 3 joueurs, gardien compris       |
| Joueurs sur la feuille       | 10 au plus, et 10 accompagnants     | 8 au plus, et 8 accompagnants    |
| Coachs                       | 2 au plus                           | 2 au plus                        |
| Remplaçants                  | 5 au plus, changements illimités    | 4 au plus, changements illimités |
| Crosses à main en même temps | 3 au plus (au moins 2 crosses en T) | 2 au plus                        |
| Sans crosse                  | non                                 | permis                           |

### 3.2 Classification

- Classes de **0,5 à 4,5**, par demi-point (IWAS) ; la classe 5 = non éligible.
- Plafond : **12 points** sur le terrain en Super League. Si dépassé : le joueur
  le plus coté, ou le remplaçant qui fait dépasser, est disqualifié.
- **Séance de tirs au but** : les 5 tireurs ensemble, 12 points au plus.
- **Classification provisoire** (avec l'accord de la compétition) : 4 points
  pour une crosse à main, 1 point pour une crosse en T.
- **Joueur non éligible** : un par équipe en Super League, compté 4,5 points.
- La classe ne dépend pas de la crosse : un joueur garde sa classe s'il change.
- Journée de classification : sur demande, 50 € (2025).
- Restriction : un joueur néerlandais coté 4 points ou plus et inscrit en
  Hoofdklasse ne peut pas jouer en Belgique.

### 3.3 Le match

| Règle                                      | Super League                                                                         | 1re et 2e division                         |
| ------------------------------------------ | ------------------------------------------------------------------------------------ | ------------------------------------------ |
| Durée                                      | 2 × 20 min de jeu effectif, pause 10 min                                             | 2 × 10 min, pause 5 min                    |
| Temps mort                                 | 1 de 1 min par mi-temps et par équipe                                                | non prévu                                  |
| Arbitres                                   | 2, plus une table (chronométreur, marqueur) fournie par les équipes, et 2 assistants | les arbitres tiennent le temps et le score |
| Pause chaleur (> 25 °C) ou froid (< 19 °C) | 5 min au plus, au milieu de chaque mi-temps                                          | idem                                       |

- **Valeur d'un but** : 1 point pour une crosse à main ; **2 points** pour une
  crosse en T quand le joueur participe activement. Un but par un fauteuil ou une
  crosse en T immobile, un but contre son camp et un tir au but valent 1 point.
- **Prolongation** (IWAS, matchs à élimination) : 10 min en but en or, puis tirs
  au but. Le règlement flamand ne la prévoit pas pour le championnat.
- **Classement** : 3 / 1 / 0 ; forfait = 0-10 et 0 point ; refuser de continuer
  = 3 points retirés.
- **Départage**, dans l'ordre : points, confrontations directes, différence de
  buts des confrontations directes, différence de buts générale, buts marqués,
  tirs au but.

### 3.4 Cartes et discipline

| Carte                      | Effet                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------ |
| Verte                      | avertissement ; deux vertes dans le match = une jaune                                |
| Jaune                      | 2 min hors du terrain ; 1 point de pénalité                                          |
| Rouge, pénalité de match 1 | exclu pour le reste du match, plus 5 min d'infériorité                               |
| Rouge, pénalité de match 2 | exclu pour le match et au moins un match suivant, plus 5 min                         |
| Rouge directe              | 2 points de pénalité ; la compétition fixe la suspension (1 ou 2 matchs en principe) |

Suspension : à partir de 3 points de pénalité, un match chaque fois que le total
atteint un nombre **impair**. Réclamation contre une carte : écrite sur la
feuille de match, juste après le match.

### 3.5 Transferts et prêts

- Un joueur ne joue que pour **un club par saison** en compétition (sauf
  dérogation). Changer de club met fin au droit de jouer pour l'ancien.
- Pas de période de transfert : un joueur peut être ajouté jusqu'à
  l'avant-dernière journée (Super League avec une seule équipe : jusqu'à la
  2e journée).
- **Prêt interne** : les deux meilleurs joueurs d'une équipe peuvent jouer dans
  l'équipe du dessus, jamais dans celle du dessous. En Super League, une seule
  équipe par joueur et par journée, sinon forfait.

### 3.6 Matériel

- Vitesse : **15 km/h** au plus (IWAS et G-sport Vlaanderen ; 18 km/h annoncés
  pour la 2v2 Antwerp Cup). Dépasser = pénalité de match 2.
- Fauteuil : 4 à 6 roues, 2 roues anti-bascule au plus.
- Plaque A3 au dos : numéro d'au moins 15 cm, nom en lettres d'au moins 5 cm.
- Crosse à main : manche 112 cm au plus ; lame 27 × 8 cm au plus, épaisseur 0,8
  à 1 cm, courbure 3 cm au plus.
- Crosse en T : 50 cm au plus devant le fauteuil ; lame 30 × 10 cm au plus,
  épaisseur 2 cm au plus ; ailes 10 × 10 cm au plus.
- Balle : creuse, 72 ± 1 mm, 23 ± 1 g, 26 trous.
- Terrain (IWAS) : 26 × 16 m (24 × 14 au moins), bandes de 20 cm.
- Contrôle possible à tout moment par l'arbitre ; remplaçants contrôlés avant
  d'entrer.

## 4. Ce que ça donne dans la plateforme

| Sujet                                                                                        | Existant                                                 | Hockey                                                                                  | Verdict                                                                                                                             |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Membres, familles, cotisations, finances, communication, calendrier, présences, déplacements | commun                                                   | —                                                                                       | **repris tel quel**                                                                                                                 |
| Classification                                                                               | classes PF1/PF2                                          | points 0,5 à 4,5, plafond 12, provisoire 4/1, non éligible 4,5                          | **fait** (étapes 2 et 8b)                                                                                                           |
| Type de crosse du joueur                                                                     | `control` (main droite, menton…)                         | crosse à main ou en T, en plus                                                          | **fait** (8c) : `player_sport_profile.stick`                                                                                        |
| Composition                                                                                  | « au plus 2 PF2 »                                        | plafond de 12 + au plus 3 (ou 2) crosses à main                                         | **fait** (8c bis) : avertissement à la composition, deux règles qui s'additionnent                                                                                   |
| Formats                                                                                      | un seul par sport                                        | Super League et divisions n'ont ni la même durée ni le même effectif                    | **fait** (8c bis) : `team.competition_format`                                                                                                |
| Événements de match                                                                          | but, passe, corner, jaune, rouge, temps mort             | but à 1 ou 2 points, verte, jaune 2 min, rouge (pénalité 1 ou 2 + 5 min), temps mort    | **fait** (8c) ; « corner » retiré (option de doute)                                                                                 |
| Chronomètre du suivi en direct                                                               | minute du but                                            | temps des pénalités (2 et 5 min) en plus                                                | **fait** (8c ter) : compte à rebours au bord du terrain |
| Classement                                                                                   | 3/1/0 ; différence, confrontations, buts marqués         | 3/1/0 ; forfait 0-10 ; ordre de départage plus long                                     | **à étendre** : ajouter « différence des confrontations directes » et « tirs au but »                                               |
| Discipline                                                                                   | une suspension toutes les N jaunes (`discipline_rule`)   | points de pénalité, suspension aux totaux impairs à partir de 3                         | **fait** (8c ter) : second mode, lu dans le catalogue                                                                                          |
| Transferts                                                                                   | périodes, montants, plafonds, validation                 | pas de période ; un club par saison ; ajout jusqu'à l'avant-dernière journée            | **réglage de la fédération** ; « un club par saison » **fait** (8c ter, avertissement) ; date limite d'ajout à vérifier |
| Prêt interne entre équipes du club                                                           | non prévu                                                | deux meilleurs vers le haut seulement                                                   | **doute** → option (§5)                                                                                                             |
| Feuille de match                                                                             | noms, numéros, classe                                    | + points de classe, type de crosse, signatures des 2 arbitres, assistants et capitaines | **à étendre**                                                                                                                       |
| Fauteuils et atelier                                                                         | vitesse max 10 km/h codée en dur (`MAX_MATCH_SPEED_KMH`) | 15 km/h                                                                                 | **fait** (étape 4) : vitesse lue du sport                                                                                           |
| Crosses                                                                                      | —                                                        | inventaire, dimensions                                                                  | **à ajouter** au matériel (catégorie « crosses »)                                                                                   |
| Plaque A3 dans le dos                                                                        | —                                                        | numéro et nom                                                                           | **à ajouter** à la liste de contrôle du matériel                                                                                    |
| Tableau tactique                                                                             | fauteuil, ballon, but                                    | + crosse à main, crosse en T, bandes                                                    | **à ajouter**                                                                                                                       |
| Journée de classification                                                                    | PF1/PF2                                                  | points, tarif, sur demande                                                              | **à adapter**                                                                                                                       |
| Inscription des équipes (15/08, 01/10)                                                       | rappels généraux                                         | échéances de la saison                                                                  | **réglage de la fédération** (rappels)                                                                                              |
| Montée et descente                                                                           | à vérifier                                               | premier monte, dernier descend                                                          | **à vérifier** dans les compétitions                                                                                                |
| Pauses chaleur et froid                                                                      | —                                                        | 5 min                                                                                   | **doute** → option (§5) : seulement dans le règlement flamand                                                                       |
| H-hockey                                                                                     | —                                                        | non décrit                                                                              | **hors du sport** tant qu'il n'est pas décrit                                                                                       |

## 5. Ce qui reste en doute, donc en option « reprise du powerchair »

Selon la règle du §7 bis de `MULTI-SPORT.md`, ces points ne sont **pas**
activés par défaut pour le hockey. Le club les voit à l'inscription, cochables,
avec le texte d'explication et le bouton « Demander une adaptation » :

- **Le plafond de points en 1re et 2e division** : le règlement ne le donne
  qu'en Super League. Par défaut : pas de plafond ; en option : 12.
- **Le prêt interne entre équipes** : règle flamande seulement.
- **Les pauses chaleur et froid** : règle flamande seulement.
- **La prolongation en but en or** : IWAS, pas dans le règlement belge.
- **La vitesse maximale des tournois** : 15 km/h par défaut, mais 18 km/h
  annoncés pour un tournoi : la compétition peut changer la valeur.
- **Le module « Corners » du suivi en direct** : il n'existe pas au hockey ;
  il est retiré du jeu par défaut, et reste en option pour qui veut compter
  autre chose.

## 6. Questions à poser à G-sport Vlaanderen avant l'ouverture

1. Le plafond de 12 points s'applique-t-il en 1re et 2e division ?
2. Quelles catégories d'âge et quelle affiliation (montant, assurance) ?
3. Qu'est-ce que le H-hockey, et a-t-il sa propre compétition ?
4. Y a-t-il des amendes et des montants d'inscription ?
5. Une version du règlement en français existe-t-elle ?
