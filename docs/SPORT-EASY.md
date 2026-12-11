# Ce que Sport Easy fait et que Powerchair Manager pourrait reprendre

Alex a envoyé le 10/12/2026 sept captures de Sport Easy, l'application que les Tigers Storm utilisent aujourd'hui. Ce document compare chaque écran à Powerchair Manager (PCM), dit ce qui existe déjà, ce qui existe à moitié et ce qui manque, puis propose des étapes. Une étape = une pull request ; le suivi est dans le ticket « Reprendre les bonnes idées de Sport Easy ».

Rien n'est repris côté buvette ni caisses (exclu depuis le début). On reprend des **idées** (ce que l'écran permet, comment il se lit), pas l'apparence de Sport Easy.

## 1. Ce qu'on voit sur les captures

| Capture | Écran Sport Easy         | En bref                                                                                                                                                                                                                                                                            |
| ------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1       | Calendrier               | Deux blocs « Terminés » / « À venir ». Chaque carte : date en colonne à gauche, titre, lieu, heure, nombre de présents. Un match montre sa compétition et sa journée (« Championnat BPCF – #5 »).                                                                                  |
| 2       | Fiche d'un entraînement  | Onglets Info / Présences / Chat. En tête : « 3 participants · 4 en attente de réponse ». Heure de **rendez-vous** (10 h 45) distincte du début (11 h). Adresse complète et lien « Carte ». Bloc « Tâches » : confier une tâche à un ou plusieurs joueurs pour cet événement.       |
| 3       | Fiche d'un match         | Mêmes onglets plus « Composition ». Bloc « Live » : saisir les statistiques pendant le match et les partager.                                                                                                                                                                      |
| 4       | Statistiques joueurs     | Pastilles de filtre Tous / Buts / Passes / Homme du match / Notes. Tableau : joués, victoires, nuls, défaites, buts, passes, homme du match, note moyenne, max, min, cartons, cinq derniers résultats. Première colonne (le joueur) figée. **Légende des sigles sous le tableau.** |
| 5       | Présences                | Vues Résumé / Par événement / Par tâche. Colonnes groupées par couleur : invitations, présences, absences…                                                                                                                                                                         |
| 6       | Accueil des statistiques | Une grande carte par compétition (Championnat de Belgique, Championnat BPCF, Coupe de Belgique), puis « Mes statistiques », « Stats d'équipe », « Stats joueurs ».                                                                                                                 |
| 7       | « Autres »               | Réglages des événements rangés en une liste : lieux, adversaires, tâches, votes et notes de match, membres concernés, présences, inscriptions, accès. Puis le centre d'aide.                                                                                                       |

Partout : une barre basse à cinq onglets (Calendrier, Messages, Membres, Statistiques, Autres) et un en-tête avec le logo du club, les notifications et la photo de profil.

## 2. Comparaison, élément par élément

Relevé sur `main` (e2bc687) le 10/12/2026.

### Calendrier

| Élément                                        | PCM aujourd'hui                                                                                                              | État    |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------- |
| Vue en liste sur téléphone                     | Oui : sous 760 px le calendrier s'ouvre en « Liste » (`calendar.tsx`, `EventList` dans `calendar-board.tsx`), jour par jour. | Existe  |
| Lieu et équipe sur chaque ligne                | Oui : type · équipe · lieu sous le titre.                                                                                    | Existe  |
| Nombre de réponses sur chaque ligne            | Oui, en texte (« x présents, y absents… ») à droite.                                                                         | Existe  |
| Blocs « Terminés » / « À venir »               | Non : la liste montre une période (mois, semaine) sans séparer le passé du futur.                                            | Partiel |
| Compétition et journée sur la carte d'un match | Le match a `competition` (texte libre) mais la ligne du calendrier ne l'affiche pas, et la journée (« #5 ») n'existe pas.    | Partiel |
| Date en colonne, gros chiffre                  | Non : l'heure est à gauche, le jour est un titre de groupe. Question de mise en forme seulement.                             | Partiel |

### Fiche d'un événement

| Élément                                     | PCM aujourd'hui                                                                                                                                               | État    |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Détails, programme, invitations             | Oui, en sections (`event-sheet-details`, `-program`, `-invitations`).                                                                                         | Existe  |
| Compteurs « participants / en attente »     | Oui, mais en une ligne de texte dans la section Invitations, pas en tête.                                                                                     | Partiel |
| **Heure de rendez-vous** distincte du début | Non : `calendar_event` n'a que début et fin. Les déplacements ont des arrêts avec heure (`trip_stop`), pas les entraînements ni les matchs à domicile.        | Manque  |
| Adresse et lien carte                       | Oui : lien OpenStreetMap (`mapLink`).                                                                                                                         | Existe  |
| Tâches de l'événement                       | La table `task` a `event_id` et la tâche renvoie vers l'événement, mais **la fiche de l'événement ne montre pas ses tâches** et ne permet pas d'en créer une. | Partiel |
| Onglets Info / Présences / Chat             | Sections empilées, pas d'onglets.                                                                                                                             | Partiel |
| Discussion propre à l'événement             | Non : les fils sont `direct`, `team` ou `parents`, jamais liés à un événement.                                                                                | Manque  |

### Fiche d'un match

| Élément                     | PCM aujourd'hui                                                                                                                                               | État                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Composition                 | Oui, et plus poussée : titulaires, numéros, points de classification, blocages (licence, fauteuil, suspension), publication programmée (`match-journey.tsx`). | Existe (PCM devant) |
| Saisie en direct et partage | Oui : écran « Terrain » (`/matches/[id]/terrain`, `match_live_event` : buts, cartons, changements) et page publique `/live/[jeton]`.                          | Existe              |
| Avant / jour J / après      | Oui (convocation, check-list matériel, déplacement).                                                                                                          | Existe (PCM devant) |

### Statistiques

| Élément                                                            | PCM aujourd'hui                                                                                                      | État    |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ------- |
| Buts, passes, minutes, cartons par joueur                          | Oui, en classements séparés (`statistics/game.ts` : buteurs, passeurs, minutes, cartons).                            | Existe  |
| **Un seul tableau par joueur** avec joués / V / N / D              | Non : pas de victoires-nuls-défaites par joueur, pas de tableau unique.                                              | Partiel |
| Forme (cinq derniers résultats) par joueur                         | Non.                                                                                                                 | Manque  |
| **Homme du match** et **notes de match** (vote, moyenne, max, min) | Non : aucune donnée de vote ni de note.                                                                              | Manque  |
| Légende des sigles sous le tableau                                 | Non : les en-têtes sont abrégés sans explication.                                                                    | Manque  |
| Première colonne figée au défilement horizontal                    | Pas sur ces tableaux.                                                                                                | Manque  |
| Filtres en pastilles                                               | Les filtres existent (saison, équipe, période) mais en listes déroulantes.                                           | Partiel |
| Accueil par compétition                                            | Un graphe « par compétition » existe ; pas d'entrée par compétition. La compétition est un texte libre sur le match. | Partiel |
| « Mes statistiques » pour un joueur ou un parent                   | La fiche joueur montre présences et matchs ; l'entrée Statistiques est réservée au staff et aux coachs (`menu.ts`).  | Partiel |

### Présences

| Élément                                      | PCM aujourd'hui                                                          | État   |
| -------------------------------------------- | ------------------------------------------------------------------------ | ------ |
| Résumé par joueur                            | Oui : onglet « Statistiques » de Présences, plus l'alerte de décrochage. | Existe |
| Par événement                                | Oui : onglet « Saison » (grille).                                        | Existe |
| Par tâche (qui a fait quoi, combien de fois) | Non.                                                                     | Manque |

### Réglages et navigation

| Élément                               | PCM aujourd'hui                                                                                                                    | État    |
| ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------- |
| Lieux                                 | Oui (`/venues`, lieux partagés).                                                                                                   | Existe  |
| Adversaires                           | Texte libre sur le match (ou équipe de la fédération). Pas de carnet d'adversaires (lieu habituel, contact, bilan des rencontres). | Partiel |
| Tâches types                          | Oui (`task_template`, préréglages). Pas de **rotation** d'une tâche sur les événements (goûter, lessive des maillots…).            | Partiel |
| Votes et notes de match               | Non.                                                                                                                               | Manque  |
| Barre basse                           | Oui, 4 entrées selon le rôle (`bottomNav`). Le joueur n'y a ni Messages ni Statistiques.                                           | Partiel |
| En-tête logo · notifications · profil | Oui (`app-shell.tsx`).                                                                                                             | Existe  |

## 3. Ce que PCM fait mieux

Composition avec points de classification et blocages, parcours d'un match avant / jour J / après, déplacements et covoiturage, finances ASBL, inscriptions, documents, fédération. Rien de cela n'est dans les captures : Sport Easy reste une application d'équipe, PCM une application de club et de fédération.

## 4. Idées de forme qui rendent l'application plus facile à comprendre

1. **Expliquer chaque sigle sous le tableau** (« J : matchs joués, V : victoires… »). Gratuit, et c'est ce qui manque le plus à nos tableaux de statistiques.
2. **Les chiffres qui comptent en grand, en tête** : « 3 participants · 4 en attente » avant tout le reste de la fiche.
3. **Séparer le passé du futur** dans la liste du calendrier : on vient presque toujours pour ce qui arrive.
4. **Onglets sur la fiche d'un événement** quand elle devient longue (Infos / Présences / Tâches) plutôt que des sections empilées.
5. **Filtres en pastilles** quand il y a cinq choix ou moins : on voit tous les choix sans ouvrir de menu.
6. **Première colonne figée** dans les tableaux larges sur téléphone : on sait toujours de quel joueur on lit la ligne.
7. **Une seule liste « Plus »** qui range les réglages par sujet, comme l'écran « Autres ». PCM a déjà rangé son menu (`docs/NAVIGATION.md`) ; il s'agit seulement de l'entrée « Menu » de la barre basse sur téléphone.

Ces règles s'ajoutent à `docs/NAVIGATION.md` et `docs/DESIGN.md` au fil des étapes qui les appliquent.

## 5. Étapes proposées

Par ordre d'intérêt pour le club. Le 10/12/2026, Alex a validé les étapes 1 à 6 ; l'ordre de réalisation est décrit au §6.

| Étape | Contenu                                                                                                                                                                                                                                          | Taille  |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| 1     | **Fiche d'événement plus claire** : heure de rendez-vous (nouvelle colonne, reprise dans la liste, le flux iCal et les rappels), compteurs en tête, tâches de l'événement visibles et créables depuis la fiche.                                  | Moyenne |
| 2     | **Calendrier en liste** : blocs « À venir » / « Terminés », compétition et journée sur la ligne d'un match, nombre de présents en icône.                                                                                                         | Petite  |
| 3     | **Tableau des joueurs** : un seul tableau (joués, V, N, D, buts, passes, cartons, forme), légende des sigles, première colonne figée, filtres en pastilles. « Mes statistiques » ouvert au joueur et au parent (ses propres chiffres seulement). | Moyenne |
| 4     | **Homme du match et notes** : vote des joueurs ou note du coach après le match, fenêtre de vote, colonnes MVP / moyenne / max / min dans le tableau de l'étape 3.                                                                                | Moyenne |
| 5     | **Tâches tournantes** : une tâche type répartie automatiquement sur les événements d'une équipe (goûter, lessive, transport), et vue Présences « par tâche ».                                                                                    | Moyenne |
| 6     | **Carnet d'adversaires et compétitions** : adversaires enregistrés (lieu, contact, bilan), compétitions choisies dans une liste, accueil des statistiques par compétition.                                                                       | Moyenne |
| 7     | **Discussion d'un événement** : un fil par événement, ouvert aux invités. À décider avec soin : les règles de la messagerie (mineurs, parents) s'appliquent.                                                                                     | Grande  |

## 6. Décisions

- **10/12/2026** : Alex choisit de commencer par l'étape 1 (fiche d'événement plus claire). Les autres étapes attendent son choix, une à la fois.
- **Étape 1, faite** (même PR que ce document) :
  - L'heure de rendez-vous est rangée en **minutes avant le début** (`calendar_event.meet_minutes_before`, migration 0177, de 5 à 240, vide = pas de rendez-vous), pas en heure fixe : un événement déplacé ou une semaine recopiée garde son écart. Le formulaire propose 10, 15, 20, 30, 45 min, 1 h, 1 h 30 et 2 h.
  - Elle s'affiche en vert en tête des faits de la fiche, sur la ligne de la liste (« Rendez-vous à 17:45 ») et dans l'abonnement iCal (`DESCRIPTION`), car un agenda de téléphone ne montre que l'heure de début. Une modification envoyée sans ce champ le garde ; la vider l'enlève.
  - La fiche commence par trois grands chiffres : présents, en attente de réponse (sans réponse ou incertains), absents. La ligne détaillée avec « Relancer » reste dans Invitations.
  - Le lien « Voir sur la carte » (OpenStreetMap) est sur la fiche, à côté de l'adresse ; il n'était que dans le formulaire.
  - Les tâches de l'événement s'affichent sur sa fiche (`GET /api/tasks?event=`), avec la même règle que le tableau des tâches : ceux qui planifient les voient toutes, les autres seulement celles qui leur sont confiées. Ceux qui planifient en ajoutent une en deux champs (titre, personnes invitées), rangée dans la catégorie « Événements » et datée du jour de l'événement.
- **10/12/2026, après la fusion de l'étape 1** : Alex valide tout le reste (rendez-vous, homme du match et notes, présences par tâche, tâches tournantes bâties sur les tâches existantes pour que tout reste centralisé, V/N/D et forme par joueur, adversaires et compétitions enregistrés, statistiques visibles par le joueur) et les quatre idées de forme (légende sous chaque tableau, calendrier « À venir » / « Terminés », filtres en pastilles, colonne des noms figée). Il laisse l'ordre à Claude, une PR par étape. Ordre retenu : 3, 2, 4, 5, 6. L'étape 7 (discussion d'un événement) n'est pas faite tant qu'Alex ne la demande pas.
- **Étape 3, faite** :
  - Le tableau des joueurs (Statistiques, en tête de page) réunit joués, victoires, nuls, défaites, buts, passes, minutes, cartons et la forme sur les cinq derniers matchs (pastilles V, N, D, de la plus ancienne à la plus récente). Une victoire se compte au score du match, que le joueur ait marqué ou non ; un match dont le score n'est que proposé ne compte pas.
  - Le classement se choisit par des pastilles (Tous, Buts, Passes, Minutes, Cartons) au lieu d'un menu déroulant ; « Cartons » ne garde que les joueurs qui en ont reçu et le dit quand il n'y en a aucun.
  - Les en-têtes sont des sigles (`abbr` avec le mot entier pour le lecteur d'écran) expliqués dans une légende sous le tableau. La colonne des noms reste fixe quand le tableau défile sur téléphone (`.data-table.sticky-first`).
  - « Mes statistiques » (`/statistics/mine`, menu « Mon espace ») montre au joueur ses propres chiffres, et au parent ceux de ses enfants suivis : bilan, forme, chiffres par compétition, cinq derniers matchs. Rien d'un autre joueur n'y apparaît. La page suit le module « Statistiques » du club ; elle n'existe pas pour une fédération.
- **Étape 2, faite** :
  - La vue Liste du calendrier se range en deux blocs : « À venir » (dans l'ordre, ce qui est en cours compris) puis « Terminés » (le plus récent d'abord). Le serveur les lit à part (`GET /api/calendar?all=true&part=upcoming|past`), chacun par pages de 100 avec son propre bouton (« Afficher plus », « Voir les plus anciens ») : avant, la liste partait du plus ancien événement du club, et le prochain entraînement pouvait être en troisième page.
  - La ligne d'un événement qui porte un match montre sa compétition (ou, à défaut, Championnat, Coupe, Tournoi, Match amical), et une fois le match joué son résultat en pastille (« Victoire 3-1 », « Nul », « Défaite »). Les matchs de la période se lisent en une seule requête.
  - Les réponses s'affichent en trois chiffres avec une icône (présents, absents, sans réponse) ; la phrase entière reste lue par le lecteur d'écran.
  - La « journée » d'un championnat n'est pas affichée : PCM ne la range pas encore. Elle viendra avec l'étape 6 (compétitions enregistrées) si elle y trouve sa place.
  - La fenêtre « Événements du jour » du mois reste une liste simple, sans les deux blocs.
- **Étape 4, faite** :
  - **Homme du match** : chaque joueur aligné sur un match joué vote pour un coéquipier du même match, jamais pour lui-même ; un parent vote pour son enfant aligné. Le vote est ouvert du moment où le match est joué jusqu'à trois jours après le coup d'envoi, et se change jusque-là (`match_vote`, migration 0178). La fenêtre se lit sur le match : aucune colonne à tenir à jour, aucune tâche planifiée.
  - Le staff voit le décompte tout de suite ; les joueurs le voient à la clôture. L'élu est celui qui a le plus de voix (les ex æquo partagent le titre, il faut au moins une voix). Le journal note qu'un vote a eu lieu, jamais pour qui.
  - **Notes du coach** : de 1 à 10 par joueur aligné (`match_player.rating`), posées par ceux qui gèrent l'équipe, dans l'étape « Après » du match. Un joueur (ou son parent) ne voit que sa propre note, sur le match et dans « Mes statistiques » ; les notes des autres restent au staff.
  - **Tableau des joueurs** : quatre colonnes de plus (HM : fois élu homme du match, vote clos seulement ; Note, N+, N- : moyenne, meilleure et moins bonne note) et une pastille « Homme du match » pour trier. « Mes statistiques » montre le nombre d'élections, la note moyenne et, sur chaque match récent, la note et le titre.
- **Étape 5, faite** :
  - Une **tâche tournante** (`task_rotation`, migration 0180) est un modèle : un titre (« Goûter », « Lessive des maillots »), une équipe, les types d'événements concernés (tous si aucun n'est coché), le nombre de personnes par événement (1 à 5) et la liste de ceux qui se relaient (au plus 60, membres actifs du club).
  - Comme Alex l'a demandé, il n'y a pas de système à part : « Répartir » crée sur chaque événement à venir de l'équipe une **tâche ordinaire** de la catégorie « Événements », liée à l'événement, datée de son jour et confiée à la personne choisie. Elle se coche, se commente et se réattribue comme les autres, apparaît sur la fiche de l'événement (étape 1), et la personne reçoit la notification habituelle. Une clé (`rotation:<modèle>:<événement>`) empêche de donner deux fois la même tâche pour un événement.
  - Le tour revient à qui l'a eu **le moins souvent**, puis à qui l'a eu **il y a le plus longtemps**, puis dans l'ordre de la liste. Qui a répondu « absent » à l'événement est sauté. Les événements annulés sont ignorés.
  - À la création, les 8 prochaines semaines sont réparties d'office ; ensuite, un bouton « Répartir les 8 prochaines semaines » couvre les événements ajoutés depuis. Aucune tâche planifiée ne tourne en arrière-plan.
  - Les **présences « par tâche »** de Sport Easy deviennent le tableau « Qui a fait quoi » de chaque modèle : tours reçus, tours faits (tâche cochée) et date du dernier tour, par personne. Les prochains tours s'affichent au-dessus.
  - Le bloc « Tâches tournantes » est replié sous le tableau des tâches, réservé à ceux qui planifient dans un club (`GET/POST /api/tasks/rotations`, 403 pour les autres, absent pour une fédération). « Arrêter » archive le modèle et garde les tâches déjà données.
