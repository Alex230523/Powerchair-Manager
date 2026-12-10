# Navigation : où ranger un écran

Ce document fixe comment la plateforme se range, pour que quelqu'un qui n'a pas l'habitude du numérique s'y retrouve. Il complète [DESIGN.md](DESIGN.md) (l'apparence). Décidé avec Alex le 05/12/2026 ; suivi des étapes dans le ticket GitHub « Ranger la navigation ».

## Les huit règles

1. **Six groupes au plus dans le menu, cinq entrées au plus par groupe.** Le groupe de la page ouverte est déplié, les autres repliés.
2. **Une chose à un seul endroit du menu.** Un écran a une seule place ; la recherche (Ctrl+K) trouve le reste.
3. **L'accueil dit quoi faire maintenant**, selon le rôle : les trois ou quatre gestes du jour, puis les alertes.
4. **Deux niveaux d'onglets au plus** (onglets, puis sous-onglets). Chaque onglet a sa propre adresse.
5. **Un seul bouton principal par écran**, en haut à droite. Les autres actions vont dans « Plus d'actions », toujours au même endroit.
6. **Ce qui est long et secondaire se replie.** Jamais ce pour quoi on vient sur l'écran. Un bloc qui signale un manque ou un retard s'ouvre tout seul et garde un compteur lisible replié. Les données de santé sont repliées par défaut.
7. **Les filtres se rangent** derrière « Filtrer », avec le nombre de filtres actifs.
8. **Toujours une icône et un mot**, jamais une icône seule ; des mots de tous les jours.

Aucune fonction ne disparaît pour faire de la place : chaque écran garde son adresse.

## Les menus

Le menu est construit dans `src/components/menu.ts` (`menuGroups`). Chaque entrée reste soumise aux droits de la personne et aux modules coupés par le club. En tête : **Accueil** ; en pied : **Réglages**.

| Profil | Groupes |
| --- | --- |
| Président, coach | Agenda · Sport · Membres · Argent · Club · Fédération |
| Joueur, parent | Ma semaine · Au club · Compétitions |
| Fédération | Agenda · Clubs et licences · Compétitions · Formation · Administration |
| Arbitre | Mes matchs · Infos |

Le staff d'une sélection nationale garde en plus le groupe « Sélection nationale ».

## Une entrée, plusieurs pages : les onglets de section

Des pages qui vont ensemble forment **une** entrée du menu, et deviennent des onglets en haut de chacune d'elles (`entry()` dans `menu.ts`, rendu par la mise en page `app-shell.tsx`, classe `.section-tabs`) :

| Entrée | Onglets |
| --- | --- |
| Compétitions (club) | Matchs · Tournois · Trophées |
| Tournois (joueur, parent, fédération, arbitre) | Tournois · Trophées |
| Joueurs (club) | Joueurs · Anciens joueurs · Classification |
| Communication (club) | Communication · Modèles d'e-mails |
| Licences et classifications (fédération) | Licences · Registre des classifications |
| Discipline (fédération) | Discipline · Commission |

Règles de ces onglets :

- **Le droit décide** : un onglet n'apparaît que si la personne peut ouvrir la page. S'il ne reste qu'une page, l'entrée prend son nom et n'a pas d'onglets.
- **Seulement sur la page elle-même** : la fiche d'un joueur ou d'un tournoi n'affiche pas les onglets de la liste.
- **Pas de bouton en double** : l'ancien bouton qui menait à une page devenue onglet est retiré (« Galerie des trophées », « Modèles d'e-mails »).
- Les onglets internes d'une page (Finances, Réglages) restent dans la page : ils forment le second niveau.

Ajouter un écran : choisir son groupe dans le tableau ci-dessus ; si le groupe a déjà cinq entrées, en faire l'onglet d'une entrée voisine plutôt qu'une sixième entrée. `tests/navigation-menu.test.ts` vérifie les limites et l'absence de doublon pour chaque profil.

## Les briques pour ranger un écran

