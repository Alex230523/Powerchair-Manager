# Chiffrement des données de santé : proposition

Proposition du 06/12/2026, demandée par Alex : « une clé de chiffrement pour tout ce qui
est santé, comme dans PRET ». Ce document décrit ce qui est déjà chiffré, ce qui ne l'est
pas encore, et comment arriver à une clé à part, qu'on peut faire tourner, sans perdre
une seule donnée. Aucune ligne de code ne change dans cette étape.

Suivi : ticket « Chiffrement des données de santé : suivi des étapes ».
Référence lue (lecture seule) : PRET, `src/server/crypto/` et `prisma/encrypt-medical.ts`
(commit `63ed2e8`).

---

## 1. Le constat en une phrase

**Powerchair Manager chiffre déjà l'essentiel de la santé, mais avec une clé qui n'en est
pas une** : elle est dérivée de `BETTER_AUTH_SECRET`, le secret des sessions. Le jour où
l'on change ce secret (c'est ce que dit de faire `PRODUCTION.md` en cas de fuite), toutes
les fiches de santé, tous les documents et tous les mails en file deviennent illisibles,
pour toujours. Le chantier consiste donc moins à « ajouter » du chiffrement qu'à lui donner
**sa propre clé**, un **format versionné** et une **procédure de rotation**, puis à
chiffrer les quelques champs restés en clair.

---

## 2. Ce que fait PRET

