# Hub de la plateforme, étape 10 (première partie) : archiver un club

Dixième étape du hub (`docs/HUB-PLATEFORME.md` §4 « Actions destructrices », ticket #185). Elle a deux actions, livrées en deux PR : **archiver** ici, **fusionner** ensuite (10b), parce que fusionner déplace des joueurs, des rôles, des saisons et des doublons, et mérite sa propre relecture.

## Ce que voit le gestionnaire

Sur la fiche d'un club (`/console/organizations/<id>`), une carte « Archiver le club ».

1. **Préparer l'export** : le hub demande l'export complet du club (le même que celui que la présidence demande elle-même, construit par la même tâche).
2. **Archiver le club** : possible seulement quand l'export est prêt depuis moins de 7 jours (`EXPORT_NOT_READY`). Une raison (5 à 400 caractères) et le nom du club retapé (`NAME_MISMATCH` sinon ; casse et espaces ignorés).
3. Le club passe en **lecture seule pendant 90 jours**. La carte montre qui a archivé, quand, la raison et la date de fin. Le bouton « Réactiver » de la suspension disparaît : seule la carte ramène le club (`ORG_ARCHIVED` côté serveur).
4. **Annuler l'archivage** pendant ces 90 jours, avec une raison : le club revient comme il était (suspendu ou non avant), le lien d'export se ferme.
5. **Après 90 jours**, « À faire » affiche « Clubs archivés depuis 90 jours : effacer ou annuler l'archivage » (règle `archiveDue`, aussi dans SYLAS). Un propriétaire choisit : **Effacer le club** (nom retapé) ou annuler.

## Garde-fous

- **Propriétaires seuls**, avec l'écriture sur la page « Organisations ». Le support et la finance voient la carte, sans bouton.
- **Clubs seulement** (`ARCHIVE_CLUB_ONLY`) : une fédération porte ses clubs, son archivage demande une règle à part (plus tard). **Jamais la démonstration** (`ARCHIVE_DEMO`).
- La lecture seule passe par la **suspension** que toute la plateforme applique déjà (refus des écritures dans `principal()`), avec le texte « Archivé jusqu'au jj/mm/aaaa : raison » dans le bandeau du club.
- La **présidence** reçoit un mail (sorte `platform_announcement`, catégorie « sécurité », donc même si elle a coupé les autres mails) avec la raison, la date et le lien vers l'export, valable **30 jours**. Elle est prévenue aussi de l'annulation.
- L'**effacement** est la fermeture d'un club (`closeClub`, celle de la résiliation) : tout part sauf la comptabilité que la loi garde ; les personnes qu'elle nomme sont anonymisées. L'export est vidé aussi. Un certificat (ce qui a été effacé, gardé, anonymisé) reste dans `hub_archive`.
- **Journal** (`platform_action`) : `archive.export`, `archive`, `archive.cancel`, `archive.erase`, avec la raison, jamais une donnée de personne. Audit du club : `platform.archive`, `platform.archive_cancelled`.

## Décision en attente

Après 90 jours : effacer tout seul, proposer puis confirmer, ou garder en lecture seule sans limite ? Question posée à Alex le 11/12/2026. La PR suit la piste recommandée (proposer, un propriétaire confirme) ; un autre choix changera seulement l'étape 5.

## Base de données

Migration `db/migrations/0183_hub_archive.sql` (0182 laissée à la PR des adversaires et compétitions, dont la 0181 doublonne celle de main) : `organization.archived_at`, table `hub_archive` (un seul archivage en cours par club), `club_export.for_archive`, la contrainte `mail_job_resource_type_check` accepte `organization`. `hub_archive` et `platform_action` rejoignent les tables gardées à la fermeture d'un club (`keptTables`).

## Fichiers

- `src/domains/console/archive.ts` (commandes, vue), règle `archiveDue` dans `service.ts`, `home-rules.ts` et `src/domains/sylas/`.
- Écran `src/components/console/archive.tsx`, mots dans `archive-copy.ts` ; codes d'erreur dans `access-copy.ts` et `src/lib/english.ts`.
- Route `src/app/api/console/archive/route.ts` (ligne ajoutée à `tests/access-matrix.ts` et `docs/MATRICE-DROITS.md`).
- Tests : `tests/hub-archive.test.ts`, `tests/integration/hub-archive.integration.ts`, `tests/e2e/hub-archive.spec.ts`.