Trois composants partagés appliquent les règles 5 à 8. Un écran qu'on range les utilise plutôt que d'écrire son propre geste. On les voit tous, en clair et en sombre, dans la galerie `/fr/design` (développement seulement).

| Brique | Fichier | Règle | Comment l'utiliser |
| --- | --- | --- | --- |
| « Plus d'actions » | `PageHeader({ more })` dans `ui.tsx`, `MoreMenu` dans `more-menu.tsx` | 5 et 8 | Le bouton principal reste dans `actions` ; les autres gestes (exporter, imprimer, importer, archiver…) vont dans `more`, sous forme d'action (`run`) ou de page (`href`). Le bouton montre une icône **et** le mot « Plus d'actions », juste avant le bouton principal. |
| Bloc dépliable | `Fold` dans `fold.tsx` | 6 | `title`, `icon`, `badge` (compteur ou montant lisible replié). `defaultOpen` pour un bloc qui signale un manque ou un retard (il s'ouvre aussi quand l'alerte arrive avec les données). `sensitive` pour la santé : replié, le contenu n'est pas dans la page, et son bouton « Modifier » n'apparaît qu'une fois le bloc ouvert ; `tone="confidential"` garde le cadre en pointillés. `actions` dans l'en-tête, hors du bouton qui replie. |
| « Filtrer » | `Filters` dans `filters.tsx` | 7 | `active` = nombre de filtres choisis, affiché sur le bouton et lu par le lecteur d'écran ; `onClear` ajoute « Effacer les filtres ». Les champs restent montés quand le panneau est fermé : un choix n'est jamais perdu. La recherche libre reste visible au-dessus de la liste. |
| Pastilles de filtre | `FilterPills` dans `player-stats-table.tsx` | 7 | Pour un choix unique parmi quelques valeurs courtes (au plus cinq ou six) qu'on change souvent : toutes visibles, celle choisie est pleine (`aria-pressed`). Au-delà, ou pour plusieurs critères, « Filtrer ». |
| Légende des sigles | `ColumnLegend` dans `player-stats-table.tsx` | — | Tout tableau dont les en-têtes sont des sigles (J, V, N, D, CJ…) les explique dans une légende juste dessous, et chaque en-tête porte le mot entier dans un `abbr`. |
| Colonne des noms figée | classe `.data-table.sticky-first` (pages.css) | — | Un tableau plus large que l'écran garde sa première colonne (le nom) visible pendant le défilement horizontal. |

Les mots viennent de `bricks-copy.ts` (fr, nl, en). Les styles sont dans `src/app/pages.css`. Écrans déjà rangés : « Absences annoncées » (Présences, étape 2) ; Joueurs, Coachs, fiche joueur et Inscriptions (étape 3) ; Calendrier, Tâches et fiche d'un déplacement (étape 4) ; Matchs, fiche d'un tournoi et parcours d'un match (étape 5) ; Documents, Vie de l'ASBL et Communication (étape 6) ; l'accueil (étape 7) ; Équipes de la fédération, Équipes nationales et espace de l'arbitre (étape 8). Un nouvel écran suit les mêmes règles dès sa création. Une fenêtre ouverte depuis « Plus d'actions » (export, import) reçoit `open` et `onClose` de la page et n'affiche plus son propre bouton ; `ExportButton` le fait aussi depuis l'étape 5.

## Historique