| Sujet         | Ce que fait PRET                                                                                                                                                                                                                             |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Algorithme    | AES-256-GCM, un vecteur d'initialisation aléatoire de 12 octets par valeur, signature de 16 octets. Deux « Arachides » n'ont jamais le même chiffré.                                                                                         |
| Format        | `enc:v1:<iv>:<tag>:<données>` en base64. **Versionné dès le début** pour permettre une rotation (« écrire en v2, lire les deux »).                                                                                                           |
| Clé           | Une variable à elle, `PRET_FIELD_KEY` : 32 octets en base64 (`openssl rand -base64 32`). Rien d'autre ne s'en sert.                                                                                                                          |
| Démarrage     | Sans clé, le déploiement s'arrête et le serveur refuse de démarrer, en le disant. Une clé de mauvaise taille aussi.                                                                                                                          |
| Bonne clé ?   | Au déploiement, une valeur chiffrée par colonne est déchiffrée (`key-check.ts`) : une sauvegarde restaurée avec une autre clé est refusée **avant** d'écrire quoi que ce soit, sinon la base finirait avec deux clés.                        |
| Empreinte     | `HMAC-SHA256(clé, "pret-field-key-fingerprint-v1")`, 12 caractères (`3f9a-1c0e-77b2`). Elle s'affiche dans la console et se note sans risque : elle sert à savoir quelle copie de la clé est la bonne le jour d'une restauration.            |
| Où vit la clé | L'hébergeur, le gestionnaire de mots de passe d'un responsable, et une copie hors ligne. **Jamais à côté de la sauvegarde** : rangée avec elle, elle ne protège plus rien.                                                                   |
| Rotation      | Prévue par le format, **pas encore outillée** : leur guide dit « ne la changez pas sur une base remplie ». C'est le point où l'on peut faire mieux.                                                                                          |
| Qui déchiffre | Tout le code serveur, de façon transparente (extension du client Prisma). Les droits d'accès restent dans l'application ; le chiffrement protège contre **qui ne passe pas par l'application** : sauvegarde égarée, accès `psql`, hébergeur. |
| Journal       | `MedicalAccessLog` : une ligne par fiche médicale consultée (qui, quand).                                                                                                                                                                    |
| Recherche     | Interdite sur un champ chiffré, et **refusée bruyamment** : un filtre ou un tri sur une colonne chiffrée lève une erreur au développement plutôt que de rendre zéro ligne sans rien dire. Seul « est vide / n'est pas vide » reste possible. |
| Exports       | Déchiffrés en mémoire par le serveur, selon les droits de l'écran d'où ils partent.                                                                                                                                                          |
| Migration     | Script idempotent dans le build (`encrypt-medical.ts`) : il reconnaît le préfixe `enc:` et ne chiffre que ce qui est encore en clair.                                                                                                        |
| Fichiers      | Les fichiers joints ne sont **pas** chiffrés dans PRET (seulement protégés par l'accès).                                                                                                                                                     |

Ce que PRET n'a pas et que Powerchair Manager a déjà : les fichiers chiffrés, et des
**données associées** (AAD) qui lient chaque chiffré à sa ligne (un chiffré recopié sur la
fiche d'un autre joueur ne se déchiffre pas).

---

## 3. Inventaire dans Powerchair Manager (état de `main`, `3f904e4`)

### 3.1 Déjà chiffré (avec la clé dérivée de `BETTER_AUTH_SECRET`)

Tout passe par `seal()` / `unseal()` de `src/domains/notifications/crypto.ts` :
AES-256-GCM, AAD propre à chaque ligne, format `iv.tag.données` (base64url, **sans
version ni identifiant de clé**). 22 fichiers l'importent.

| Donnée                                                                 | Où                                                                                                      | AAD                             |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------- |
| Handicap et notes médicales du joueur                                  | `player_support_profile.confidential_ciphertext`                                                        | `player-health:<profil>`        |
| Réponses confidentielles d'inscription (pathologie, registre national) | `registration_application.confidential_answers`                                                         | `registration:<demande>`        |
| Consignes de soin (titre et détails)                                   | `care_instruction.ciphertext`, lues aussi par l'encadrement national                                    | `care:<consigne>`               |
| Blessures, premiers soins d'un incident                                | `incident.health_ciphertext` (module retiré le 04/11 ; plus rien n'écrit, une tâche efface après 5 ans) | —                               |
| Contenu de **tous** les documents (certificats d'aptitude compris)     | `document_version.content_ciphertext`                                                                   | `document:<version>`            |
| Numéro de registre national des donateurs                              | `tax_donor.national_sealed`                                                                             | `tax-donor:<donateur>`          |
| Contenu des mails et des notifications en file                         | `mail_job`, `push_job` `.payload_ciphertext`                                                            | clé de dédoublonnage            |
| Secrets de webhooks, jetons d'événements ouverts                       | `webhook.secret_sealed`, `open_registration.token_sealed`                                               | `webhook:<id>`, `open-reg:<id>` |

Le journal des accès existe aussi : `sensitive_access_log` (13 points d'écriture : profil
santé, réponses confidentielles, document sensible, carnet hors ligne, soins en
déplacement, incident, encadrement national), purgé selon la durée réglée par le club et
visible de la présidence (`src/domains/club/governance.ts`).

### 3.2 Encore en clair, et qui peut contenir de la santé

| Donnée                                                                                                            | Pourquoi c'est de la santé                                                         | Proposition                                                                                                      |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `player_support_profile.support_needs`                                                                            | « Aspiration toutes les 2 h », « sonde » : besoin d'accompagnement = état de santé | **Chiffrer**                                                                                                     |
| `player_support_profile.safety_notes`                                                                             | « Risque de crise d'épilepsie », « ne pas incliner »                               | **Chiffrer**                                                                                                     |
| `trip_care_done.note`                                                                                             | La note cochée en déplacement : « a refusé son traitement »                        | **Chiffrer**                                                                                                     |
| `player_sport_profile.classification_note`, `classification_record.note`, `classification_session_player.comment` | La justification d'une classification renvoie à l'évaluation fonctionnelle         | **Chiffrer** les notes ; garder **PF1 / PF2** en clair                                                           |
| `club_document.name` et `document_version.filename` d'un document sensible                                        | « certificat_epilepsie_Lucas.pdf » : le nom dit la pathologie                      | **Chiffrer le nom de fichier** des documents `sensitive` ; garder le nom de la règle (« Certificat d'aptitude ») |
| `player_sport_profile.sport_notes`                                                                                | Notes de jeu, en principe sans santé                                               | Laisser en clair, rappeler dans l'écran que la santé va dans le profil d'accompagnement                          |

### 3.3 Volontairement laissé en clair

- **La personne à contacter** (`player_support_profile.emergency_contact`) : décision
  d'Alex du 06/12/2026. Elle doit rester trouvable et lisible vite en cas d'urgence ; ce
  n'est pas une donnée de santé en soi. L'écran rappelle de ne pas y écrire de
  diagnostic.
- **La classe PF1 / PF2** : c'est une donnée sportive officielle, publiée par la fédération
  et nécessaire pour composer une équipe et filtrer. Chiffrée, on ne pourrait plus
  chercher « mes joueurs PF1 ».
- **Le motif d'absence** (`illness`, `injury`) : une catégorie, pas un diagnostic. Il sert
  aux statistiques de présences ; le chiffrer les casserait. Aucun texte libre n'y est lié.
- **`trip.emergency`** : l'hôpital le plus proche, le numéro d'urgence du lieu ; pas une
  donnée d'une personne.
- **`chair_intervention.diagnosis`** : le diagnostic du **fauteuil** (atelier).
- **Le contenu des documents** est déjà chiffré : seul leur nom change (ci-dessus).

---

## 4. La proposition

### 4.1 Une clé à part : `PFM_DATA_KEY`

- 32 octets aléatoires en base64 (`openssl rand -base64 32`), lue **uniquement** par le
  module de chiffrement côté serveur. Jamais préfixée `NEXT_PUBLIC_`, donc jamais envoyée
  au navigateur.
- `BETTER_AUTH_SECRET` redevient ce qu'il doit être : le secret des sessions. On peut le
  changer à tout moment (fuite, départ d'un membre du comité) **sans rien perdre**.
- Sans `PFM_DATA_KEY`, le serveur refuse de démarrer en production avec un message clair
  (comme PRET). En développement, un message dit la commande à lancer.

### 4.2 Un format versionné, avec l'identifiant de la clé

```
pfm2.<empreinte>.<iv>.<signature>.<données>
```

- `pfm2` : la version du format. L'ancien format (`iv.tag.données`, trois morceaux) reste
  lisible pendant la migration, avec l'ancienne clé dérivée.
- `<empreinte>` : les 12 caractères de `HMAC-SHA256(clé, "pfm-data-key-fingerprint-v1")`,
  comme PRET. Chaque valeur dit **avec quelle clé** elle a été écrite : c'est ce qui rend
  la rotation possible sans deviner.
- On **garde les AAD** de Powerchair Manager (meilleures que PRET sur ce point).

### 4.3 Où vit la clé

| Environnement                   | Clé                                                       | Où                                                                                                                                                                            |
| ------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Développement                   | Une clé par poste, jamais partagée                        | `.env.local` (non commité), générée par `npm run key:new` qui écrit la ligne si elle manque                                                                                   |
| Tests et CI                     | Une clé fixe **de test**, publique, qui ne protège rien   | `vitest.config.ts` / variables de la CI ; les tests vérifient qu'elle est refusée si `NODE_ENV=production`                                                                    |
| Démonstration et aperçus Vercel | Une clé **de démonstration**, différente de la production | Environnement _Preview_ de Vercel. Les données de démo sont fictives ; une base de démo ne doit jamais pouvoir lire la production                                             |
| Production (Vercel + Neon)      | La vraie clé                                              | Variable `PFM_DATA_KEY` de l'environnement _Production_ de Vercel, **jamais** dans Neon, GitHub ni Brevo                                                                      |
| Copie de secours                | La même                                                   | **Alex seul** (décision du 06/12/2026) : son gestionnaire de mots de passe **et** une copie hors ligne (papier sous enveloppe ou clé USB), **séparée** de `BACKUP_PASSPHRASE` |

L'empreinte de la clé s'affiche dans la console (page _Technique › Santé_ du hub, voir
`docs/HUB-PLATEFORME.md`) et se note dans le registre du club : le jour d'une
restauration, on compare des empreintes, jamais des clés.

### 4.4 Vérifier que c'est la bonne clé

Chaque valeur chiffrée porte l'empreinte de sa clé. `npm run key:check` compte les
valeurs par empreinte dans toutes les colonnes chiffrées (`SEALED_COLUMNS`,
`src/domains/notifications/data-key-check.ts`) : si l'une d'elles n'est ni la clé posée
ni l'ancienne, la base a été écrite avec une clé absente (sauvegarde restaurée, variable
effacée). Le build des aperçus lance ce contrôle après les migrations et **s'arrête**
avant d'écrire, comme le `key-check.ts` de PRET. Sans ce garde-fou, une base finit
chiffrée avec deux clés, dont une moitié illisible.

### 4.5 La rotation (ce que PRET n'outille pas encore)

1. Générer la nouvelle clé, noter son empreinte.
2. Sur Vercel : `PFM_DATA_KEY` = nouvelle clé, `PFM_DATA_KEY_PREVIOUS` = ancienne.
   Redéployer. Tout ce qui s'écrit part avec la nouvelle ; tout se lit avec l'une ou
   l'autre (l'empreinte dans chaque valeur dit laquelle).
