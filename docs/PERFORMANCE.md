# Vitesse de navigation entre les écrans

Alex trouve le passage d'un écran à l'autre trop lent (09/12/2026). Ce document dit où part le temps, ce qui a été décidé et dans quel ordre on l'améliore. Une étape = une pull request ; le suivi est dans le ticket #230 « Accélérer la navigation entre les écrans ».

## 1. Comment un écran s'ouvre aujourd'hui

Un clic dans le menu enchaîne, l'un après l'autre :

1. **Une demande au serveur pour la page** (charge utile RSC). Toutes les pages sont dynamiques : la mise en page lit la session et le nonce de sécurité (`src/proxy.ts`). Next ne les précharge donc pas ; l'ancien écran reste affiché tant que cette réponse n'est pas revenue.
2. **Le code de l'écran** (fichiers JavaScript), s'il n'est pas déjà dans le navigateur.
3. **Les données de l'écran** : la page est un composant client qui appelle une ou plusieurs routes `/api/…` une fois affiché. Chaque appel vérifie la session puis enchaîne ses requêtes SQL **l'une après l'autre**, dans une transaction.
4. En plus, à chaque écran, **le menu relisait ses propres données** dès qu'elles avaient plus de 30 s (espace de travail) ou 1 min (compteurs) : `/api/workspace`, `/api/dashboard`, `/api/notifications`, `/api/news`, `/api/tasks`.

En production, chaque requête SQL est un aller-retour entre Vercel (Francfort) et Neon (Francfort), et chaque appel peut tomber sur une fonction froide qui doit d'abord ouvrir sa connexion chiffrée à la base. Neon, en offre gratuite, se met en veille après 5 minutes sans activité : la première demande qui suit attend son réveil.

## 2. Mesures (09/12/2026)

L'aperçu Vercel n'est pas joignable depuis l'environnement de travail de Claude. Les mesures sont donc faites sur un build de production local, avec des latences réalistes ajoutées : **1,5 ms dans chaque sens vers la base** (un proxy TCP, soit ~3 ms par requête SQL) et **40 ms de réseau côté navigateur**. Données de démo (`npm run demo:seed`), compte président. Les durées absolues sont donc plus basses qu'en ligne ; ce qui compte, c'est le nombre d'allers-retours et leur enchaînement, qui sont les mêmes.

### Requêtes SQL par appel (président, démo)

| Appel | Requêtes SQL | Qui l'appelle |
| --- | ---: | --- |
| `/api/dashboard` | **79** | l'accueil, et le menu pour ses compteurs |
| `/api/notifications?brief=1` | **67** | la cloche |
| `/api/documents` | 45 | Documents |
| `/api/equipment` | 42 | Matériel |
| `/api/communication` | 31 | Communication |
| `/api/dues` | 28 | Cotisations |
| `/api/matches` | 26 | Matchs |
| `/api/people` | 23 | Joueurs, Coachs, Réglages |
| `/api/trips` | 23 | Déplacements |
| `/api/workspace?brief=1` | 21 | le menu |
| `/api/news` | 6 | le menu (badges « Nouveau ») |

Une route simple coûte déjà ~6 requêtes (session, contexte, transaction). Avec les données de démo, l'accueil de 79 requêtes prend ~280 ms à lui seul ; avec un vrai club (plus d'événements, d'équipes, de joueurs), il grandit, car une partie se répète **par événement** (voir étape 2).

### Ce qui coûte, par ordre d'importance