| Date | Étape | Ce qui a changé |
| --- | --- | --- |
| 05/12/2026 | 1. Le menu | Groupes revus pour les cinq profils, doublons retirés (Tournois, Documents, Transferts), onglets de section, « Cotisations » en tête du groupe Argent, « Règlement et pays » dans Administration |
| 06/12/2026 | 2. Les briques | « Plus d'actions » dans l'en-tête des pages (icône et mot), bloc dépliable unique `Fold`, bouton « Filtrer » avec le nombre de filtres actifs ; « Absences annoncées » passe au nouveau bloc |
| 06/12/2026 | 3. Membres | Joueurs et Coachs : « Ajouter » seul en haut, Exporter, Importer, Inscriptions, Cotisations, Anciens coachs et Créer un rôle dans « Plus d'actions » ; équipe et poste derrière « Filtrer », la recherche reste visible. Fiche joueur : « Handicap et santé » replié (`sensitive`). Inscriptions : les demandes d'abord, les formulaires et leur éditeur repliés dessous, ouverts s'il n'y en a aucun ou pendant une modification |
| 07/12/2026 | 4. Agenda | Calendrier : « Nouvel événement » seul ; Planifier la saison, Ajouter un lieu, Gérer les lieux, Déplacements, Tournois et Documents dans « Plus d'actions » ; type, équipe et lieu derrière « Filtrer », la date reste visible. Tâches : « Nouvelle tâche » seule ; Depuis un modèle, Année et Année administrative dans « Plus d'actions » ; catégorie, responsable et tâches faites derrière « Filtrer », les vues restent visibles. Fiche d'un déplacement : Documents (ouvert s'il en manque), Soins (`sensitive`, ouvert les jours du déplacement) et Budget (total lisible replié) passent au bloc dépliable |
| 09/12/2026 | 5. Sport | Matchs : « Nouveau match » seul ; l'export dans « Plus d'actions » ; « Afficher » (à venir, joués, tous) reste visible, équipe et type derrière « Filtrer ». Fiche d'un tournoi : « Ajouter une journée » seule ; Modifier, Inviter des clubs et Clôturer dans « Plus d'actions », la clôture se confirme dans l'avis qui s'affiche ; Statistiques des joueurs (nombre lisible replié) et Règles repliées. Parcours d'un match : « Guide du jeu » dans « Plus d'actions », la page publique repliée tant que son lien n'existe pas. Présences était déjà en ordre (onglets Appel, Saison, Statistiques ; absences repliées depuis l'étape 2) : rien n'a bougé |
| 09/12/2026 | 6. Club | Documents : Relancer les documents manquants, Associer à un entraînement et Actualiser dans « Plus d'actions » ; état et catégorie derrière « Filtrer », la recherche reste visible ; Demander un document, Documents obligatoires et Modèles de documents repliés sous la liste. Vie de l'ASBL : l'historique du registre replié (nombre lisible replié) ; « Planifier une réunion » ouvert tant que l'assemblée de l'année n'est pas planifiée, replié ensuite. Communication : les brouillons d'abord, les newsletters déjà envoyées repliées dessous ; les onglets ne bougent pas |
| 09/12/2026 | 7. Accueils | En haut de l'accueil, « Créer » seul ; Statistiques et Réglages du club dans « Plus d'actions ». « À faire » montre d'abord les quatre gestes les plus urgents (danger, puis avertissement, puis le reste), les autres derrière « Voir les N autres ». Ce que je dois faire maintenant passe avant les alertes : la carte de démarrage, « À faire » et le bloc du rôle (prochain rendez-vous, équipes du coach, journée de la fédération) viennent avant l'assistant de fin de saison et l'abonnement au calendrier |
| 09/12/2026 | 8. Fédération et arbitre | Équipes de la fédération : l'export CSV dans « Plus d'actions » ; club, catégorie et niveau derrière « Filtrer ». Équipes nationales : « Nouvelle équipe nationale » repliée dès qu'une équipe existe, ouverte tant qu'il n'y en a aucune. Espace de l'arbitre : les deux guides (le jeu, le fauteuil) dans « Plus d'actions ». Les autres écrans de la fédération (clubs, affiliations, licences, discipline, formations, circulaires, commission, registre, règlement) avaient déjà un seul bouton principal et leurs demandes en tête : rien n'a bougé. Fin du plan en 8 étapes |
| 10/12/2026 | Sport Easy, étape 3 | Trois briques de plus : pastilles de filtre, légende des sigles sous un tableau, colonne des noms figée. Premier écran : le tableau des joueurs (Statistiques) et « Mes statistiques » |