3. Une tâche planifiée (`/api/cron/rekey`, par lots de 500 lignes, une transaction par lot)
   rechiffre les anciennes valeurs. La console affiche « X valeurs encore sous l'ancienne
   clé ».
4. À zéro : retirer `PFM_DATA_KEY_PREVIOUS`, redéployer. L'ancienne clé est détruite
   **après** la prochaine sauvegarde réussie et son test de restauration.

Quand tourner : **seulement sur incident** (décision d'Alex du 06/12/2026) : fuite
soupçonnée de la clé, ou départ d'une personne qui l'a eue en main. Pas de rotation
annuelle automatique. Le paragraphe « Fuite suspectée » de
`PRODUCTION.md` est corrigé : on change `BETTER_AUTH_SECRET` **et** on fait tourner
`PFM_DATA_KEY` par cette procédure, jamais en remplaçant brutalement l'une ou l'autre.

### 4.6 La migration des données existantes

- **Avant** : sauvegarde chiffrée et test de restauration (`scripts/backup.sh`,
  `restore-check.sh`), noter l'empreinte de la nouvelle clé.
- **Rechiffrer l'existant** : même mécanisme que la rotation, l'« ancienne clé » étant la
  clé dérivée de `BETTER_AUTH_SECRET`. Idempotent (une valeur `pfm2.` est sautée),
  reprenable s'il s'arrête, et compté : la console dit ce qui reste.
- **Chiffrer ce qui est en clair** (§ 3.2) : nouvelle colonne `…_ciphertext`, écriture
  dans les deux pendant une version, recopie chiffrée de l'existant, puis une migration
  suivante vide l'ancienne colonne et la supprime. Les migrations restent en ajout
  seulement, comme le veut `CONTRIBUTING.md`.
- **Fin** : quand plus aucune valeur n'est à l'ancien format, la dérivation depuis
  `BETTER_AUTH_SECRET` est retirée du code.
- Les **sauvegardes plus anciennes** restent chiffrées avec l'ancienne clé : on garde la
  clé dérivée (c'est-à-dire l'ancien `BETTER_AUTH_SECRET`) dans le coffre tant qu'il
  existe une sauvegarde de cette époque (30 jours aujourd'hui).

### 4.7 Qui peut déchiffrer, et la trace

- Le chiffrement protège contre **qui ne passe pas par l'application**. Ce sont toujours
  les droits qui décident qui lit : `people.sensitive`, `documents.sensitive`,
  représentant légal, le joueur lui-même, le staff d'un déplacement pour les soins.
- Chaque lecture d'une donnée de santé déchiffrée laisse une ligne dans
  `sensitive_access_log` (existe déjà). Trois compléments :
  1. les nouveaux champs chiffrés (§ 3.2) entrent dans le journal ;
  2. le joueur majeur et le représentant légal voient **qui a consulté** leur dossier
     (droit d'accès RGPD, article 15) ;
  3. un **export** contenant de la santé écrit aussi sa ligne (`kind = 'health_export'`).
- **Accès de support du hub** : aligné sur `docs/HUB-PLATEFORME.md` (garde-fou n° 5) :
  pendant une connexion « en tant que », les données de santé et les documents médicaux
  sont **masqués, même en écriture** ; le module de chiffrement refuse de déchiffrer dans
  ce contexte (refus côté serveur, pas seulement à l'écran), et la tentative est
  journalisée.
- Les journaux ne contiennent jamais la donnée elle-même, seulement qui, quoi, quand.

### 4.8 Les limites, à dire clairement

- **On ne peut plus chercher dans un champ chiffré.** « Tous les joueurs dont les notes
  parlent d'épilepsie » n'existe pas, ni le tri, ni le regroupement. Seule la question
  « ce champ est-il rempli ? » reste possible. Comme PRET, une requête qui filtrerait sur
  une colonne chiffrée doit échouer au développement (test qui relit le SQL), plutôt que
  rendre zéro ligne en silence.
- Pour les besoins qui reviennent (« qui a une consigne de soin pendant ce
  déplacement ? »), on stocke une **case en clair sans détail** (`has_care = true`),
  jamais le contenu.
- **Perdre la clé, c'est perdre la santé**, sauvegardes comprises. D'où les deux copies
  hors de l'hébergeur et l'empreinte.
- **Ce qui sort de l'application n'est plus protégé** : un PDF exporté, le carnet de
  déplacement imprimé, une capture. Le journal dit qui l'a sorti ; l'écran d'export le
  rappelle.
- Le serveur, lui, voit la donnée en clair quand il la sert : ce n'est pas un chiffrement
  « de bout en bout ». Un administrateur Vercel qui lit les variables peut tout lire.
  C'est la même limite que PRET, et la raison de garder peu de monde sur ce compte.
- Coût : quelques microsecondes par valeur ; négligeable.

---

## 5. Les étapes (une PR chacune, vers `main`, la suivante après fusion)

0. **Cette proposition** : ce document et le ticket de suivi.
1. **Une clé à part** : `PFM_DATA_KEY`, format `pfm2` avec empreinte, lecture de l'ancien
   format, `npm run key:new` et `npm run key:check`, `.env.example`, `PRODUCTION.md`
   (variables, coffre, paragraphe « Fuite suspectée » corrigé). Aucune donnée ne bouge
   encore. _Ajusté à la réalisation (06/12/2026)_ : pas de table `data_key_check` ;
   l'empreinte portée par chaque valeur suffit à repérer une clé absente (le build des
   aperçus s'arrête). Sans `PFM_DATA_KEY`, l'écriture garde l'ancien format, pour ne pas
   casser les aperçus ; le **refus de démarrer sans clé passe à l'étape 2**.
2. **Rechiffrer l'existant** avec la nouvelle clé, puis refuser de démarrer sans elle : tâche par lots, compteur dans la
   console, reprise après arrêt, tests d'intégration sur deux clubs. _Ajusté à la
   réalisation (06/12/2026)_ : `npm run key:rekey` rechiffre par lots de 200, une
   transaction par lot, et peut être relancé sans risque (une valeur déjà à jour n'est pas
   touchée). Le build des aperçus le lance après `key:check`. Le compteur reste celui de
   `key:check` ; la page de la console passe à l'étape 5. L'empreinte du registre
   national des donateurs suit maintenant la clé des données et non plus
   `BETTER_AUTH_SECRET`, et `key:rekey` la recalcule. Sans `PFM_DATA_KEY`, le serveur
   refuse de démarrer (`src/instrumentation.ts`) et le build des aperçus s'arrête.
3. **Chiffrer ce qui reste en clair** (§ 3.2) : besoins d'accompagnement, sécurité,
   notes de soins en déplacement, notes de classification, noms de
   fichiers des documents sensibles. Nouvelles colonnes, recopie, puis suppression des
   colonnes en clair dans une migration suivante. _Ajusté à la réalisation (09/12/2026)_ :
   découpée en **3a** (les textes) et **3b** (les noms de fichiers médicaux). Pas de
   nouvelle colonne : le texte chiffré prend la place du texte en clair dans la même
   colonne (`sealText` / `openText`, `src/domains/notifications/health-text.ts`). Le vide
   reste vide, pour que « y a-t-il une note ? » se lise sans déchiffrer. Un texte d'avant
   reste lisible jusqu'au passage de `npm run key:rekey`, qui le chiffre, et
   `key:check` le compte comme `clear`. La migration 0176 élargit seulement la borne de
   longueur en base : la limite de saisie reste la même dans l'application. Comme la
   production n'était pas en service, aucune donnée réelle n'avait à attendre une double
   écriture. **3b** (10/12/2026) : le nom du fichier déposé (`document_version.filename`)
   d'un document sensible est chiffré, y compris quand une règle devient sensible après
   coup. Le titre du document (`club_document.name`) reste lisible : c'est le type
   (« Certificat d'aptitude »), et les listes le trient et le cherchent. Le relevé des plus
   gros fichiers montre ce titre à la place d'un nom chiffré.
4. **Journal et accès** : nouveaux champs au journal, « qui a consulté mon dossier » pour
   le joueur et sa famille, ligne d'export, refus de déchiffrer pendant un accès de
   support (aligné sur l'étape 4 du hub). _Ajusté à la réalisation (11/12/2026)_ :
   découpée en **4a** et **4b**. **4a** : pendant un accès de support du hub, la fiche du
   joueur, les déplacements (soins, besoins), l'export RGPD et les notes de classification
   (club, fédération, registre) ne rendent plus aucune donnée de santé, et refusent de
   l'écrire. Le refus vit dans les droits calculés côté serveur (`healthMasked`,
   `src/domains/access/service.ts`), pas dans la couche de chiffrement : une même requête
   peut servir un ayant droit et un accès de support, et c'est le contexte qui décide. Le
   contact d'urgence reste visible (il n'est pas chiffré, décision n° 1). Trois sortes de
   lignes s'ajoutent au journal des accès santé (migration 0179) : `player_support` (le
   staff lit les besoins d'accompagnement d'un autre), `health_export` (export RGPD qui
   contient de la santé) et `support_masked` (de la santé a été masquée pendant un accès
   de support). **4b** (11/12/2026) : « qui a consulté mon dossier » dans Réglages › Mes
   données, et dans le fichier « Mes données ». Le joueur majeur voit qui a lu sa santé ;
   le représentant légal voit les lectures du dossier qu'il représente, avec les mêmes
   règles que la fiche (un représentant vérifié seulement tant que la personne est
   mineure, une aide déléguée jusqu'à sa date de fin). Un mineur ne voit pas la carte ;
   devenu majeur, il voit son propre historique. Ses propres lectures n'y figurent pas.
   Chaque ligne dit qui, quoi, quand et dans quel club, et signale l'équipe de la
   plateforme. Jamais la donnée elle-même.
5. **Rotation outillée** : `PFM_DATA_KEY_PREVIOUS`, `/api/cron/rekey`, page de la console
   (empreinte, valeurs par clé, dernière rotation), runbook dans `PRODUCTION.md`, test de
   restauration qui vérifie l'empreinte. _Ajusté à la réalisation (11/12/2026)_ : la lecture
   avec `PFM_DATA_KEY_PREVIOUS` et `key:rekey` existaient depuis les étapes 1 et 2. S'ajoutent :
   la tâche `rekey` (`/api/cron/rekey`, une fois par jour, 45 secondes au plus par
   passage, reprise au passage suivant ; elle ne fait rien quand tout est à jour), une carte
   « Clé des données » dans Hub › Santé (empreintes, jamais la clé ; valeurs par clé ; ce
   qui reste à rechiffrer ; quand retirer l'ancienne clé), un message de `key:check` quand
   la rotation est finie, la vérification de la clé dans `scripts/restore-check.sh`, et le
   runbook « Changer la clé des données » (`PRODUCTION.md` § 11). Pas de bouton
   « rechiffrer maintenant » dans le hub : le build et la tâche suffisent, et un geste de
   plus dans l'écran serait un geste de plus à protéger.
6. **Garde-fous permanents** : test qui parcourt la base de démo et échoue si une colonne
   de santé contient du clair, test qui refuse un `WHERE` ou un `ORDER BY` sur une colonne
   chiffrée, retrait de la dérivation depuis `BETTER_AUTH_SECRET`. _Ajusté à la
   réalisation (11/12/2026)_ :
   - **Pas de clair après la démo** : la CI lance `npm run key:check -- --strict` après
     `demo:seed`. La démo passe par les vrais chemins d'écriture de l'application ; s'il
     reste une valeur en clair ou à l'ancien format dans une colonne de
     `SEALED_COLUMNS` / `SEALED_TEXT_COLUMNS`, la PR est rouge. Vérifié sur une base
     neuve : 62 valeurs chiffrées, aucune en clair.
   - **Pas de filtre ni de tri sur une colonne chiffrée** :
     `tests/sealed-columns-sql.test.ts` lit les requêtes de `src/` et `scripts/` et refuse
     une comparaison (`=`, `LIKE`, `IN`…) après `WHERE` ou `ON`, ou un `ORDER BY`,
     `GROUP BY` ou `DISTINCT ON`, sur une colonne chiffrée. Seuls « vide ou pas »
     (`IS NULL`, `= ''`, `<> ''`) et les affectations passent. Une seule exception
     voulue, marquée `/* valeur chiffrée relue */` : la mise à jour optimiste de
     `key:rekey`, qui compare la valeur à elle-même.
   - **L'ancien format** : l'application ne le lit plus (`SEALED_LEGACY_RETIRED`) et ne
     l'écrit plus jamais ; les tests unitaires sans clé chiffrent avec une clé jetable.
     Seul `key:rekey` (lancé à chaque build) sait encore le convertir : une base de
     production d'avant l'étape 2 (Neon, branche parente des aperçus) pourrait en
     contenir, et la retirer tout à fait rendrait ces valeurs illisibles pour toujours.
     Quand `key:check` en production ne comptera plus aucune valeur `legacy`, la
     fonction `legacyKey` pourra disparaître dans une petite PR.

## 6. Décisions d'Alex (06/12/2026)

1. **Personne à contacter** : **pas chiffrée**. Elle reste en clair et trouvable.
2. **Noms des fichiers médicaux** : **chiffrés**. Le nom du type de document (« Certificat
   d'aptitude ») reste visible pour que les listes restent lisibles.
3. **Copie de secours de la clé** : **Alex seul** la garde.
4. **Rotation** : **seulement en cas d'incident**, pas de rotation annuelle.