1. **Le menu relit ~170 requêtes en même temps que l'écran.** Toutes les minutes de navigation, l'écran ouvert partageait le serveur et ses 5 connexions à la base avec l'accueil complet et la cloche, lus pour trois compteurs. Exemple mesuré : Contacts, 124 ms seul, 385 ms avec les lectures du menu.
2. **L'accueil (`/api/dashboard`) et la cloche (`/api/notifications`) sont lourds** : requêtes en série, dont une partie répétée par événement de l'agenda (présents, registre ouvert).
3. **Des écrans s'ouvrent en cascade** : un premier appel, puis d'autres qui attendent sa réponse. Présences : 3 appels `/api/attendance` jusqu'à ~900 ms ; Statistiques : 5 appels `/api/statistics/club` qui démarrent après ~430 ms ; Réglages : `people` et `governance` après `workspace` ; Collectes : `contacts` après `fundraising`.
4. **Deux allers-retours au minimum par écran** (la page, puis ses données), parce que les données sont lues par le navigateur après l'affichage.
5. **Index** : 40 clés étrangères utilisées dans des recherches n'ont pas d'index en premier rang. La plupart sont des colonnes d'auteur (`created_by`) sans importance ; quelques-unes servent à chaque demande (`organization_membership(user_id)`, `active_context(user_id)`, `club_person(person_id)`, `task(responsible_user_id)`, `task(event_id)`). Invisible sur la démo, sensible quand les tables grossissent.
6. **Hébergement** (réglages d'Alex, hors code) : veille de Neon, adresse de connexion « pooled », Fluid Compute de Vercel. Voir §5.

### Temps d'ouverture des écrans du menu (président, 28 écrans)

Du clic à la dernière donnée reçue, latences ajoutées comme ci-dessus.

| Version | Médiane | Moyenne | Pire écran |
| --- | ---: | ---: | ---: |
| Avant (main, 09/12) | 359 ms | 376 ms | 1 068 ms (Présences) |
| Essai refusé : `loading.tsx` | 451 ms | 474 ms | 1 105 ms |
| Étape 1 | **248 ms** | **297 ms** | 919 ms (Présences) |

### Étape 2 : l'accueil et les compteurs du menu

Requêtes SQL par appel (démo, après lecture de l'espace de travail) et chargement complet de l'accueil (médiane de 5, latences ajoutées) :

| | Président | Coach | Parent |
| --- | ---: | ---: | ---: |
| `/api/dashboard` avant | 79 | 44 | 68 |
| `/api/dashboard` après | 71 | 36 | 46 |
| Compteurs du menu avant (accueil complet) | 79 | 44 | 68 |
| Compteurs du menu après (`?only=todos`) | **26** | **20** | **24** |
| Accueil complet avant | 627 ms | 579 ms | 590 ms |
| Accueil complet après | 594 ms | 535 ms | 546 ms |

La démo n'a que 5 événements dans les 14 jours : sur un vrai club, l'écart grandit avec le nombre d'événements (avant, 2 requêtes par événement de l'agenda, plus 3 par événement pour un joueur ou un parent, chacune relisant tout l'annuaire du club). Lecture du menu avec 3 ms par requête : 276 ms → 89 ms.

### Étape 3 : la cloche

Requêtes SQL de `/api/notifications?brief=1` (démo, après lecture de l'espace de travail) :

| | Président | Coach | Parent |
| --- | ---: | ---: | ---: |
| Avant | 67 | 30 | 71 |
| Après | **23** | **19** | **30** |

La cloche vérifie, pour chaque notification, que la personne peut encore voir ce qu'elle désigne. Ces vérifications relisaient les mêmes droits (rôle, équipes, enfants représentés) pour chacune des 100 dernières notifications.

### Étape 4 : Présences

L'écran Présences montre toutes les séances de la saison (ou de la période choisie). Avant, il lisait pour **chaque séance** son registre, ses invitations, son journal et ses candidats, et refaisait les contrôles de droits pour chaque séance et chaque joueur.

| `/api/attendance` (président, saison de la démo) | Requêtes SQL | Temps de réponse |
| --- | ---: | ---: |
| Avant | 104 | 354 ms |
| Après | **34** | **210 ms** |

Registres, invitations et journaux (100 dernières lignes par séance, comme avant) se lisent en trois requêtes pour toute la période ; les candidats des séances que la personne gère en une (`audiences`, `src/domains/calendar/access.ts`) ; les contrôles de droits répétés passent par `sameReadsOnce`. L'écart grandit avec le nombre de séances.

### Étape 4 bis : les écrans en cascade

Relevé du §2 après l'étape 1 : la plupart des écrans lancent leurs lectures ensemble. Deux attendaient une réponse avant d'envoyer la suite :

- **Statistiques** : l'entrée du menu menait à `/statistics`, qui ne fait que renvoyer vers `/statistics/club`. Un aller-retour complet avant même que l'écran commence à lire ses graphiques (les lectures partaient à ~440 ms). Le menu et l'accueil pointent maintenant directement sur `/statistics/club` (`landing`, `src/components/menu.ts`) ; l'entrée reste surlignée sur tous les onglets, et l'ancienne adresse redirige toujours.
- **Réglages** : l'espace de travail, puis seulement ensuite les personnes et la gouvernance du club. Le menu a déjà lu l'espace de travail résumé (étape 1) : s'il dit « club », les trois lectures partent ensemble (`readSettings`, `src/components/settings.tsx`). L'espace de travail complet décide toujours : si ce n'est pas un club, les réponses anticipées sont ignorées.

Écrans du menu (président, médiane de 3 passages, même banc) :

| | Statistiques | Réglages | Médiane des 28 écrans |
| --- | ---: | ---: | ---: |
| Après l'étape 1 | 569 ms | 384 ms | 248 ms |
| Après les étapes 2 à 5 et 4 bis | **211 ms** | **153 ms** | **159 ms** |

Les autres lectures en second (échéances d'argent du calendrier, contacts des collectes, réservations des salles, fils des transferts) servent des blocs secondaires : l'écran s'affiche avant elles. Laissées telles quelles.

### Étape 5 : les index

Sept index sur des colonnes que l'accueil, la cloche, Présences et le menu lisent à chaque demande, et qu'aucun index existant ne couvrait par leur début (migration `0174_navigation_indexes.sql`) :

| Index | Lu par |
| --- | --- |
| `organization_membership(user_id)` | l'espace de travail et le choix du profil, à chaque écran |
| `club_person(person_id)` | les profils de la personne (`ownProfiles`) |
| `team_membership(profile_id)` | les équipes d'un joueur (droits du calendrier et des présences) |
| `guardian_relationship(organization_id, subject_profile_id)` | les responsables d'un enfant (droits, invitations) |
| `attendance_invitation(organization_id, profile_id)` | les invitations d'une personne |
| `attendance_history(register_id, created_at DESC)` | le journal d'une séance (100 dernières lignes) |
| `task(event_id)` | les tâches d'un événement |

Sur la démo, ces tables tiennent en quelques pages et PostgreSQL les lit en entier aussi vite : aucun écart mesurable. L'effet apparaît avec la taille d'un vrai club après quelques saisons (historique des présences, invitations), où chacune de ces lectures parcourait toute la table. Aucune donnée ne change ; un index s'ajoute sans bloquer les écritures plus que le temps de sa construction, très court à cette taille.

### Étape 6 : lire l'écran dès le survol du lien

Après les étapes 1 à 5, un écran du menu passe encore par deux allers-retours en série : la page elle-même (le composant serveur, 75 à 130 ms après le clic sur le banc), puis seulement ensuite ses lectures `/api/*` (encore 50 à 170 ms). Entre le moment où la souris se pose sur une entrée et le clic, il s'écoule en général 100 à 300 ms pendant lesquelles rien ne part.

Ce que fait l'étape 6 (`IntentLink`, `src/components/intent-link.tsx` ; `warmScreen`, `src/lib/shared-fetch.ts`) :

- **La page** : quand la souris reste 60 ms sur une entrée du menu, un onglet de section ou la barre du bas (ou qu'un doigt la touche, ou que le clavier l'atteint), Next précharge la page entière (`prefetch`).
- **Les données** : chaque écran retient les adresses qu'il a lues dans les 2 secondes suivant le clic qui l'a ouvert (adresses seulement, jamais les réponses ; dans l'onglet, `sessionStorage`, 8 adresses au plus par écran). À la prochaine intention d'y aller, ces mêmes lectures partent tout de suite ; l'écran, quand il les demande, reçoit la réponse déjà en route au lieu d'en envoyer une seconde.

Garde-fous :

- une réponse anticipée ne sert **qu'une fois**, et seulement dans les **4 secondes** : au-delà, l'écran relit lui-même ;
- **toute modification** faite dans l'application, et tout changement de profil, efface les réponses anticipées (même signal que le cache du menu) : un écran n'affiche jamais une donnée plus ancienne que celle qu'il aurait lue ;
- les lectures du menu (priorité basse), la connexion, les nouvelles et les signalements ne sont jamais anticipés ;
- **la déconnexion efface** ce qui a été appris, pour la personne suivante sur le même onglet ;
- la page préchargée par Next peut avoir jusqu'à 5 minutes, ce qui est sans effet ici : les pages sont minces et toutes les données passent par les lectures `/api/*`, elles-mêmes fraîches.

Écrans du menu (président, 27 écrans, médiane et 90e centile des passages 2 à 4 ; le premier passage sert à apprendre) :

| Survol avant le clic | Médiane | 90e centile |
| --- | ---: | ---: |
| aucun (clavier, lien direct) | 150 ms | 250 ms |
| 100 ms | **43 ms** | 133 ms |
| 250 ms | **21 ms** | 29 ms |

Ce qui ne gagne rien : la **première** visite d'un écran dans l'onglet (rien n'est encore appris), un téléphone sans survol (le toucher ne laisse que quelques dizaines de millisecondes d'avance), et Présences (~210 ms), dont les lectures sont longues en elles-mêmes.

Coût : une souris qui s'arrête sur une entrée sans cliquer fait faire à l'écran les lectures d'une visite (deux à quatre appels `/api/*` en moyenne) et le rendu de sa page. Le seuil de 60 ms écarte une souris qui ne fait que traverser le menu ; on pourra le porter à 100 ms si la charge du serveur le demande.

### Mesure du 13/12/2026 : avec une base vraiment distante

Alex trouve le site en ligne toujours lent : plusieurs secondes par page. Le banc du §2 mettait la base à 1,5 ms par sens ; or, en ligne, chaque requête SQL traverse le réseau entre la fonction Vercel et Neon (chiffrement, regroupeur de connexions), et l'aperçu est protégé : Claude ne peut pas l'ouvrir pour le mesurer. Même banc, base portée à **10 ms par sens (20 ms par requête)** :

| Appel (président, démo) | Requêtes SQL | Durée |
| --- | ---: | ---: |
| `/api/calendar` (un mois, 7 événements) | 95 | 2 030 ms |
| `/api/dashboard` (accueil) | 74 | 1 570 ms |
| `/api/tasks` | 54 | 1 160 ms |
| `/api/documents` | 45 | 960 ms |
| `/api/matches` | 29 | 640 ms |
| `/api/dashboard?only=todos` (compteurs du menu) | 26 | 570 ms |
| `/api/seasons/plan` | 25 | 550 ms |
| tout appel connecté (session, compte, profil) | 3 | 60 ms |

La durée suit le nombre de requêtes, presque exactement : **une requête en série coûte un aller-retour**, et c'est ce qui fait les secondes en ligne. Écrans du menu : médiane 592 ms, accueil et calendrier 2,5 s chacun. Avec 50 ms par aller-retour, l'accueil dépasserait 5 s.

Ce qui reste à faire, dans l'ordre du gain :

- **calendrier** : dix requêtes par événement (documents, participants, programme, registre, déplacement, historique…) ;
- **documents** : six requêtes par document ; **tâches** : onze insertions une à une à chaque lecture (tâches automatiques) ;
- **accueil** : une trentaine de blocs lus l'un après l'autre dans la même connexion.

### Mesurer en ligne : la carte « Vitesse » du hub

Le banc local ne dit pas combien coûte **une** requête en ligne : 2 ms (fonction et base à Francfort), 20 ms, ou 90 ms si la base des aperçus était ailleurs. Il ne voit pas non plus les démarrages à froid. Le site se mesure donc lui-même :

- chaque lecture de l'API (`GET`, au passage de `principal`, `src/lib/http.ts`) compte ses requêtes et le temps passé à attendre la base (`src/lib/request-timing.ts`, branché sur le pool de `src/lib/db.ts`), puis laisse **une ligne** dans `request_timing` une fois sa réponse partie (`after`) : l'adresse sans identifiant ni paramètre, les durées, le nombre de requêtes, « à froid » ou non, la région. Rien de personnel ; les lignes de plus de 7 jours s'effacent au fil des écritures ;
- dans le hub, **Erreurs et mails › Vitesse › Mesurer maintenant** (`src/domains/console/speed.ts`) montre la région du serveur, l'hôte de la base (sans son nom propre) et s'il passe par le regroupeur de connexions, le temps d'une requête maintenant, celui d'une nouvelle connexion, puis les lectures des dernières 24 heures adresse par adresse : médiane, 9 sur 10, part de la base, nombre de requêtes, démarrages à froid.

Lecture : si « une requête » vaut quelques millisecondes et que les pages restent lentes, la cause est ailleurs (démarrages à froid, réveil de la base) ; si elle vaut 20 ms ou plus, chaque requête en série compte, et les étapes 7 à 9 sont le bon levier.

### Étape 7 : le calendrier en une requête par sorte d'information

`eventDetails` (`src/domains/calendar/service.ts`) lit pour toute la période, en une requête chacun : documents, participants, personnes concernées (`audiences` de l'étape 4), présences, programme, groupes invités, registre, salle à réserver, déplacement, historique. Les droits sont toujours vérifiés événement par événement, sur ces lignes, comme avant. Les réponses de `/api/calendar` sont identiques octet pour octet avant et après, pour le président, un coach et un parent (mois, liste à venir, liste passée).

| Base à 20 ms par requête | Avant | Après |
| --- | ---: | ---: |
| `/api/calendar`, un mois (requêtes SQL) | 95 | **37** |
| `/api/calendar`, un mois (durée) | 2 030 ms | **820 ms** |
| Écran Calendrier (clic → données affichées) | 2 490 ms | **1 270 ms** |

Le nombre de requêtes ne dépend plus du nombre d'événements : un test d'intégration le vérifie (`calendar.integration.ts`).

### Étape 8 : documents et tâches

- **Documents** : `documentView` (`src/domains/documents/service.ts`) lisait signatures, versions, historique, partages et tâches ouvertes document par document (six requêtes chacun). Ces lectures se font maintenant pour toute la page, une requête par sorte. Les versions d'un document d'une autre organisation restent limitées à la version courante, comme avant.
- **Tâches** : à chaque ouverture, `syncSources` (`src/domains/tasks/sources.ts`) tentait d'insérer chaque tâche automatique (onze INSERT, presque tous sans effet). Il lit d'abord en une requête les clés déjà présentes et n'insère que les manquantes.

| Base à 20 ms par requête | Avant | Après |
| --- | ---: | ---: |
| `/api/documents` (requêtes SQL) | 45 | **30** |
| `/api/tasks` (requêtes SQL) | 54 | **44** |

Réponses identiques avant et après pour le président, un coach et un parent. Tests : `documents.integration.ts` (même nombre de requêtes avec 1 et 5 documents) et `todo-sources-dropout.integration.ts` (aucun INSERT à la seconde synchronisation).

### Étape 9 : l'accueil lu une fois au lieu de deux

Au chargement complet d'une page, l'accueil lisait `/api/dashboard` deux fois : d'abord sans saison, puis avec `?season=` dès que les données du menu arrivaient, alors que c'était la même saison, celle que le serveur prend par défaut. Les graphiques des statistiques et la page Équipes faisaient pareil. Ces écrans ne nomment plus la saison que si elle diffère de la saison par défaut (`defaultSeasonId`, comme `scopedHref`) : l'adresse ne change plus quand le menu arrive.

| Base à 20 ms par requête, 40 ms de réseau | Avant | Après |
| --- | ---: | ---: |
| Accueil, chargement complet, président | 3 100 ms | **2 650 ms** |
| Accueil, chargement complet, coach | 1 850 ms | **1 415 ms** |
| Accueil, chargement complet, parent | 1 920 ms | **1 470 ms** |

Test : `home.spec.ts` vérifie qu'un chargement de l'accueil ne lit `/api/dashboard` qu'une fois.

Reste l'accueil lui-même : 74 lectures courtes en série dans une même transaction (une par bloc). Les lancer en parallèle demande plusieurs connexions et perd l'instantané commun ; les regrouper demande de réécrire le calcul bloc par bloc. On attend les temps réels de la carte « Vitesse » pour décider si cela vaut le coût.

## 3. Décisions

- **Pas d'écran de chargement par route (`loading.tsx`).** Essayé et mesuré : l'adresse change bien tout de suite, mais React retient le nouvel écran ~300 ms après avoir montré l'attente (pour éviter un clignotement), et l'écran ne commence à lire ses données qu'après. Tout devient plus lent de ~100 ms. À la place, l'entrée de menu cliquée montre tout de suite un trait animé (`useLinkStatus`, `src/components/link-pending.tsx`) jusqu'à l'arrivée de l'écran, qui affiche ensuite son propre squelette.
- **Le menu garde ses données 5 minutes** entre deux écrans (au lieu de 30 s et 1 min). Elles sont relues de toute façon après chaque modification faite dans l'application, après un changement de profil et au retour sur l'onglet. Conséquence acceptée : une notification envoyée par quelqu'un d'autre peut mettre jusqu'à 5 minutes à apparaître dans la cloche si l'on ne fait rien.
- **Les lectures du menu passent après celles de l'écran** (`priority: "low"`, `sharedFetch(url, maxAge, true)`).
- **Les compteurs du menu ont leur lecture légère** (étape 2) : `/api/dashboard?only=todos` calcule exactement les mêmes compteurs que l'accueil (même fonction `computeFor`, mode `light`), sans chiffres, agenda, échéances ni cartes. Un test d'intégration vérifie que les deux donnent les mêmes à-faire. Sur l'accueil, le menu reprend la lecture complète que la page vient de faire (`peekShared`) au lieu d'en envoyer une seconde.
- **Les profils d'une personne se lisent directement** (`ownProfiles`, étape 2) : ses propres fiches et les enfants qu'elle représente, au lieu de tout l'annuaire du club filtré ensuite. Même résultat, et `canRead` accepte cet ensemble déjà lu quand il parcourt plusieurs événements.
- **Le jour d'un événement pour compter les coachs présents** se lit à l'heure de Bruxelles dans la base (`starts_at::date`), comme le reste du calendrier ; avant, il dépendait du fuseau du serveur.
- **Une même lecture n'est faite qu'une fois pendant un contrôle de droits** (étape 3) : `sameReadsOnce` (`src/lib/sql.ts`) enveloppe la connexion le temps de la vérification des notifications et rend le résultat déjà obtenu pour un `SELECT` identique (même texte, mêmes valeurs). Il ne vit que le temps d'un appel, ne garde que des lectures et laisse passer toute écriture : rien n'est partagé entre deux personnes ni deux demandes. Choisi plutôt que de réécrire chaque règle de droits en version « par lot », qui aurait dupliqué les règles de sécurité.
- **Une entrée de menu ne mène pas à une page qui redirige** (étape 4 bis) : le lien va directement à la page d'arrivée (`landing`), la route de l'entrée reste la même pour le surlignage, les compteurs et la visite guidée. Un test vérifie qu'aucune autre entrée ne mène à une simple redirection.
- **L'écran se lit dès que la personne montre l'intention de l'ouvrir** (étape 6) : souris posée 60 ms, doigt, clavier. Les réponses anticipées servent une fois, dans les 4 secondes, et toute modification les efface ; seules les adresses sont retenues, jamais les données, et la déconnexion les oublie.
- **Une liste ne lit pas ses détails ligne par ligne** (étape 7) : en ligne, chaque requête en série coûte un aller-retour vers la base. Une liste lit chaque sorte de détail pour toutes ses lignes en une requête (`= ANY($1)`), puis vérifie les droits ligne par ligne sur ce qu'elle a lu. Un test compte les requêtes avec 1 et 5 éléments.
- **On ne met pas en cache côté serveur ce qui dépend de la session.** Les gains viennent de moins d'allers-retours, pas d'un cache partagé (règle de sécurité de `docs/PRODUCTION.md`).

## 4. Étapes

| Étape | Contenu | État |
| --- | --- | --- |
| 1 | Retour immédiat au clic dans le menu ; le menu ne relit plus ses données à chaque écran ; ses lectures passent après celles de l'écran | fusionnée (#231) |
| 2 | Compteurs du menu sans l'accueil complet (route légère) ; accueil sans requêtes répétées par événement ; profils de la personne lus sans tout l'annuaire | fusionnée (#236) |
| 3 | Cloche (`/api/notifications?brief=1`) : les droits ne sont relus qu'une fois par appel | fusionnée (#240) |
| 4 | Présences : registres, invitations, journaux et candidats lus pour toute la période en quelques requêtes | fusionnée (#242) |
| 4 bis | Écrans en cascade : Statistiques sans redirection, Réglages en parallèle | fusionnée (#247) |
| 5 | Index sur les colonnes lues à chaque demande (migration 0174) | fusionnée (#245) |
| 6 | Données lues dès le survol du lien, en même temps que la page (un seul aller-retour perçu) | fusionnée (#253) |
| 7 | Calendrier : détails des événements lus pour toute la période (95 → 37 requêtes) | fusionnée (#273) |
| 7 bis | Mesure en ligne : chaque lecture note ses temps, carte « Vitesse » du hub (migration 0185) | fusionnée (#274) |
| 8 | Documents (détails par document) et Tâches (tâches automatiques insérées ensemble) | fusionnée (#275) |
| 9 | Accueil, statistiques et équipes lus une fois au chargement (saison par défaut non nommée) | PR ouverte |
| 10 | Accueil : 74 lectures en série, à paralléliser ou regrouper selon les temps en ligne | à décider |

Chaque étape refait la mesure du §2 (même méthode) et l'ajoute au tableau.

## 5. Côté hébergement (réglages d'Alex, pas de code)

À vérifier dans les tableaux de bord, car Claude n'y a pas accès :

- **Neon** : l'adresse `DATABASE_URL` des aperçus et de la production doit être l'adresse **pooled** (le nom d'hôte contient `-pooler`), qui garde les connexions ouvertes entre deux fonctions. La mise en veille après 5 minutes est imposée par l'offre gratuite : la première page après une pause attend le réveil de la base (une demi-seconde à une seconde).
- **Vercel** : *Fluid Compute* activé (réglage par défaut des nouveaux projets) : une même fonction sert plusieurs demandes et garde sa connexion à la base, ce qui évite la plupart des démarrages à froid. Les fonctions restent à Francfort (`vercel.json`), à côté de la base.

## 6. Refaire la mesure

1. `npm run db:local` ou PostgreSQL local, `npm run db:migrate`, `npm run demo:seed`, `npm run build`.
2. Ajouter la latence vers la base : un petit proxy TCP qui retarde chaque paquet de 1,5 ms dans chaque sens (10 ms depuis le 13/12, plus proche d'une base en ligne) (port 5433 vers 5432), et lancer `next start` avec `DATABASE_URL` sur le port 5433.
3. Compter les requêtes SQL d'un appel : `log_min_duration_statement = 0` dans PostgreSQL, puis compter les lignes `execute` et `statement:` du journal pendant un `curl` avec le cookie de session.
4. Temps d'ouverture : script Playwright qui se connecte, applique 40 ms de latence réseau (`Network.emulateNetworkConditions`), clique chaque entrée du menu et note la fin de la dernière requête lancée par l'écran.
