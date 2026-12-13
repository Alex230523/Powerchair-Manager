# Le hub du gestionnaire de plateforme

Proposition du 06/12/2026, demandée par Alex : un tableau de bord d'administration
globale pour la personne qui fait tourner Powerchair Manager, inspiré du hub de
l'équipe PRET. Alex a validé tous les blocs le 06/12/2026 (« Oui parfait pour
tout »). Ce document est la référence des étapes suivantes ; le suivi est dans le
ticket [#185](https://github.com/Alex230523/Powerchair-Manager/issues/185).

### Un hub pour plusieurs handisports

La plateforme s'appellera probablement **ParaClub** et servira d'autres handisports
que le powerchair football (note d'Alex du 06/12/2026). Le hub ne fige donc pas le
powerchair :

- il parle d'**organisations** (clubs, fédérations), de **sports** et de
  **personnes**, jamais de « joueurs de powerchair » dans ses libellés ;
- chaque organisation, chaque prospect et chaque indicateur porte le ou les **sports**
  concernés, et l'accueil se filtre par sport ;
- le nom affiché vient d'un réglage, pas du code, pour que le renommage ne touche
  aucun écran du hub.

## 1. Le point de départ : la console existe déjà

On ne part pas de zéro. La **console** (`/console`) livrée en novembre 2026 couvre
déjà une grande partie de ce qu'Alex demande. Le hub est donc **une évolution de la
console**, pas un second écran à côté.

| Déjà dans la console                                                                 | Où                                         |
| ------------------------------------------------------------------------------------ | ------------------------------------------ |
| Tableau de bord : tuiles, variation sur 30 jours, tendances sur 12 mois, par pays    | onglet Tableau de bord                     |
| « À faire aujourd'hui » par règles (sans président, inactif 60 jours, RGPD en retard…) | onglet Tableau de bord                     |
| Liste et fiche des organisations : chiffres, responsables, notes internes, frise, premiers pas, doublons probables | onglet Organisations |
| Suspension et réactivation (raison obligatoire, lue par la présidence)               | fiche d'une organisation                   |
| Accès de support : ouvrir une organisation comme son président, 5 à 120 minutes, raison, président prévenu | fiche d'une organisation       |
| Demandes des clubs indépendants (accepter, refuser)                                  | onglet Organisations                       |
| Formules, abonnements, factures, rappels J+3 / J+10 / J+20, Mollie, factures UBL, remises | onglet Facturation                    |
| Tickets de support, réponses types, demandes RGPD et attestations                    | onglet Support                             |
| Tâches planifiées, e-mails sur 7 jours, stockage, migrations, journal de sécurité, rapports mensuels PDF, alertes par e-mail | onglet Supervision |
| Pays et ce qui y vit                                                                 | onglet Pays                                |
| Opérateurs (propriétaire, support, finance, lecture seule), sessions de 12 h, journal des connexions, clés MCP et SYLAS | onglet Opérateurs   |
| Assistant Claude avec confirmation de chaque écriture                                | onglet Assistant                           |

Historique détaillé : `docs/evolutions/2026-11-05-zzzc-international-console.md` et
les fichiers `*console*` et `*acces-support*` du même dossier.

### Ce qui manque

- **Créer une fédération** : seulement en ligne de commande (`npm run admin:bootstrap`).
  Créer un club affilié ou indépendant depuis l'écran non plus.
- **Archiver** et **fusionner** deux organisations.
- Un **carnet de contacts et de prospects de la plateforme**. Le domaine `src/domains/crm`
  existe, mais il appartient à chaque club (son carnet à lui) ; la console n'en a pas.
- **Réinitialiser un mot de passe** et **débloquer un compte** depuis l'écran
  (aujourd'hui `npm run admin:account`, activation seulement).
- **Double authentification** des gestionnaires (elle avait été retirée : voir §5).
- **Erreurs récentes** de l'application (aucun relevé aujourd'hui).
- **État des sauvegardes** (le script `scripts/backup.sh` existe, la console ne le voit pas).
- **Interrupteurs de fonction imposés par la plateforme** (aujourd'hui seul le club
  coupe ses modules, `organization.disabled_modules`).
- **Annonces** aux clubs, **bandeau d'information**, publication des **notes de version**
  depuis l'écran (elles existent, mais s'écrivent dans `content/changelog`).
- **Indicateurs** : inscriptions du mois, cotisations en retard, incidents techniques.
- **Essais** et **tarif solidaire** pilotés depuis l'écran.
- **Le rangement** : un seul fichier de 2 200 lignes (`src/components/console.tsx`),
  huit onglets dont l'adresse ne change pas. On ne peut pas envoyer le lien d'un
  écran, ni revenir en arrière. C'est contraire aux règles de `docs/NAVIGATION.md`
  (deux niveaux d'onglets au plus, chaque onglet a sa propre adresse).

## 2. Ce qui est repris de PRET (lecture seule, version `63ed2e8`)

PRET a un hub de l'équipe (`/equipe-pret`) avec un menu latéral et une page par sujet.
Rien n'est copié : on reprend des idées, écrites à la façon de Powerchair Manager.

| Idée de PRET                                                        | Reprise ici                                   | Étape |
| ------------------------------------------------------------------- | --------------------------------------------- | ----- |
| Menu latéral, une adresse par page, entrées « bientôt » non cliquables | Coquille du hub                              | 1     |
| Inviter une organisation depuis l'écran, relancer, annuler l'invitation | Créer une fédération ou un club             | 2     |
| Double authentification de l'équipe avant toute session, codes de secours | Sécurité des gestionnaires                | 4     |
| Droits par page (aucun, lecture, modification) selon le rôle        | Rôles des gestionnaires, page par page        | 4     |
| Recherche globale dans le hub                                       | Barre de recherche du hub                     | 5     |
| Liste « À faire » assignable, avec report, calculée depuis les faits | « À faire aujourd'hui » enrichi              | 6     |
| Fil d'actualités (organisation créée, abonnement payé…)             | Bloc « Ce qui s'est passé »                   | 6     |
| Seuils d'alerte (un chiffre passe une limite, une fenêtre s'ouvre)  | Seuils sur les indicateurs                    | 6     |
| Journal filtrable par personne, action et dates, exportable         | Journal des actions sensibles                 | 7     |
| Boîte d'envoi : chaque modèle de mail rendu comme le destinataire le voit | Contrôle des mails                       | 7     |
| Codes de réduction, une utilisation, avec le nom de qui l'a pris    | Remises et tarif solidaire                    | 8     |
| Message à une organisation depuis sa fiche                          | Annonces                                      | 9     |
| Carnet : onglets Clients, Prospects, Autres ; dernier contact ; prochaine action en couleur ; « Devenu client » | Carnet de contacts et prospects | 3 |
| Partenaires : à qui l'on paie quoi, jusqu'à quand, qui touche aux données ; préavis avant renouvellement | Partenaires | 3 |
| Prospect sans nouvelles depuis trois ans : proposer de l'effacer (RGPD) | Carnet de contacts et prospects | 3 |

**Non repris pour l'instant** (propre à l'entreprise PRET, pas demandé) : équipe salariée et paie, fiche de
l'entreprise, échéances de la société, veille réglementaire, boîte mail partagée,
« ouvrir la démo ». Ils pourront revenir plus tard si Alex le demande.

