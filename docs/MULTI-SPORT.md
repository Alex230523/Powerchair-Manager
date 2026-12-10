# Ouvrir Powerchair Manager à d'autres handisports

Proposition du 06/12/2026, demandée par Alex : que la plateforme serve d'autres
handisports que le powerchair football, pour pouvoir s'étendre facilement.
**Rien n'est codé avant qu'Alex ait validé ce document.** Le suivi est dans le
ticket [#189](https://github.com/Alex230523/Powerchair-Manager/issues/189).

## 1. En une phrase

Le sport devient un **réglage**, choisi à la création d'un club ou d'une
fédération. Chaque sport apporte son jeu de règles (classification, composition
d'équipe, match, matériel, mots). Tout le reste (membres, familles, cotisations,
finances, communication, calendrier, présences, tutoriels, hub) reste **commun**
et ne bouge pas.

## 2. Ce qui dépend du sport aujourd'hui

Relevé dans le code de `main` (`3f904e4`). Le powerchair football est écrit « en
dur » à neuf endroits :

| Sujet                          | Où                                                                                    | Ce qui est figé                                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Classification d'un joueur     | `player_sport_profile.classification` (migration 0019), `src/domains/player-profile/` | `PF1`, `PF2`, `pending`, `not_classified` dans une contrainte SQL                                     |
| Journées de classification     | `classification_session` (0060), `src/domains/classification/`                        | décisions `PF1`, `PF2`, `review` ; textes `PF1`/`PF2` de la fédération                                |
| Registre fédéral des personnes | `person_registry` (0131)                                                              | `PF1` ou `PF2`                                                                                        |
| Sélections nationales          | `national_team.max_pf2` (0111), `pf2Allowed()`                                        | « au plus N PF2 »                                                                                     |
| Exercices et tableau tactique  | `exercise.suited` (0049, 0106), `src/domains/exercises/drawing.ts`                    | `PF1`/`PF2`/`both` ; objets « fauteuil », « gardien »                                                 |
| Match et feuille de match      | `match_live_event` (0105, 0115), `src/domains/competitions/`                          | but, corner, cartons jaune/rouge, passes décisives                                                    |
| Tournois                       | `src/domains/tournaments/schema.ts`                                                   | 2 mi-temps de 20 min, 3/1/0 points, tirs au but                                                       |
| Matériel                       | `equipment_chair`, atelier (0072)                                                     | fauteuil électrique, vitesse max 10 km/h, contrôle tous les 180 jours                                 |
| Mots et nom                    | 137 fichiers                                                                          | « Powerchair Football Manager » (158 fois), « joueurs en fauteuil », tâches « charger les batteries » |

En tout, **37 fichiers** de `src/` citent `PF1` ou `PF2`. Bonne nouvelle : la
base sépare déjà le « profil sportif » du « profil d'accompagnement », et les
transports comptent les places fauteuil de façon générale. Le socle est sain.

## 3. Les handisports proches, du plus facile au plus coûteux

Critère : ce qu'il faut changer dans la plateforme. Les chiffres viennent des
fédérations internationales (sources en fin de document) ; ceux marqués
« à confirmer » doivent être relus dans le règlement en vigueur avant l'étape
du sport concerné.

| #   | Sport                                                                           | Équipe sur le terrain                                       | Classification                                                                                                            | Matériel                                                                      | Compétition                                           | Ce que ça change                                                                                                                                                                                | Coût           |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| 1   | **Foot fauteuil électrique** (France, FFH) et powerchair football d'autres pays | 4 dont un gardien                                           | PF1 / PF2, au plus 2 PF2                                                                                                  | fauteuil électrique, pare-chocs                                               | championnat, coupe, tournois                          | Le **même sport** : seulement la fédération, le pays et quelques mots                                                                                                                           | Très faible    |
| 2   | **Hockey en fauteuil électrique** (powerchair hockey)                           | 5 dont un gardien ; au plus 3 crosses à main                | classes de 0,5 à 4,5 points, **12 au plus** sur le terrain                                                                | fauteuil électrique (15 km/h), crosse à main ou crosse en T fixée au fauteuil | championnat belge en divisions, tournois ; 2 × 20 min | Points avec plafond, but à 1 ou 2 points, cartes verte/jaune/rouge à temps, crosses. Fauteuils, atelier, transports **réutilisés**. Audit complet : `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` | Faible à moyen |
| 3   | **Handball fauteuil à 4** (IHF)                                                 | 4                                                           | classes 1 à 4 en **points**, au plus 11 points sur le terrain (9 à trois, 6 à deux) ; règle sur la présence d'une joueuse | fauteuil **manuel** de sport                                                  | championnat, tournois ; 2 sets de 10 min              | Classification **en points** avec plafond ; fauteuils manuels (pas de batterie ni de limite de vitesse)                                                                                         | Moyen          |
| 4   | **Rugby fauteuil**                                                              | 4                                                           | 0,5 à 3,5 points, au plus 8,0 points sur le terrain (bonus pour une joueuse, à confirmer)                                 | fauteuil manuel renforcé                                                      | championnat, tournois ; 4 quarts-temps de 8 min       | Même modèle à points que le handball ; « essai » au lieu de « but » ; pénalités de temps                                                                                                        | Moyen          |
| 5   | **Basket fauteuil** (IWBF)                                                      | 5                                                           | 1,0 à 4,5 points, au plus 14,0 sur le terrain                                                                             | fauteuil manuel de basket                                                     | championnat, coupe ; 4 quarts-temps de 10 min         | Modèle à points ; paniers à 1, 2 ou 3 points ; **fautes** personnelles et d'équipe au lieu des cartons                                                                                          | Moyen          |
| 6   | **Boccia**                                                                      | individuel, paires ou équipes de 3                          | BC1 à BC5                                                                                                                 | balles, **rampe** (BC3), assistant sportif                                    | tournois par catégorie ; **manches** (« ends »)       | Le match n'oppose plus deux équipes de 4 ou 5 : un joueur ou une paire par côté, score par manche, **assistant** à déclarer. Format de tournoi par classe                                       | Moyen à élevé  |
| 7   | **Cécifoot** et **goalball / torball**                                          | 5 dont un gardien voyant (cécifoot) ; 3 (goalball, torball) | B1 / B2 / B3 (vision)                                                                                                     | masques occultants, ballon sonore                                             | championnat, tournois                                 | Pas de fauteuil : le module Matériel et les transports changent de logique ; nouveaux rôles (guide, appelant)                                                                                   | Moyen à élevé  |
| 8   | **Para hockey sur glace**                                                       | 6 dont un gardien                                           | une seule condition d'éligibilité, sans classes                                                                           | luge, deux crosses à pics                                                     | championnat ; 3 périodes de 15 min                    | Éligibilité simple, mais location de glace, matériel lourd, très peu de clubs en Belgique                                                                                                       | Élevé          |
| —   | Tennis, curling, tir à l'arc, natation adaptés                                  | —                                                           | —                                                                                                                         | —                                                                             | —                                                     | Sports **individuels** ou sans match d'équipe : hors du périmètre de départ                                                                                                                     | Hors champ     |

**Ce qu'on en retient** : trois familles de classification couvrent tout le
tableau.

1. **Classes avec limites** (powerchair football, boccia,
   cécifoot) : une liste de classes, et des règles du type « au plus N joueurs
   de telle classe sur le terrain ».
2. **Points avec plafond** (hockey en fauteuil électrique, handball, rugby, basket) : chaque joueur vaut un
   nombre de points, l'équipe sur le terrain ne dépasse pas un total, avec
   parfois un bonus.
3. **Éligibilité seule** (para hockey sur glace) : le joueur est éligible ou non.

## 3 bis. Ce qui se fait en Belgique (relevé du 06/12/2026)

En Belgique, le handisport dépend des Communautés : la **Ligue Handisport
Francophone** (LHF) en Wallonie-Bruxelles, **G-sport Vlaanderen** en Flandre
(son portail des clubs s'appelle encore Parantee-Psylos ; la reprise du nom est
à confirmer). Le powerchair football a sa propre association,
**BelgiumPowerChairFootball** (ASBL créée le 04/10/2023, Etterbeek), qui
organise le championnat et la coupe de Belgique.

**Ce que la plateforme sait déjà faire pour tous les sports** : les règles de
transfert sont **réglées par chaque fédération** dans l'écran Transferts
(périodes, montants autorisés, plafond, validation par la fédération, périodes
qui reviennent chaque année) ; les licences, l'affiliation et les catégories
d'équipe sont générales. Les transferts **ne demandent donc aucun code par
sport** : chaque fédération saisit ses propres règles.

| Sport                                              | Qui l'organise en Belgique                                                       | Compétitions relevées                                                                                                                                   | Classification                                                                                            | Format                                                                   | Transferts, licences, âges                                                                                                 |
| -------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Powerchair football                                | BelgiumPowerChairFootball ; LHF et Sportéa (« foot-fauteuil », équipe RedWheels) | championnat et coupe de Belgique (Louvain-la-Neuve, 21/03/2026)                                                                                         | PF1 / PF2 (règles FIPFA)                                                                                  | 4 contre 4, 2 × 20 min                                                   | déjà dans la plateforme                                                                                                    |
| Hockey fauteuil électrique                         | G-sport Vlaanderen ; championnat **belge** (Super League, 1re et 2e division)    | saison 2025-2026 en 7 journées ; 2v2 Antwerp Cup, Flanders Cup                                                                                          | 0,5 à 4,5 points, 12 au plus en Super League                                                              | 5 contre 5, 2 × 20 min (2 × 10 en division)                              | **trouvés** : un club par saison, ajout jusqu'à l'avant-dernière journée, saison 1/10–30/6 ; voir l'audit                  |
| Basket en chaise roulante                          | LHF (règles IWBF, lien avec l'AWBB) ; clubs aussi en Flandre et en Allemagne     | 3×3 Open LHF-AWBB, journée 5×5 ; pratique surtout loisir côté francophone                                                                               | 1 à 4,5 points ; **14,5 au plus** sur le terrain selon la LHF (14,0 à l'IWBF)                             | 5 contre 5, 4 × 10 min                                                   | non trouvés (l'AWBB publie des règles de mutation pour le basket valide ; leur application au fauteuil n'est pas vérifiée) |
| Rugby en chaise roulante                           | LHF (classification IWRF)                                                        | calendrier et résultats LHF                                                                                                                             | 0,5 à 3,5 points, **8 au plus** pour les 4 joueurs                                                        | 4 contre 4                                                               | non trouvés                                                                                                                |
| Handball en chaise roulante                        | LHF                                                                              | calendrier et résultats LHF                                                                                                                             | catégories 1 à 4 ; **17 points** au plus à 6, **12** à 4 selon la LHF (11 dans les règles IHF du jeu à 4) | à 6 dont un gardien, 3 × 15 min ; ou à 4                                 | non trouvés                                                                                                                |
| Volley assis                                       | LHF (règles FIVB adaptées, lien avec la Fédération Volley Wallonie-Bruxelles)    | calendrier et résultats LHF                                                                                                                             | éligibilité, plus **2 joueurs « atteinte minimale »** par équipe                                          | 6 contre 6, au meilleur des 5 sets                                       | non trouvés                                                                                                                |
| Boccia                                             | LHF, G-sport Vlaanderen, Sportéa                                                 | championnat de Belgique paires et équipes (Anvers, 21/03/2026), individuel (Hooglede, 9-10/05/2026) ; Challenge francophone D1 et D2 ; championnats LHF | **BC1 à BC5** (BC5 ajoutée récemment), plus une classification « non éligible » pour le loisir            | individuel ou paires en 4 manches, équipes en 6                          | non trouvés                                                                                                                |
| Goalball                                           | LHF                                                                              | championnat national 2025-2026 avec play-offs, Coupe de Belgique (règlement FR-NL), Goalball School Trophy                                              | B1 / B2 / B3, tous masqués                                                                                | 3 contre 3, mixte, 2 × 12 min                                            | non trouvés                                                                                                                |
| Cécifoot                                           | LHF (lien avec l'ACFF)                                                           | calendrier et résultats LHF                                                                                                                             | B1 (masqués) ; B2/B3 ont des règles à part                                                                | 4 joueurs + un gardien voyant, 2 × 20 min, guide derrière le but         | non trouvés                                                                                                                |
| Hockey sur luge                                    | LHF                                                                              | calendrier et résultats LHF                                                                                                                             | éligibilité seule (atteinte permanente des membres inférieurs)                                            | 6 dont un gardien, 3 périodes                                            | non trouvés                                                                                                                |
| Para-hockey (déficience intellectuelle)            | Hockey Wallonie-Bruxelles et LHF, avec Hockey Together                           | championnats provinciaux 2026-2027 (Hainaut, Bruxelles/Brabant wallon, Namur), règlement publié                                                         | classification LHF, détail non lu                                                                         | hockey sur gazon adapté                                                  | non trouvés                                                                                                                |
| Handibasket, handifoot (déficience intellectuelle) | LHF                                                                              | non lues                                                                                                                                                | non lue                                                                                                   | proche du sport valide                                                   | non trouvés                                                                                                                |
| Curling fauteuil, tennis fauteuil, rugby MIXAR     | LHF                                                                              | —                                                                                                                                                       | —                                                                                                         | jeu par manches ou individuel ; MIXAR mêle joueurs valides et handicapés | hors du périmètre de départ                                                                                                |

**Ce que je n'ai pas pu vérifier** : aucune des fédérations handisport ne publie
en ligne ses règles de **transfert**, de **licence** ni ses **catégories
d'âge** par sport ; les pages de la LHF renvoient à son « Espace club » ou à
son secrétariat. Il faudra les demander avant d'ouvrir chaque sport. C'est sans
conséquence pour le code (voir plus haut), mais nécessaire pour préremplir les
règles de la fédération dans la démo.

**Deux leçons pour le modèle** : la Belgique **adapte** les règles
internationales (basket 14,5 au lieu de 14,0 ; handball 12 au lieu de 11), donc
la fédération doit pouvoir changer les valeurs du catalogue ; et un même sport
peut avoir **deux formats** (handball à 4 ou à 6, goalball adapté), donc le
catalogue décrit des **formats** par sport, et la compétition choisit le sien.

## 4. Comment la plateforme devient multi-sport

### 4.1 Où vit le sport

Décisions d'Alex du 06/12/2026 : la plateforme vise les **clubs de handisport**,
à l'**international** ; **un club = un seul sport**, choisi **à la création** ;
une même personne (président, coach) peut être dans **plusieurs clubs** et passe
de l'un à l'autre avec **un seul compte**.

- Chaque **club** a **un** sport (`organization.sport`). Toutes les organisations
  existantes reçoivent le powerchair football. Rien ne change pour Tigerstorms.
- Les **équipes, matchs, tournois et journées de classification** prennent le
  sport de leur club ou de leur fédération : aucune question à l'écran.
- Une **fédération** a, elle aussi, un sport. Une fédération multisport (une
  ligue handisport) est possible plus tard, si un cas réel se présente : elle
  aurait la liste des sports qu'elle encadre, et chacun de ses clubs en
  choisirait un. Ce n'est pas dans les étapes ci-dessous.
- Un **club affilié** a le sport de sa fédération.
- La **classification** d'un joueur va avec le sport : la même personne peut
  être PF2 dans un club de powerchair et BC3 dans un club de boccia. Chaque club
  ayant sa propre fiche de la personne, c'est déjà le cas ; seul le registre
  fédéral reçoit une colonne `sport`.

### 4.1 bis Une personne, plusieurs clubs

Le compte est déjà unique : une personne peut avoir un rôle dans plusieurs
organisations (`organization_membership`, `role_assignment`), et le sélecteur de
contexte de la barre du haut (`app-shell.tsx`) change de club sans se
reconnecter. Ce qui change :

- Le sélecteur montre **le pictogramme et le nom du sport** à côté de chaque
  club, pour qu'un coach de deux clubs sache toujours où il est.
- Une **invitation** dans un deuxième club, reçue à une adresse déjà connue,
  ajoute le rôle au même compte (comportement actuel, vérifié à l'étape 6).
- Les notifications et le résumé de la semaine disent de **quel club** il
  s'agit dès que la personne en a plusieurs.

**Le sélecteur d'espace** (demandé par Alex le 06/12/2026). Aujourd'hui,
changer de club ou de fédération se fait par une liste cachée dans le menu du
profil, et **aucun lien** ne mène de l'application à la console : il faut taper
`/console` ; dans l'autre sens, la console n'offre que « Retour à
l'application ». Proposition :

- Un bouton **« Mes espaces »** toujours visible en haut, à gauche du profil,
  avec le nom et la couleur de l'espace actif. Il n'apparaît que pour une
  personne qui a au moins deux espaces.
- Il liste, en un clic chacun, **tous les espaces de la personne** :
  - **Hub de la plateforme** (seulement pour un gestionnaire de plateforme),
  - chaque **fédération** où elle a un rôle (président, collaborateur),
  - chaque **club** où elle a un rôle, avec son sport et son rôle
    (« Tigerstorms · Powerchair football · Président »).
- Le même bouton est dans la barre du hub, pour revenir à un club ou à une
  fédération **précis**, et non plus seulement « à l'application ».
- Changer d'espace ne demande pas de se reconnecter ; la double
  authentification exigée pour le hub (#185, étape 3) reste demandée en entrant
  dans le hub.
- Le dernier espace utilisé est rouvert à la connexion suivante.
- Raccourci clavier pour les habitués, et une visite guidée d'une étape la
  première fois qu'une personne a deux espaces.

Cas d'Alex : hub ↔ Tigerstorms. Cas d'un **président de fédération** qui est
aussi président ou coach de son club : fédération ↔ club, dans le même bouton.
Ce sélecteur est commun à tous ; il est livré avec l'étape 1 du hub (coquille)
ou, à défaut, avec l'étape 6 de ce chantier.

### 4.2 Le catalogue des sports

Un fichier de code pur, testé, sans base de données :
`src/domains/sports/catalogue.ts`. Chaque sport y décrit, en trois langues :

| Réglage                               | Exemple powerchair football                                      | Exemple basket fauteuil                                 |
| ------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------- |
| Nom, sigle, fédération internationale | Powerchair football, FIPFA                                       | Basket fauteuil, IWBF                                   |
| Vocabulaire                           | terrain, but, gardien, mi-temps                                  | terrain, panier, —, quart-temps                         |
| Joueurs sur le terrain, remplaçants   | 4, dont un gardien ; 8 joueurs sur la feuille                    | 5 ; 12 joueurs sur la feuille                           |
| Classification : famille et valeurs   | classes `PF1`, `PF2`                                             | points de 1,0 à 4,5 par pas de 0,5                      |
| Règle de composition                  | au plus 2 `PF2`                                                  | au plus 14,0 points                                     |
| Déroulé du match                      | 2 × 20 min                                                       | 4 × 10 min                                              |
| Événements de match                   | but, passe, corner, carton jaune, carton rouge, temps mort       | panier 1/2/3 points, faute, faute technique, temps mort |
| Points au classement                  | 3 / 1 / 0                                                        | 2 / — / 1                                               |
| Départage                             | tirs au but                                                      | prolongation de 5 min                                   |
| Discipline                            | cartons et suspensions                                           | fautes (5 = exclusion du match)                         |
| Matériel                              | fauteuil électrique, pare-chocs, batteries ; vitesse max 10 km/h | fauteuil manuel de basket ; pas de vitesse              |
| Postes                                | gardien, défenseur, attaquant                                    | meneur, ailier, pivot                                   |
| Récompenses proposées                 | meilleur buteur, meilleur gardien                                | meilleur marqueur, meilleur rebondeur                   |
| Objets du tableau tactique            | fauteuil, ballon, but                                            | fauteuil, ballon, panier                                |

Une **fédération peut adapter** les valeurs de son sport (comme aujourd'hui les
textes PF1/PF2 et la limite de PF2 des sélections), sans toucher au catalogue :
durée des périodes, points au classement, plafond de points, textes des classes.
Le catalogue donne les valeurs de départ ; la fédération a le dernier mot pour
ses compétitions.

### 4.3 Ce qui reste commun

Membres, familles, inscriptions, cotisations, finances, dons, documents,
calendrier, présences, communication, mails, tâches, déplacements, statistiques
de club, tutoriels, infobulles, droits, hub de plateforme. Seuls les **mots** de
ces écrans peuvent changer (« match » reste « match » ; « but » devient
« panier »), jamais leur fonctionnement.

### 4.4 Les données

- `organization.sport text NOT NULL DEFAULT 'powerchair_football'`.
- Les colonnes de classification gardent leur nom mais **perdent leur liste
  figée** : la valeur est vérifiée par le catalogue du sport, côté serveur, et
  le sport se lit dans l'organisation ; une colonne `sport` est ajoutée au
  registre fédéral (`person_registry`), qui survit aux changements de club.
- `national_team.max_pf2` devient une **règle de composition** générale
  (`lineup_rule jsonb`), remplie à partir de l'ancienne valeur.
- `match_live_event.kind` accepte les événements du sport du match.
- `equipment_chair` garde son nom en base et s'affiche selon le sport
  (« fauteuil électrique », « fauteuil de sport », « luge », « rampe »).
- Toutes les migrations sont **nouvelles** (règle du dépôt) ; chaque donnée
  existante reçoit `powerchair_football`.

## 5. Les parcours qui changent

### 5.1 Inscription et premiers pas

| Profil                                               | Aujourd'hui                                    | Demain                                                                                                                                  |
| ---------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Président d'un **club indépendant** (`/inscription`) | nom, pays, ville, président                    | + « Quel sport pratiquez-vous ? » en premier, avec image et une phrase par sport ; seuls les sports ouverts dans son pays sont proposés |
| Président d'un **club affilié**                      | invité par sa fédération                       | le sport vient de la fédération, sans question                                                                                          |
| **Fédération**                                       | créée en ligne de commande                     | créée depuis le hub (étape 2 du hub) avec son sport                                                                                     |
| **Premiers pas** du club (`src/domains/setup/`)      | 9 étapes                                       | + une étape « Votre sport », déjà cochée, qui montre ce que le sport règle (classification, match, matériel)                            |
| **Coach, joueur, famille, arbitre**                  | parcours d'accueil (`src/domains/onboarding/`) | inchangés ; les textes proposés (« charger les batteries ») viennent du sport                                                           |
| **Visites guidées** (#180)                           | écrites pour le powerchair                     | une phrase par sport là où l'écran dépend du sport (classification, match, matériel)                                                    |

### 5.1 bis Qui choisit le sport, et peut-on le changer ?

Proposition, à valider :

- **Qui choisit** (décidé par Alex le 06/12/2026 : les deux chemins existent) : la personne qui crée l'organisation. Le président d'un club
  indépendant à l'inscription ; la fédération quand elle crée un club affilié
  (son sport, d'office) ; le gestionnaire de plateforme quand il crée une
  fédération ou un club depuis le hub.
- **Changer après coup** : le président le fait lui-même dans Réglages › Club
  **tant qu'aucun match, aucune classification et aucun tournoi n'existe**, avec
  une confirmation qui dit ce qui va changer. Ensuite, seul le **gestionnaire de
  plateforme** peut le faire, depuis le hub, avec une raison écrite au journal :
  les matchs et classifications déjà saisis gardent leur sport d'origine et
  restent lisibles.
- Un club qui veut **un second sport** crée **un second club** (même président,
  même compte).

### 5.2 Navigation

Aucun nouveau menu. Les règles de `docs/NAVIGATION.md` restent. Deux effets :

- Une entrée **disparaît** quand le sport ne s'en sert pas (l'atelier de
  vitesse pour un sport en fauteuil manuel, la classification pour un sport à
  éligibilité seule), comme un module coupé aujourd'hui.
- Le sélecteur de club de la barre du haut montre le sport de chaque club (§4.1 bis).

### 5.3 Hub du gestionnaire de plateforme (`docs/HUB-PLATEFORME.md`, #185)

- **Organisations** : colonne et filtre « Sport » ; la fiche montre le sport.
- **Créer une fédération ou un club** (étape 2 du hub) : choix du sport.
- **Changer le sport** d'un club qui a déjà joué (§5.1 bis), avec raison.
- **Pays** : quels sports sont ouverts à l'inscription dans quel pays.
- **Catalogue des sports** : page en lecture qui montre les réglages de chaque
  sport et le nombre de clubs qui le pratiquent. Un sport « en préparation » est
  visible du gestionnaire et caché à l'inscription.
- **Indicateurs** de l'accueil filtrables par sport.
- **Démo** : un club de démonstration par sport ouvert.

### 5.4 Matchs, tournois, classification

- **Composition d'équipe** : la règle du sport (« au plus 2 PF2 », « au plus
  14,0 points ») est vérifiée à la composition, en direct sur le banc, et pour
  les sélections nationales. L'écran montre le compteur (« 13,5 / 14,0 »).
- **Feuille de match et suivi en direct** : les boutons sont les événements du
  sport ; le PDF de la feuille reprend les mots du sport.
- **Tournois** : les règles par défaut viennent du sport ; la fédération les
  ajuste comme aujourd'hui.
- **Badges de classification** : un même composant affiche une classe (`PF2`,
  `BC3`, `B1`) ou des points (`2,5`).
- **Boccia** : le seul sport du tableau qui oppose des joueurs seuls ou en
  paire. Il demande un écran de match propre (manches, assistant), prévu dans
  son étape, pas avant.

## 6. Les étapes (une PR chacune, vers `main`, la suivante après fusion)

| #   | Étape                                                                                                                                                                                                                                                                     | Ce qui se voit                                            | Risque pour Tigerstorms                                              |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| 0   | **Proposition** : ce document et le ticket                                                                                                                                                                                                                                | rien                                                      | aucun                                                                |
| 1   | **Catalogue des sports** et colonne `organization.sport` (tout à `powerchair_football`)                                                                                                                                                                                   | le sport s'affiche, en lecture, dans les réglages du club | aucun : rien ne change de comportement                               |
| 2   | **Classification générale** : classes, points, éligibilité ; badges, journées, registre, sélections lisent le catalogue                                                                                                                                                   | rien pour le powerchair                                   | faible, couvert par les tests existants                              |
| 3   | **Match et tournoi** : périodes, événements, points, départage, feuille de match, suivi en direct, statistiques                                                                                                                                                           | rien pour le powerchair                                   | moyen : écrans les plus utilisés, tests de bout en bout obligatoires |
| 4   | **Matériel et logistique** : matériel du sport, atelier seulement si le sport a une vitesse limite                                                                                                                                                                        | rien pour le powerchair                                   | faible                                                               |
| 5   | **Mots et nom** : vocabulaire par sport, textes neutres là où « powerchair » n'est pas nécessaire, tableau tactique                                                                                                                                                       | quelques textes reformulés                                | faible                                                               |
| 6   | **Parcours** : choix du sport à l'inscription, options « reprises du powerchair » et bouton « Demander une adaptation » (§7 bis), étape « Votre sport », changement de sport, sport dans le sélecteur de club, textes d'accueil et visites par sport, menu selon le sport | nouvelle question à l'inscription                         | faible                                                               |
| 7   | **Hub** : filtre, catalogue, sports par pays, indicateurs par sport                                                                                                                                                                                                       | dans le hub seulement                                     | aucun                                                                |
| 8   | **Hockey en fauteuil électrique** : audit refait, catalogue, options en doute, club de démonstration et tests                                                                                                                                                             | le hockey s'ouvre à l'inscription                         | aucun                                                                |
| 9   | **Nouveau nom** de la plateforme (§8), si Alex le choisit                                                                                                                                                                                                                 | nom, logo, mails                                          | faible, voir §8                                                      |
| 10+ | Un sport par PR ensuite                                                                                                                                                                                                                                                   | —                                                         | —                                                                    |

**État.** Étapes 0 à 7 fusionnées (PR #190, #200, #203, #206, #208, #211, #215, #218 ; `docs/evolutions/2026-12-0*-multi-sport-*.md`). L'étape 8 se fait en quatre PR : **8a** audit refait et hockey au catalogue, fermé à l'inscription (PR #225, `docs/evolutions/2026-12-09-multi-sport-8a-hockey-catalogue.md`) ; **8b** textes par sport : classes et listes de choix, Guide et Lexique (PR #227, `docs/evolutions/2026-12-09-multi-sport-8b-textes.md`) ; **8c** règles de match du hockey, en deux PR : crosse, but en T et carton vert (PR #228, `docs/evolutions/2026-12-09-multi-sport-8c-hockey-match.md`), puis **8c bis** formats par compétition et composition (plafond de points, crosses à main ; `docs/evolutions/2026-12-09-multi-sport-8c-bis-formats.md`), (PR #233), puis **8c ter** points de pénalité, pénalités au chronomètre, un club par saison (PR #238, `docs/evolutions/2026-12-09-multi-sport-8c-ter-discipline.md`) ; **8d** démo du hockey, test de bout en bout et indicateurs du hub par sport (PR #243, `docs/evolutions/2026-12-09-multi-sport-8d-demo-hockey.md`) ; audit refait le 09/12/2026 avant l'ouverture, rien ne change (`docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md` §0 bis) ; **hockey ouvert à l'inscription le 09/12/2026** sur décision d'Alex (`openForSignup: true`, `docs/evolutions/2026-12-09-multi-sport-8e-ouverture-hockey.md`). **Étape 9** (nouveau nom) commencée le 10/12/2026 sur décision d'Alex, par les textes seulement : écrans, mails, PDF, textes légaux et manifeste disent « Parasport Manager » (`docs/evolutions/2026-12-10-multi-sport-9-nom-textes.md`). Restent, après vérification du domaine et de la marque par Alex : adresse web, expéditeur et DNS des mails, dépôt GitHub, contrat SYLAS. Avec un sport plus tard : mots du fauteuil manuel.

Les étapes 1 à 7 ne changent **rien** pour un club de powerchair football : ce
sont des déménagements derrière le même écran. C'est voulu : la plateforme reste
utilisable à chaque fusion.

## 7. Garde-fous

- Aucun sport n'est ouvert à l'inscription sans club de démonstration, tests de
  bout en bout et relecture de son règlement en vigueur.
- Une valeur de classification inconnue du sport est **refusée** par le serveur,
  jamais rangée « telle quelle ».
- La classification reste une donnée **sportive**, pas médicale (même règle
  qu'aujourd'hui) ; le profil d'accompagnement chiffré ne change pas.
- Le chiffrement des données de santé (#187) et le hub (#185) ne dépendent pas
  de ce chantier ; l'étape 7 se cale après l'étape 2 du hub.

## 7 bis. Règle en cas de doute (décidée par Alex le 06/12/2026)

**Une fonction qui n'est pas confirmée pour un sport n'est pas activée par
défaut pour ce sport.** « Confirmée » veut dire : écrite dans un règlement en
vigueur (fédération belge ou internationale), lu et cité dans l'audit du sport
(`docs/sports/<sport>.md`). Sans source, ou quand les sources se contredisent,
la fonction sort du jeu par défaut du sport et devient une **option** :

1. À l'**inscription** (ou à l'étape « Votre sport » des premiers pas), une
   rubrique « Options reprises du powerchair football » liste ces fonctions,
   décochées, avec une phrase par fonction.
2. Au-dessus de la liste, ce texte (à mettre dans le catalogue de textes, en
   français, néerlandais et anglais) :

   > Ces fonctions ont été conçues pour le powerchair football. Nous ne sommes
   > pas encore sûrs qu'elles conviennent à votre sport. Vous pouvez les activer
   > telles quelles, ou nous écrire pour que nous les adaptions à votre sport.

3. Sous chaque option, et une fois en bas, un bouton **« Demander une
   adaptation »**. Il ouvre un petit formulaire déjà rempli (sport, club,
   fonction) avec une case « Expliquez comment cela se passe chez vous » et un
   envoi de document facultatif (règlement). La demande arrive dans le
   **support du hub** (catégorie « Adaptation à un sport »), et le club voit sa
   réponse dans ses demandes.
4. Le club peut activer ou couper une option plus tard dans Réglages › Club ›
   Votre sport, avec le même texte et le même bouton.
5. Quand une demande aboutit, la fonction adaptée entre dans le catalogue du
   sport, l'audit est mis à jour et l'option disparaît pour les clubs suivants.

**Et chaque sport est audité en entier avant d'ouvrir** : un fichier
`docs/sports/<sport>.md` par sport, avec les sources lues et leur date, les
règles une par une, la confrontation avec chaque écran de la plateforme
(repris, à construire, à vérifier, en doute) et les questions à poser à la
fédération. L'audit est refait juste avant l'ouverture, car les règlements
changent chaque saison. Premier audit : le hockey en fauteuil électrique.

## 8. Un nom plus large

Alex a retenu **ParaClub** le 06/12/2026, sous réserve qu'il soit libre.
**Vérification : il ne l'est pas vraiment.**

- En néerlandais, « paraclub » est un **mot du dictionnaire** : un club de
  parachutistes ([Woorden.org](https://www.woorden.org/woord/paraclub)).
- En Belgique, des clubs de parachutisme portent déjà ce nom :
  [Paraclub Namur](https://www.trip.com/travel-guide/attraction/namur/paraclub-namur-131506781/),
  le [Royal Aero Para Club de Spa](https://www.bestaviation.net/school/royal_aero_para_club_de_spa/).
- `paraclub.com` existe déjà (page en allemand) ; un dépôt GitHub « paraclub »
  existe aussi.
- Je n'ai **pas pu interroger** les registres des noms de domaine (`.be`,
  `.eu`, `.app`) ni les bases de marques (Benelux, EUIPO) depuis mon poste : à
  faire chez un bureau d'enregistrement et sur
  [boip.int](https://www.boip.int/) avant de trancher.

Un nom qui veut dire « club de parachutisme » pour la moitié de la Belgique, et
qu'une recherche mélange avec le parachutisme, n'est pas un bon choix.
**Je recommande de ne pas le prendre.** Pistes suivantes, sans homonyme trouvé
parmi les logiciels de gestion de club (recherche du 06/12/2026) :

| Nom                            | Pour                                                                                      | Contre                                           |
| ------------------------------ | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **Parasport Manager**          | clair, proche du nom actuel, aucun logiciel de ce nom trouvé                              | long, générique, plus difficile à protéger       |
| **Handiclub**                  | parlant en français, simple pour un public peu numérique ; aucun produit de ce nom trouvé | « handi » passe mal en néerlandais et en anglais |
| **Adaptiv**                    | court, international (« adaptive sports »)                                                | ne dit pas « club »                              |
| **Paralink** ou un nom inventé | plus facile à protéger                                                                    | à vérifier un par un                             |

**Décision d'Alex du 06/12/2026 : Parasport Manager.**

Vérifications faites le 06/12/2026 :

- Aucun logiciel de gestion de club nommé « Parasport Manager » trouvé.
- Nom proche à connaître : **ParaManager**, projet de formation des dirigeants
  du sport paralympique mené par le
  [Comité paralympique européen](https://www.europaralympic.org/paramanager)
  (Erasmus+). Ce n'est pas un logiciel, mais le public est le même : à garder
  en tête pour la marque et la communication.
- **Restent à faire par Alex**, que je ne peux pas interroger d'ici : la
  disponibilité des noms de domaine (`parasportmanager.be`, `.eu`, `.com`,
  `.app`) chez un bureau d'enregistrement, et une recherche de marque sur
  [boip.int](https://www.boip.int/) (Benelux) et à l'EUIPO.

Les deux mêmes vérifications (domaines et marques) restent à faire pour le nom
choisi. **Ce qu'un changement de nom implique** (étape 9 ; les textes, le manifeste et les couleurs des mails sont faits le 10/12/2026) :

- **Textes** : « Powerchair Football Manager » apparaît 158 fois dans 137
  fichiers (écrans, mails, PDF, mentions légales), en trois langues.
- **Mails** : nom de l'expéditeur, pied de page, adresse d'envoi ; un nouveau
  domaine demande de refaire SPF, DKIM et DMARC chez Brevo.
- **Application installée** (PWA) : nom, icône, manifeste.
- **Adresse web** : un nouveau domaine ; l'ancien redirige vers le nouveau.
- **Dépôt GitHub** : peut être renommé ; GitHub redirige l'ancienne adresse.
- **Documents officiels** : conditions d'utilisation, vie privée, contrat de
  sous-traitance, factures.
- **Contrat SYLAS** et clés d'API, **logo** et référence du design.

## 8 bis. Ce qu'on reprend de Sportéa

[Sportéa](https://www.sportea.be) (ancienne FéMA, 2000, nom actuel depuis 2025) est la fédération du **sport adapté** reconnue par la Fédération
Wallonie-Bruxelles : environ 125 clubs et 3 800 membres, tous handicaps et
maladies chroniques, dont le **foot-fauteuil** (équipe des RedWheels) et la
boccia. Ce n'est pas un logiciel : c'est un site de fédération. Idées utiles :

| Chez Sportéa                                                                                                                                                                               | Reprise dans la plateforme                                                                                       | Étape |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ----- |
| « Le sport s'adapte à toi » : trouver un sport, puis un club                                                                                                                               | page publique « Trouver un club » par sport, région et type de handicap, alimentée par les clubs qui l'acceptent | 7     |
| Filtre par **type de handicap** (moteur, sensoriel, cognitif, mental, psychique, cardiaque, maladie chronique, polyhandicap)                                                               | champ facultatif « publics accueillis » sur la fiche publique du club                                            | 6     |
| Affiliation d'un club en ligne : ASBL ou association de fait, compte bancaire propre, statuts et règlement acceptés, lien avec une institution (SRA, SRJ, SAJA), vérification par l'équipe | mêmes questions dans la demande de club indépendant, case « club lié à une institution »                         | 6     |
| Cotisation fédérale simple (10 € par club et par membre et par an) avec assurance incluse                                                                                                  | déjà possible dans les affiliations ; montrer le PDF d'assurance de la fédération au club                        | 7     |
| Calendrier filtrable par province, sport et type (championnat, tournoi, journée découverte, initiation, stage) avec prix « membre »                                                        | types d'activité et prix membre/non-membre dans le calendrier fédéral                                            | 7     |
| Activités pour **institutions** (écoles, centres de jour)                                                                                                                                  | profil « institution » à étudier plus tard, hors de ce chantier                                                  | —     |
| Ton : « c'est au sport de s'adapter à la personne »                                                                                                                                        | phrase d'accueil possible pour le nouveau nom                                                                    | 9     |

Sportéa est aussi une **organisation à contacter** : elle est dans la liste des
prospects (`docs/prospects/organisations-handisport.csv`).

## 8 ter. Carnet de prospects du hub

Le hub n'a **pas** de carnet de prospects aujourd'hui : le carnet de contacts
existant (`src/domains/crm/`) appartient à **chaque club** (sponsors,
fournisseurs), et `docs/HUB-PLATEFORME.md` l'avait mis de côté (« non repris
pour l'instant »). **Alex l'a validé le 06/12/2026** : il entre dans le hub (ticket #185), sur le
modèle du carnet « Prospects / Clients » de PRET.

En attendant, les organisations trouvées pendant ce travail sont rangées dans
`docs/prospects/organisations-handisport.csv` (18 lignes : fédérations
belges, clubs, fédérations partenaires et internationales), prêtes à être
importées. **Seulement des organisations et leurs informations publiques** :
aucun nom de personne, aucune adresse e-mail ni aucun téléphone personnels,
pour rester dans le RGPD. Une colonne `a_verifier` dit ce qui reste à confirmer.

## 9. Décisions et questions

Décisions d'Alex du 06/12/2026 :

- Clubs de handisport, visée internationale ; un club, un seul sport ; une
  personne peut passer d'un club à l'autre avec le même compte.
- Le sport se choisit à la création, par les deux chemins (hub et président).
- Changement de sport : règle du §5.1 bis acceptée.
- Premier sport ouvert : **le hockey en fauteuil électrique** (audit :
  `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md`).
- Règle en cas de doute : §7 bis.
- Nom : **Parasport Manager** (ParaClub déconseillé après vérification, §8).

Décidé ensuite :

- Carnet de prospects du hub : **oui** (Alex, 06/12/2026), confié au chantier du hub (#185).
- Sélecteur d'espace hub ↔ club ↔ fédération : **oui** (§4.1 bis).

## Sources

- Basket fauteuil, plafond 14,0 points : [IWBF, classification](https://iwbf.org/our-sport/classification)
- Rugby fauteuil, 0,5 à 3,5 points, plafond 8,0 : [IPC, classification du rugby fauteuil](https://paralympic.org/wheelchair-rugby/classification)
- Handball fauteuil à 4, plafond 11 points, 2 sets de 10 min : [IHF, règles du jeu à 4](https://www.ihf.info/sites/default/files/2026-07/09D%20-%20Rules%20of%20the%20Game_Wheelchair%20Handball_4-a-side_E.pdf)
- Boccia, classes BC1 à BC5, championnats belges : [LHF, boccia](https://www.handisport.be/sport/boccia/)
- Sports de la LHF : [LHF, tous les sports](https://www.handisport.be/competition-handisport/tous-les-sports/) ; [basket](https://www.handisport.be/sport/basket-en-chaise-roulante/), [rugby](https://www.handisport.be/sport/rugby-en-fauteuil-roulant/), [handball](https://www.handisport.be/sport/handball/), [volley assis](https://www.handisport.be/sport/volley-assis/), [goalball](https://www.handisport.be/sport/goalball/), [cécifoot](https://www.handisport.be/sport/cecifoot/), [hockey sur luge](https://www.handisport.be/sport/hockey-sur-luge/), [para-hockey](https://www.handisport.be/sport/para-hockey/), [foot fauteuil](https://www.handisport.be/sport/foot-fauteuil/)
- Flandre : [G-sport Vlaanderen, nouvelles et résultats](https://www.gsportvlaanderen.be/nieuws-en-resultaten?doelgroep=fys-r)
- Powerchair en Belgique : [BelgiumPowerChairFootball (fiche d'entreprise)](https://busibee.be/en/1000763252-belgiumpowerchairfootball), [championnat et coupe 2026 (UCLouvain)](https://www.uclouvain.be/fr/peps/news/belgium-powerchair-football-championship-cup)
- Hockey en fauteuil électrique : voir les sources de `docs/sports/HOCKEY-FAUTEUIL-ELECTRIQUE.md`
- Sportéa : [accueil](https://www.sportea.be), [à propos](https://www.sportea.be/a-propos), [s'affilier](https://www.sportea.be/s-affilier), [trouver un club](https://www.sportea.be/trouver-un-club), [calendrier](https://www.sportea.be/calendrier-des-activites)
- Classifications des sports en fauteuil : [Wheelchair sport classification (Wikipédia)](https://www.wikipedia.org/wiki/Wheelchair_sport_classification)
