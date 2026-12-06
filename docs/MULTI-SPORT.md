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

| #   | Sport                                                                           | Équipe sur le terrain                                       | Classification                                                                                                            | Matériel                                                     | Compétition                                     | Ce que ça change                                                                                                                                                  | Coût          |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | **Foot fauteuil électrique** (France, FFH) et powerchair football d'autres pays | 4 dont un gardien                                           | PF1 / PF2, au plus 2 PF2                                                                                                  | fauteuil électrique, pare-chocs                              | championnat, coupe, tournois                    | Le **même sport** : seulement la fédération, le pays et quelques mots                                                                                             | Très faible   |
| 2   | **Hockey en fauteuil électrique** (e-hockey, powerchair hockey)                 | 5 dont un gardien                                           | classes propres au sport (PH1 / PH2 selon l'IWAS, limites à confirmer)                                                    | fauteuil électrique, crosse ou crosse en T fixée au fauteuil | championnat, tournois ; 3 périodes de 15 min    | Nouvelle liste de classes, 3 périodes, pénalités de temps au lieu des cartons, crosses dans le matériel. Fauteuils, atelier, transports **réutilisés tels quels** | Faible        |
| 3   | **Handball fauteuil à 4** (IHF)                                                 | 4                                                           | classes 1 à 4 en **points**, au plus 11 points sur le terrain (9 à trois, 6 à deux) ; règle sur la présence d'une joueuse | fauteuil **manuel** de sport                                 | championnat, tournois ; 2 sets de 10 min        | Classification **en points** avec plafond ; fauteuils manuels (pas de batterie ni de limite de vitesse)                                                           | Moyen         |
| 4   | **Rugby fauteuil**                                                              | 4                                                           | 0,5 à 3,5 points, au plus 8,0 points sur le terrain (bonus pour une joueuse, à confirmer)                                 | fauteuil manuel renforcé                                     | championnat, tournois ; 4 quarts-temps de 8 min | Même modèle à points que le handball ; « essai » au lieu de « but » ; pénalités de temps                                                                          | Moyen         |
| 5   | **Basket fauteuil** (IWBF)                                                      | 5                                                           | 1,0 à 4,5 points, au plus 14,0 sur le terrain                                                                             | fauteuil manuel de basket                                    | championnat, coupe ; 4 quarts-temps de 10 min   | Modèle à points ; paniers à 1, 2 ou 3 points ; **fautes** personnelles et d'équipe au lieu des cartons                                                            | Moyen         |
| 6   | **Boccia**                                                                      | individuel, paires ou équipes de 3                          | BC1 à BC4                                                                                                                 | balles, **rampe** (BC3), assistant sportif                   | tournois par catégorie ; **manches** (« ends ») | Le match n'oppose plus deux équipes de 4 ou 5 : un joueur ou une paire par côté, score par manche, **assistant** à déclarer. Format de tournoi par classe         | Moyen à élevé |
| 7   | **Cécifoot** et **goalball / torball**                                          | 5 dont un gardien voyant (cécifoot) ; 3 (goalball, torball) | B1 / B2 / B3 (vision)                                                                                                     | masques occultants, ballon sonore                            | championnat, tournois                           | Pas de fauteuil : le module Matériel et les transports changent de logique ; nouveaux rôles (guide, appelant)                                                     | Moyen à élevé |
| 8   | **Para hockey sur glace**                                                       | 6 dont un gardien                                           | une seule condition d'éligibilité, sans classes                                                                           | luge, deux crosses à pics                                    | championnat ; 3 périodes de 15 min              | Éligibilité simple, mais location de glace, matériel lourd, très peu de clubs en Belgique                                                                         | Élevé         |
| —   | Tennis, curling, tir à l'arc, natation adaptés                                  | —                                                           | —                                                                                                                         | —                                                            | —                                               | Sports **individuels** ou sans match d'équipe : hors du périmètre de départ                                                                                       | Hors champ    |

**Ce qu'on en retient** : trois familles de classification couvrent tout le
tableau.

1. **Classes avec limites** (powerchair football, hockey électrique, boccia,
   cécifoot) : une liste de classes, et des règles du type « au plus N joueurs
   de telle classe sur le terrain ».
2. **Points avec plafond** (handball, rugby, basket) : chaque joueur vaut un
   nombre de points, l'équipe sur le terrain ne dépasse pas un total, avec
   parfois un bonus.
3. **Éligibilité seule** (para hockey sur glace) : le joueur est éligible ou non.

## 4. Comment la plateforme devient multi-sport

### 4.1 Où vit le sport

- Chaque **organisation** (club ou fédération) déclare **le ou les sports**
  qu'elle pratique. Par défaut : un seul, le powerchair football, pour toutes
  les organisations existantes. Rien ne change pour Tigerstorms.
- Chaque **équipe** a **un** sport, choisi parmi ceux du club. Quand le club n'a
  qu'un sport, la question n'apparaît jamais à l'écran.
- Les **matchs, compétitions, tournois et journées de classification** prennent
  le sport de leur équipe ou de leur fédération.
- Un **club affilié** ne peut ouvrir que les sports de sa fédération (une
  fédération multisport, comme une ligue handisport, en déclare plusieurs).
- La **classification** d'un joueur est **par sport** : la même personne peut
  être PF2 en powerchair football et BC3 en boccia.

Pourquoi pas « un sport par organisation » tout court ? Parce que les ligues
handisport belges sont multisport, et que des clubs omnisports existent. Le
coût de prévoir l'équipe dès le départ est faible ; le coût de le rajouter plus
tard serait une migration de toutes les tables de match. L'écran, lui, reste
simple : un club d'un seul sport ne voit aucune différence.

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

- `organization.sports text[]` (défaut `{powerchair_football}`), `team.sport`.
- Les colonnes de classification gardent leur nom mais **perdent leur liste
  figée** : la valeur est vérifiée par le catalogue du sport, côté serveur, et
  une colonne `sport` est ajoutée là où la valeur se lit
  (`player_sport_profile`, `classification_session`, `person_registry`).
- `national_team.max_pf2` devient une **règle de composition** générale
  (`lineup_rule jsonb`), remplie à partir de l'ancienne valeur.
- `match_live_event.kind` accepte les événements du sport du match.
- `equipment_chair` garde son nom en base et s'affiche selon le sport
  (« fauteuil électrique », « fauteuil de sport », « luge », « rampe »).
- Toutes les migrations sont **nouvelles** (règle du dépôt) ; chaque donnée
  existante reçoit `powerchair_football`.

## 5. Les parcours qui changent

### 5.1 Inscription et premiers pas

| Profil                                               | Aujourd'hui                                    | Demain                                                                                                                                 |
| ---------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Président d'un **club indépendant** (`/inscription`) | nom, pays, ville, président                    | + « Quel sport pratiquez-vous ? » avec image et une phrase par sport ; seuls les sports ouverts dans son pays sont proposés            |
| Président d'un **club affilié**                      | invité par sa fédération                       | le sport vient de la fédération ; s'il y en a plusieurs, la fédération coche ceux du club                                              |
| **Fédération**                                       | créée en ligne de commande                     | créée depuis le hub (étape 2 du hub) avec son ou ses sports                                                                            |
| **Premiers pas** du club (`src/domains/setup/`)      | 9 étapes                                       | + une étape « Votre sport » en tête, cochée d'office quand il n'y en a qu'un, qui montre ce que le sport règle (classification, match) |
| **Coach, joueur, famille, arbitre**                  | parcours d'accueil (`src/domains/onboarding/`) | inchangés ; les textes proposés (« charger les batteries ») viennent du sport                                                          |
| **Visites guidées** (#180)                           | écrites pour le powerchair                     | une phrase par sport là où l'écran dépend du sport (classification, match, matériel)                                                   |

### 5.2 Navigation

Aucun nouveau menu. Les règles de `docs/NAVIGATION.md` restent. Deux effets :

- Une entrée **disparaît** quand le sport ne s'en sert pas (l'atelier de
  vitesse pour un sport en fauteuil manuel, la classification pour un sport à
  éligibilité seule), comme un module coupé aujourd'hui.
- Un club **multisport** voit un sélecteur de sport en haut des écrans Équipes,
  Matchs et Classification seulement, jamais ailleurs.

### 5.3 Hub du gestionnaire de plateforme (`docs/HUB-PLATEFORME.md`, #185)

- **Organisations** : colonne et filtre « Sport » ; la fiche montre les sports.
- **Créer une fédération ou un club** (étape 2 du hub) : choix du ou des sports.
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

| #   | Étape                                                                                                                            | Ce qui se voit                                            | Risque pour Tigerstorms                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------- |
| 0   | **Proposition** : ce document et le ticket                                                                                       | rien                                                      | aucun                                                                |
| 1   | **Catalogue des sports** et colonnes `sports` / `sport` (tout à `powerchair_football`)                                           | le sport s'affiche, en lecture, dans les réglages du club | aucun : rien ne change de comportement                               |
| 2   | **Classification générale** : classes, points, éligibilité ; badges, journées, registre, sélections lisent le catalogue          | rien pour le powerchair                                   | faible, couvert par les tests existants                              |
| 3   | **Match et tournoi** : périodes, événements, points, départage, feuille de match, suivi en direct, statistiques                  | rien pour le powerchair                                   | moyen : écrans les plus utilisés, tests de bout en bout obligatoires |
| 4   | **Matériel et logistique** : matériel du sport, atelier seulement si le sport a une vitesse limite                               | rien pour le powerchair                                   | faible                                                               |
| 5   | **Mots et nom** : vocabulaire par sport, textes neutres là où « powerchair » n'est pas nécessaire, tableau tactique              | quelques textes reformulés                                | faible                                                               |
| 6   | **Parcours** : choix du sport à l'inscription, étape « Votre sport », textes d'accueil et visites par sport, menu selon le sport | nouvelle question à l'inscription                         | faible                                                               |
| 7   | **Hub** : filtre, catalogue, sports par pays, indicateurs par sport                                                              | dans le hub seulement                                     | aucun                                                                |
| 8   | **Premier nouveau sport ouvert**, avec club de démonstration et tests                                                            | le sport choisi par Alex                                  | aucun                                                                |
| 9+  | Un sport par PR ensuite ; **club multisport** activé à l'écran quand un club en a besoin                                         | —                                                         | —                                                                    |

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

## 8. Questions ouvertes (posées à Alex le 06/12/2026)

1. Quels sports viser en premier après le powerchair football ?
2. Un club peut-il pratiquer plusieurs sports, ou un sport par club suffit-il
   pour l'instant (le modèle le permet dans les deux cas) ?
3. Garder le nom « Powerchair Manager », ou un nom neutre pour la plateforme
   avec « Powerchair » comme première édition ?
4. Les sports en fauteuil manuel (basket, rugby, handball) entrent-ils dans le
   périmètre, ou seulement les sports en fauteuil électrique au début ?

## Sources

- Basket fauteuil, plafond 14,0 points : [IWBF, classification](https://iwbf.org/our-sport/classification)
- Rugby fauteuil, 0,5 à 3,5 points, plafond 8,0 : [IPC, classification du rugby fauteuil](https://paralympic.org/wheelchair-rugby/classification)
- Handball fauteuil à 4, plafond 11 points, 2 sets de 10 min : [IHF, règles du jeu à 4](https://www.ihf.info/sites/default/files/2026-07/09D%20-%20Rules%20of%20the%20Game_Wheelchair%20Handball_4-a-side_E.pdf)
- Boccia, classes BC1 à BC4 : [IPC, classification de la boccia](https://paralympic.org/boccia/classification)
- Hockey en fauteuil électrique, 5 joueurs, 3 périodes de 15 min : [Power hockey (Wikipédia)](https://en.wikipedia.org/wiki/Power_hockey), [GB Powerhockey, guide de classification](https://gbpowerhockey.org/wp-content/uploads/2023/05/Guide-to-Classification.pdf)
- Classifications des sports en fauteuil : [Wheelchair sport classification (Wikipédia)](https://www.wikipedia.org/wiki/Wheelchair_sport_classification)