**Une différence voulue** : le hub de PRET n'entre jamais dans une unité. Celui de
Powerchair Manager garde l'accès de support (déjà livré), parce qu'Alex le demande ;
les garde-fous du §4 le rendent plus strict.

## 2 bis. Autre source d'inspiration : Sportéa

Alex a demandé le 06/12/2026 de regarder aussi [sportea.be](https://www.sportea.be).
**Sportéa est la fédération belge du sport adapté**, l'ancienne Fédération
Multisports Adaptés (FéMA), membre associé de l'EPFA. Ce n'est pas un logiciel : c'est
à la fois une source d'idées et le **premier prospect** du carnet.

Ce que son site public montre, lu le 06/12/2026 :
- une recherche de club par nom, **province ou région** (Brabant wallon, Bruxelles,
  Hainaut, Liège, Luxembourg, Namur), **sport** et **type de handicap** (cognitif,
  mental, moteur, psychique, sensoriel, cardiaque, maladie chronique, multihandicap,
  polyhandicap) ; 41 clubs affichés ;
- un catalogue de sports adaptés (accrobranche, aquagym, athlétisme, attelage adapté,
  aviron, badminton, baseball, basket, biathlon…) ;
- un calendrier de championnats, journées découverte et journées sportives ;
- l'affiliation, une attestation d'assurance des membres, des formations pour
  éducateurs et moniteurs, les dons.

Repris pour le hub :
- dans le carnet, chaque organisation porte sa **province ou région**, ses **sports**
  et les **types de handicap** qu'elle accueille, avec les mêmes listes que Sportéa,
  pour filtrer les prospects comme on cherche un club ;
- l'accueil du hub se filtre aussi par province ou région ;
- Sportéa est inscrite comme prospect de type *fédération multisport* ; ses clubs
  affiliés sont des prospects possibles, ajoutés à la main ou avec l'accord de la
  fédération (leurs noms ne sont pas recopiés depuis son site).

## 3. La maquette

Le hub garde son bandeau propre (jamais le menu d'un club). À gauche, six groupes
au plus, cinq entrées au plus par groupe (règles de `docs/NAVIGATION.md`). Les
groupes se replient. Sur téléphone, le menu passe dans le bouton « Menu ».

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ Hub de la plateforme           [ Rechercher un club, une personne… ]  Assistant  Moi ▾ │
├───────────────────────┬──────────────────────────────────────────────────────┤
│ ⌂ Accueil             │ Bonjour Alex. Voici ce qui demande ton attention.   │
│                       │                                                      │
│ ▾ Organisations       │ ┌─────────────┐┌─────────────┐┌─────────────┐┌──────┐│
│   Clubs et fédérations│ │ Clubs  42   ││ Joueurs     ││ Inscriptions││Retards││
│   Demandes d'adhésion │ │ Fédér.  3   ││ actifs 610  ││ du mois  27 ││  5   ││
│   Pays                │ └─────────────┘└─────────────┘└─────────────┘└──────┘│
│   Contacts, prospects │                                                      │
│   Partenaires         │                                                      │
│                       │ ┌─────────────┐┌─────────────┐                       │
│ ▾ Support             │ │ Mails 7 j   ││ Incidents   │                       │
│   Demandes            │ │ 1 240 · 2 ✕ ││ techniques 1│                       │
│   Comptes             │ └─────────────┘└─────────────┘                       │
│   Demandes RGPD       │                                                      │
│                       │ À faire aujourd'hui                 [Pour moi ▾]     │
│ ▾ Argent              │  ● Facture F-2026-0012 en retard de 12 jours  Relancer│
│   Abonnements         │  ● Club Liège sans président depuis 9 jours   Ouvrir │
│   Factures            │  ● 2 demandes de support sans réponse > 24 h  Ouvrir │
│   Remises et essais   │                                                      │
│   Formules            │ ▸ Ce qui s'est passé (fil d'actualités)              │
│                       │ ▸ Tendances sur douze mois                           │
│ ▾ Communication       │                                                      │
│   Annonces            │                                                      │
│   Bandeau             │                                                      │
│   Nouveautés          │                                                      │
│                       │                                                      │
│ ▾ Technique et sécurité│                                                     │
│   Santé               │                                                      │
│   Journal             │                                                      │
│   Erreurs et mails    │                                                      │
│   Interrupteurs       │                                                      │
│   Gestionnaires       │                                                      │
└───────────────────────┴──────────────────────────────────────────────────────┘
```

Chaque entrée a son adresse : `/console`, `/console/organisations`,
`/console/organisations/<id>`, `/console/support`, `/console/argent/factures`…
L'ancienne adresse `/console?view=…` renvoie vers la nouvelle.

L'**assistant** quitte le menu : c'est un bouton du bandeau, ouvert en panneau
latéral, disponible depuis n'importe quelle page du hub.

### Les blocs, écran par écran

**Accueil**
- Six tuiles : clubs et fédérations, joueurs actifs, inscriptions du mois,
  paiements en retard (factures de la plateforme et, à part, cotisations en retard
  des clubs en nombre seulement), mails envoyés sur 7 jours (avec les échecs),
  incidents techniques ouverts. Chaque tuile mène à son écran.
- « À faire aujourd'hui » : les règles existantes, plus l'assignation à un
  gestionnaire et le report (« me le rappeler lundi »).
- « Ce qui s'est passé » (replié) : organisation créée, président nommé, abonnement
  payé, ticket ouvert, accès de support ouvert.
- Tendances sur douze mois (replié).

**Organisations › Clubs et fédérations**
- Liste : recherche, filtres derrière « Filtrer » (type, pays, état), tri.
- Bouton principal : **Créer une organisation** (§ étape 2).
- Fiche : onglets *Résumé* (chiffres, premiers pas), *Responsables*, *Abonnement*,
  *Notes internes*, *Frise*, *Interventions*. « Plus d'actions » : accès de support,
  écrire à la présidence, suspendre, archiver, fusionner.

**Organisations › Contacts et prospects** (le carnet de la plateforme)
- Trois onglets : *Clients* (organisations sur la plateforme), *Prospects* (clubs et
  fédérations à convaincre, de tous les handisports), *Autres* (journalistes, centres, classificateurs…).
- Une fiche par organisation et par personne : sports concernés, coordonnées, état de la relation
  (à contacter, contacté, en discussion, essai, client, perdu), échanges (appel,
  e-mail, rencontre, note), **prochaine action** avec sa date : en retard en rouge,
  cette semaine en orange ; elle remonte dans « À faire aujourd'hui ».
- Sur chaque liste : dernier contact (date, type) et qui l'a eu.
- « Devenu client » : crée l'organisation (étape 2) avec ce que la fiche sait déjà.
- Données personnelles : base légale (intérêt légitime ou consentement), accord
  pour être contacté, effacement proposé après trois ans sans nouvelles.

**Organisations › Partenaires**
- Les prestataires de la plateforme : ce qu'ils font, combien, jusqu'à quand,
  préavis, et **s'ils touchent aux données** (sous-traitants au sens du RGPD).
- Le préavis de renouvellement arrive dans « À faire » trente jours avant.

**Support**
- *Demandes* : les tickets (existant).
- *Comptes* : chercher une personne par adresse e-mail ; voir son état (actif,
  bloqué, dernière connexion, organisations) ; **envoyer un lien de nouveau mot de
  passe**, **débloquer**, **désactiver**. Jamais voir ni choisir son mot de passe.
- *Demandes RGPD* : suivi, attestations, export des données d'une personne,
  suppression de compte (§4).

**Argent**
- *Abonnements*, *Factures* (existant), *Formules* (existant).
- *Remises et essais* : codes de réduction à usage unique, essais (date de fin),
  **tarif solidaire** (réduction accordée à un club sur demande, avec sa raison et sa
  date de fin), vue des impayés consolidée.

**Communication**
- *Annonces* : un message à tous, à une fédération et ses clubs, à un pays, ou à un
  rôle (présidents seulement, par exemple). Arrive dans les notifications et, au
  choix, par e-mail. Aperçu avant envoi, compte des destinataires, journal.
- *Bandeau* : une phrase en haut de toutes les pages (ou d'une fédération), avec
  dates de début et de fin et un niveau (information, attention). Exemple : « Mise à
  jour samedi entre 7 h et 8 h ».
- *Nouveautés* : écrire et publier une note de version depuis l'écran, en plus des
  fichiers `content/changelog`.

**Technique et sécurité**
- *Santé* : tâches planifiées, migrations, stockage, **dernière sauvegarde et dernier
  test de restauration** (existant en partie).
- *Journal* : toutes les actions des gestionnaires et les actions sensibles des
  organisations, filtrables par personne, action, organisation et dates, exportables.
- *Erreurs et mails* : erreurs récentes de l'application (message, page, nombre,
  première et dernière fois, sans aucune donnée personnelle) ; file des mails, échecs,
  aperçu de chaque modèle comme le destinataire le voit.
- *Interrupteurs* : couper une fonction pour un club, une fédération ou pour tous
  (par exemple « Paiement en ligne », « Assistant »). Ce que le club a coupé lui-même
  reste distinct de ce que la plateforme impose ; le club voit « coupé par la
  plateforme » et ne peut pas le rallumer.
- *Gestionnaires* : qui peut entrer dans le hub, avec quel rôle, sessions,
  double authentification, clés MCP et SYLAS (existant, regroupé).

### Ce que le carnet contient dès le premier jour

Le carnet n'est pas vide à l'ouverture : l'étape 3 le remplit depuis ce que la
plateforme sait déjà, puis chaque nouvelle donnée y arrive seule.

| Source dans Powerchair Manager                     | Devient                                                            |
| -------------------------------------------------- | ------------------------------------------------------------------ |
| Chaque club et fédération réels (pas la démo)      | Fiche *Client*, avec pays, fédération, abonnement, date d'arrivée   |
| Leurs présidences et responsables (mandats actifs) | Personnes de la fiche, rôle et adresse e-mail                      |
| Invitations de président envoyées, non acceptées   | Fiche *Prospect*, état « contacté »                                |
| Demandes de clubs indépendants (`club_request`)     | *Prospect* « en discussion » (en attente), « perdu » (refusée), *Client* (acceptée) |
| Tickets de support                                 | Échanges sur la fiche de la personne et de son organisation        |
| Fédérations des autres pays (transferts internationaux, onglet Pays) | Fiche d'organisation *Autres* ou *Prospect*       |
| Prestataires de `docs/PRODUCTION.md` (Vercel, Neon, Brevo, Mollie, Anthropic pour l'assistant) | *Partenaires*, avec « touche aux données : oui »        |

**Jamais importé** : le carnet de contacts d'un club (`contact`, `contact_organization`).
Il appartient au club, qui l'a rempli pour lui ; le copier dans le hub serait un
usage que ses contacts n'ont pas accepté.

Et les prospects publics. Pour commencer, les fédérations nationales de powerchair
football, listées par la FIPFA et l'EPFA, et les fédérations handisport belges
multisports, qui touchent les autres sports visés. La liste des autres handisports
s'allonge quand leur périmètre est décidé, sport par sport. Ce sont des **organisations**, sans aucun nom de
personne ; les coordonnées se complètent à la main au premier contact.

| Pays            | Fédération ou association                                   | Site                          | Source |
| --------------- | ----------------------------------------------------------- | ----------------------------- | ------ |
| Belgique        | Sportéa, fédération du sport adapté (ex-FéMA), membre associé EPFA | sportea.be             | EPFA, site Sportéa |
| Belgique        | Ligue Handisport Francophone (multisport)                   | handisport.be                 | site LHF |
| France          | Fédération Française Handisport                             | foot-fauteuil.fr              | EPFA   |
| Angleterre      | The Wheelchair Football Association                         | thewfa.org.uk                 | EPFA   |
| Écosse          | Scottish Powerchair Football Association                    | thespfa.org                   | EPFA   |
| Irlande         | Association of Irish Powerchair Football                    | aipf.ie                       | EPFA   |
| Irlande du Nord | Irish Football Association                                  | irishfa.com                   | EPFA   |
| Allemagne       | Powerchair Football Germany                                 | e-rolli-fussball.de           | EPFA   |
| Autriche        | E-Rolli Fußball Österreich                                  | erolifussball.at              | EPFA   |
| Suisse          | Swiss Powerchair Football Association                       | —                             | EPFA   |
| Danemark        | Powerchair Football Denmark                                 | —                             | EPFA   |
| Finlande        | Suomen Palloliitto                                          | —                             | EPFA   |
| Espagne         | Asociación de Clubes Powerchair Football España             | acpfe.es                      | EPFA   |
| Italie          | Federazione Italiana Paralimpica Powerchair Sport           | fipps.it                      | EPFA   |
| Hors Europe     | Argentine, Australie, Brésil, Canada, Corée du Sud, États-Unis, Inde, Japon, Mexique, Nouvelle-Zélande, Singapour, Uruguay (membres FIPFA ; nom à compléter) | — | FIPFA |
| Aussi FIPFA     | Pologne, Portugal, Turquie (membres ; nom à compléter)      | —                             | FIPFA  |

Une seconde liste, préparée dans le chantier multi-sport, s'importe aussi :
`docs/prospects/organisations-handisport.csv` (PR 190 ; 18 organisations publiques
belges et internationales de plusieurs handisports, avec une colonne « à vérifier »).
Les lignes marquées à vérifier arrivent en *Prospect* avec cette mention, jamais comme
une donnée sûre. Le sélecteur d'espaces est décrit aussi dans `docs/MULTI-SPORT.md`
§4.1 bis ; les deux textes disent la même chose et il est livré à l'étape 1 ici.

Sources : [membres de l'EPFA](https://europeanpfa.com/member-countries),
[FIPFA sur Wikipédia](https://en.wikipedia.org/wiki/FIPFA),
[liste des clubs labellisés LHF 2026](https://www.handisport.be/app/uploads/2026/02/Liste-clubs-labellises-LHF-2026.pdf), lues le 06/12/2026. Les
clubs belges ne sont pas listés : aucune liste publique fiable n'a été trouvée ; ils
arrivent par les invitations et les demandes d'adhésion, ou à la main.

### Passer d'un espace à l'autre

Une même personne appartient souvent à plusieurs organisations : Alex gère la
plateforme **et** préside son club ; un président de fédération est aussi souvent
dirigeant d'un club. Alex a demandé le 06/12/2026 une bascule simple entre ces
espaces.

Aujourd'hui :
- le changement de profil existe, mais il est caché dans le menu du compte, sous
  forme de liste déroulante (`app-shell.tsx`) ; il passe déjà d'un mandat à l'autre
  (fédération, club) ;
- la console n'y figure pas : on y entre en tapant son adresse, et on en sort par
  « Retour à l'application ».

Ce que le hub change (étape 1) :
- un bouton **« Mes espaces »** toujours visible en haut, à gauche du nom, avec le nom
  de l'espace en cours et son icône (hub, fédération, club) ;
- il ouvre la liste de **tous** les espaces de la personne, en une seule liste :
  « Hub de la plateforme » (seulement pour un gestionnaire), puis chaque fédération et
  chaque club où elle a un mandat, avec son rôle (« Tigerstorms · Président ») ;
- un clic suffit pour changer ; on arrive sur l'accueil de l'espace choisi, avec son
  menu ; la couleur du bandeau dit où l'on est (le hub garde sa couleur à lui) ;
- le dernier espace utilisé est retenu à la connexion suivante ;
- le même bouton, au même endroit, dans le hub et dans l'application ;
- avec un seul espace, le bouton montre son nom sans liste.

Ce que la bascule ne fait pas : elle ne donne aucun droit. Le hub n'apparaît que pour
un gestionnaire (double authentification comprise, étape 4), et un club n'apparaît
que si la personne y a un mandat. Un **accès de support** (§4) n'est pas un espace de
la liste : il garde son bandeau rouge et sa durée. Chaque passage vers ou depuis le hub
est écrit au journal des gestionnaires.

## 4. Les garde-fous

### Connexion « en tant que » (accès de support)

L'accès de support existe déjà (raison obligatoire, 5 à 120 minutes, président
prévenu, journal, fin automatique). Le hub le durcit :

1. **Lecture seule par défaut.** L'écriture se demande en cochant une case, avec
   une seconde raison. L'accès en lecture et l'accès en écriture sont deux lignes
   différentes du journal.
2. **Double authentification récente** : le code est redemandé si le dernier date
   de plus de 15 minutes.
3. **Bandeau rouge permanent** dans l'organisation : « Vous êtes dans le club X en
   tant que support, jusqu'à 15 h 30. Terminer ». Impossible à masquer.
4. **Jamais** dans le compte d'un autre gestionnaire, ni d'un compte de joueur ou de
   parent : on entre dans l'organisation comme président, pas dans la peau d'une
   personne.
5. **Données de santé et documents médicaux masqués** pendant un accès de support,
   même en écriture.
6. Rôles *Propriétaire* et *Support* seulement ; un seul accès ouvert à la fois par
   gestionnaire.
7. La présidence est prévenue à l'ouverture **et** à la fin, avec ce qui a été
   modifié (nombre d'actions et leur type), et voit l'accès dans son propre journal.

### Actions destructrices

| Action                         | Qui            | Garde-fous                                                                                                                 |
| ------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Suspendre                      | Propriétaire, Support | Existant : raison lue par la présidence, réversible.                                                                  |
| Archiver une organisation      | Propriétaire   | Raison ; taper le nom de l'organisation pour confirmer ; export complet préparé avant ; lecture seule pendant 90 jours ; annulable pendant ce délai ; président prévenu. |
| Fusionner deux organisations   | Propriétaire   | Aperçu chiffré de ce qui bouge (joueurs, saisons, factures, doublons) ; taper le nom ; export des deux avant ; l'accord écrit des deux présidences est noté (case et date) ; l'organisation absorbée est archivée, pas effacée. |
| Supprimer un compte (RGPD)     | Propriétaire, Support | Uniquement depuis une demande RGPD ; **anonymisation**, jamais suppression brute (les factures et l'historique sportif gardent une coquille) ; délai de 30 jours, annulable ; attestation délivrée. |
| Désactiver un compte           | Propriétaire, Support | Raison ; réversible ; la personne est prévenue.                                                                     |
| Couper une fonction pour tous  | Propriétaire   | Aperçu du nombre de clubs touchés ; taper « TOUS » ; le bandeau est proposé dans la foulée.                                  |
| Retirer un gestionnaire        | Propriétaire   | Existant : jamais soi-même ; il reste toujours au moins un propriétaire.                                                    |

### Trace de chaque action

Chaque geste du hub écrit une ligne dans le journal des gestionnaires
(`platform_action`) **et**, quand il touche une organisation, dans le journal de
cette organisation (visible de sa présidence). Une ligne dit qui, quoi, sur quoi,
quand, pourquoi (la raison saisie), depuis quelle session. Le journal n'est jamais
modifiable ni effaçable depuis l'écran. Aucun mot de passe, jeton ou donnée de santé
n'y est écrit.

### Données personnelles

Comme aujourd'hui, le hub montre des **comptes**, pas des noms de joueurs. Les
seules personnes nommées sont les responsables des organisations, les auteurs des
demandes de support et les gestionnaires eux-mêmes. Les tests de la console qui
cherchent des noms de joueurs couvrent chaque nouvelle page.

## 5. Décision qui change : la double authentification

La double authentification avait été retirée pour tous les comptes
(`docs/evolutions/2026-11-06-zzzzzzzzzzzzzz-securite-authentification.md`). Le
06/12/2026, Alex demande qu'elle soit **obligatoire pour les gestionnaires de
plateforme**. La décision devient :

- obligatoire pour entrer dans le hub (application d'authentification, codes de
  secours imprimables) ; donnée **avant** la session du hub, comme dans PRET ;
- toujours facultative (donc absente) pour les comptes des clubs et des fédérations,
  sauf nouvelle décision.

Mise en œuvre à l'étape 4 (07/12/2026) : le code est demandé une fois par session de
l'application ; un propriétaire retire la double authentification d'un autre
gestionnaire qui a perdu son téléphone, jamais la sienne ; le dernier propriétaire passe
par `npm run hub:reset-factor` sur le serveur. Les droits par défaut reprennent
exactement ceux d'avant ; un propriétaire les change rôle par rôle et page par page.

## 6. Les étapes

Dix étapes après la proposition. Une PR par étape, vers `main`, la suivante après fusion de la précédente. Chaque
étape met à jour ce document, `docs/MATRICE-DROITS.md` si une route change, et ajoute
une entrée dans `docs/evolutions/`.

| #  | Étape                                    | Contenu                                                                                                       |
| -- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 0  | Proposition                              | Ce document et le ticket de suivi (aucun code).                                                               |
| 1  | Coquille du hub                          | Menu latéral à six groupes, une adresse par page, `console.tsx` découpé en un fichier par page, redirection des anciennes adresses, assistant en panneau, bouton « Mes espaces » pour passer du hub à son club ou à sa fédération. Aucune fonction ajoutée ni retirée. **Livrée le 06/12/2026** (`docs/evolutions/2026-12-06-hub-etape-1-coquille.md`) ; l'assistant est une page ouverte depuis le bandeau en attendant le panneau. |
| 2  | Créer une fédération ou un club          | Formulaire (type, nom, pays, fédération de rattachement, président par e-mail) ; invitation du président, relance, annulation ; remplace `admin:bootstrap` pour l'usage courant (le script reste pour le tout premier compte). **Livrée le 06/12/2026** (`docs/evolutions/2026-12-06-hub-etape-2-creer.md`). |
| 3  | Carnet de contacts, prospects et partenaires | Tables propres à la plateforme (jamais celles des clubs), trois onglets, échanges, prochaine action, « Devenu client », partenaires et préavis, préremplissage décrit ci-dessus. **Livrée le 06/12/2026** (`docs/evolutions/2026-12-06-hub-etape-3-carnet.md`). |
| 4  | Sécurité des gestionnaires               | Double authentification obligatoire, codes de secours ; droits page par page selon le rôle. **Livrée le 07/12/2026** (`docs/evolutions/2026-12-07-hub-etape-4-securite.md`) : code une fois par session, 8 codes de secours, verrou après 5 erreurs, retrait par un propriétaire ; page « Droits et sécurité ». |
| 5  | Support et comptes                       | Écran Comptes (lien de mot de passe, déblocage, désactivation) ; accès de support durci (§4) ; recherche globale. **Livrée le 09/12/2026** (`docs/evolutions/2026-12-09-hub-etape-5-support-comptes.md`) : lecture seule par défaut, code de moins de 15 minutes, bandeau rouge, santé masquée, résumé à la présidence ; la personne désactivée reçoit un e-mail. |
| 6  | Accueil                                  | Les six tuiles, « À faire » assignable et reportable, fil d'actualités, seuils d'alerte. **Livrée le 09/12/2026** (`docs/evolutions/2026-12-09-hub-etape-6-accueil.md`) : chaque tuile mène à son écran, seuils changés par les propriétaires, report de 1 à 90 jours, « Tous les chiffres » replié. |
| 7  | Technique                                | Journal filtrable et exportable, erreurs récentes, contrôle des mails, état des sauvegardes, interrupteurs de fonction. **Livrée le 09/12/2026** (`docs/evolutions/2026-12-09-hub-etape-7-technique.md`) : quatre pages sous « Technique », erreurs sans donnée personnelle, renvoi d'un mail seulement s'il a échoué, coupure d'un module avec raison, le club voit la case grisée. |
| 8  | Argent                                   | Essais, codes de réduction, tarif solidaire, impayés consolidés. **Livrée le 09/12/2026** (`docs/evolutions/2026-12-09-hub-etape-8-argent.md`) : pages « Impayés » et « Remises et essais », tarif solidaire en pourcentage (100 % = gratuit) avec raison et fin, qui a pris chaque code, essai déplacé avec raison. |
| 9  | Communication                            | Annonces ciblées, bandeau, publication des nouveautés. **Livrée le 11/12/2026** (`docs/evolutions/2026-12-11-hub-etape-9-communication.md`) : trois pages sous « Communication », destinataires comptés avant l'envoi, une annonce par personne, e-mail au choix ; bandeau pour tous ou pour une fédération et ses clubs, avec début, fin et niveau ; nouveautés écrites en brouillon puis publiées, le français suffit. |
| 10 | Archiver et fusionner                    | Les deux actions destructrices avec leurs garde-fous, en dernier parce qu'elles s'appuient sur le journal, la double authentification et l'export. **Archiver : livré le 11/12/2026 (PR #268)** (`docs/evolutions/2026-12-11-hub-etape-10-archiver.md`) : carte « Archiver le club » sur la fiche, propriétaires seuls, export prêt et nom retapé, lecture seule 90 jours par la suspension, annulation, effacement proposé dans « À faire » puis confirmé. Clubs seulement. **Fusionner : en revue le 11/12/2026** (`docs/evolutions/2026-12-11-hub-etape-10b-fusionner.md`) : carte « Fusionner dans un autre club », même sport, aperçu chiffré, exports des deux clubs, accord daté des deux présidences, nom retapé ; les personnes et les comptes des joueurs, parents et coachs rejoignent le club d'accueil, le club absorbé est archivé avec son histoire, sans retour possible. |

Chaque page nouvelle reçoit sa visite guidée de première visite et ses infobulles,
selon les conventions du chantier « Aide intégrée » (attributs `data-tour`).

## 7. Questions encore ouvertes

Elles ne bloquent pas l'étape 1 ; elles seront tranchées à l'étape concernée.

- ~~Étape 2 : une fédération peut-elle déjà créer ses clubs elle-même ?~~ Tranché le
  06/12/2026 : oui, c'était déjà le cas ; le hub crée les fédérations et les clubs, un
  club placé dans une fédération reste une demande qu'elle accepte.
- ~~Étape 8 : le tarif solidaire est-il un pourcentage, un montant fixe, ou la gratuité ?~~ Tranché par
  Alex le 09/12/2026 : un pourcentage de 10 à 100 % (100 % = gratuité), avec une raison et une date de fin.
- ~~Étape 10 : après les 90 jours d'archivage, effacer (anonymiser) automatiquement, ou
  garder l'organisation en lecture seule sans limite ?~~ Tranché par Alex le 11/12/2026 :
  le hub propose (« À faire »), un propriétaire confirme en retapant le nom ; rien ne
  s'efface tout seul. C'est ce que fait la PR #268.