- **Étape 6, faite** :
  - Les adversaires et les compétitions deviennent des **fiches du club** (`club_opponent`, `club_competition`, migration 0181), et un match les désigne par leur identifiant (`match.opponent_id`, `match.competition_id`). Les colonnes texte `match.opponent` et `match.competition` restent, comme nom affiché recopié depuis la fiche : une cinquantaine d'écrans les lisent, et les réécrire tous n'aurait rien changé pour l'utilisateur.
  - Le formulaire d'un match garde ses deux champs, avec la liste des noms déjà connus. Un nom connu reprend sa fiche, un nouveau nom en crée une : il n'y a pas d'écran à remplir avant de saisir un match. Deux orthographes qui ne diffèrent que par la casse ou les espaces (« fc  lions », « FC Lions ») sont la même fiche. Choisir une compétition connue reprend son type (championnat, coupe…).
  - La reprise a créé une fiche par nom déjà saisi, avec l'orthographe du match le plus récent, et a relié tous les matchs. Les amicaux entre clubs et les matchs recopiés d'un tournoi sont reliés de la même façon.
  - Sous la liste des matchs, deux blocs repliés réservés à qui gère les matchs (`GET/POST /api/matches/registry`) : le **carnet des adversaires** (ville, personne de contact, e-mail, téléphone, notes, bilan J/V/N/D et buts, dernier et prochain match) et les **compétitions** (type, nombre de matchs, bilan, dernière journée). Renommer une fiche renomme tous ses matchs ; un nom déjà pris est refusé, et on **fusionne** alors les deux fiches (les matchs passent sur l'une, l'autre disparaît). Archiver retire le nom des propositions ; un match qui le renomme le fait revenir.
  - La **journée** d'un championnat (`match.matchday`, 1 à 99) se saisit dans le formulaire et s'affiche « J5 » à côté de la compétition, sur la ligne du match et dans le calendrier (question laissée ouverte à l'étape 2).
  - Statistiques, onglet Jeu : la carte « Compétitions » montre, sous le bilan par type, le bilan de chaque compétition de la liste ; la carte « Adversaires » regroupe enfin les orthographes d'un même club.
