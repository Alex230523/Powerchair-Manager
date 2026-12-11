# Hub de la plateforme, étape 10 (seconde partie) : fusionner deux clubs

Fin de la dixième étape du hub (`docs/HUB-PLATEFORME.md` §4 « Actions destructrices », ticket #185). La première partie (archiver) est la PR #268.

## Ce que voit le gestionnaire

Sur la fiche du club qui disparaît (`/console/organizations/<id>`), une carte « Fusionner dans un autre club ».

1. **Club d'accueil** : un club du même sport, ni la démonstration, ni un club archivé ou fermé.
2. **Voir l'aperçu**, en chiffres, jamais en noms :
   - ce qui rejoint le club d'accueil : les personnes ajoutées (sans équipe), celles qui y sont déjà (même personne), les doublons probables (même nom, même date de naissance), les comptes repris ;
   - ce qui reste dans le club absorbé, archivé : saisons, équipes, écritures, factures ;
   - ce qui n'est pas repris : la présidence et les coachs d'une seule équipe ;
   - deux avertissements : fédérations différentes, club d'accueil sans présidence.
3. **Préparer les exports** : les deux exports complets doivent être prêts depuis moins de 7 jours.
4. **Fusionner** : l'accord écrit des deux présidences (case et date, dans les 12 derniers mois), une raison, le nom du club absorbé retapé. Si les membres ont changé depuis l'aperçu, le serveur refuse (`MERGE_CHANGED`) : on regarde l'aperçu de nouveau.

## Ce qui bouge, ce qui reste (décisions)

- **Les personnes** rejoignent le club d'accueil avec leur nom, date de naissance, e-mail, téléphone et adresse. Une personne déjà présente, ou un doublon probable, est **reliée** sans nouvelle fiche. L'ancienne fiche passe « transférée » et pointe vers la nouvelle (`merged_into`).
- **Ne passent pas** : les données de santé et les accords de publication du nom. Ils ont été donnés à l'autre club ; le club d'accueil les redemande.
- **Les liens parent-enfant** entre deux personnes reprises suivent, avec les mêmes droits.
- **Les comptes** des joueurs, parents et coachs (non limités à une équipe) reçoivent le même rôle et les mêmes droits délégués dans le club d'accueil. La **présidence** et les **coachs d'une seule équipe** ne sont pas repris : leurs droits dépendent d'un club ou d'une équipe qui n'existe plus là-bas ; le club d'accueil les invite s'il le souhaite.
- **Saisons, équipes, matchs, argent et documents restent** dans le club absorbé : deux ASBL tiennent deux comptabilités, et une équipe d'un club n'est pas une équipe de l'autre. Le club absorbé est **archivé** (étape 10, première partie) : lecture seule 90 jours, puis effacement proposé dans « À faire » et confirmé par un propriétaire (décision d'Alex du 11/12/2026).
- **Pas de retour en arrière** : l'archivage d'un club fusionné ne s'annule pas (`ARCHIVE_FROM_MERGE`), ses membres vivant déjà dans l'autre club.

## Garde-fous

- **Propriétaires seuls**, avec l'écriture sur « Organisations ». Deux clubs différents (`MERGE_SAME`), du même sport (`MERGE_SPORT`), ni démonstration ni club archivé.
- Les deux présidences sont prévenues par mail (catégorie « sécurité ») : l'absorbée avec le lien vers son export (30 jours), l'accueil avec le nombre de personnes à ranger dans ses équipes.
- **Journal** (`platform_action`) : `merge.absorbed` et `merge.target`, avec la raison, la date de l'accord et les chiffres, jamais un nom. Audit du club d'accueil : `platform.merge_received`.

## Base de données

Migration `db/migrations/0184_hub_merge.sql` : table `hub_merge` (un club n'est absorbé qu'une fois), qui garde l'archivage lié et les chiffres.

## Fichiers

- `src/domains/console/merge.ts` (aperçu, fusion, vue) ; `archive.ts` partage `startArchive`, `readyExport` et refuse d'annuler un archivage de fusion.
- Écran `src/components/console/merge.tsx`, mots dans `merge-copy.ts` ; codes d'erreur dans `access-copy.ts` et `src/lib/english.ts`.
- Route `src/app/api/console/merge/route.ts` (ligne ajoutée à `tests/access-matrix.ts` et `docs/MATRICE-DROITS.md`).
- Tests : `tests/hub-merge.test.ts`, `tests/integration/hub-merge.integration.ts`, `tests/e2e/hub-merge.spec.ts`.
