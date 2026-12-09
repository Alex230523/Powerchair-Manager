# Hub de la plateforme, étape 5 : support et comptes

Cinquième étape du hub (`docs/HUB-PLATEFORME.md` §3 et §4, ticket #185). Trois morceaux : l'écran **Comptes**, l'**accès de support durci** et la **recherche** du hub.

## Comptes (Support › Comptes)

Nouvelle page `/console/accounts` (et `/console/accounts/<compte>`).

- Chercher une personne par **adresse e-mail ou nom** (trois caractères au moins).
- La fiche montre : actif ou désactivé, **bloqué** après dix mots de passe faux (et jusqu'à quand), dernière connexion, sessions ouvertes, date de création, organisations et rôles, et ce que la plateforme a déjà fait sur ce compte.
- Quatre gestes, chacun écrit au journal des gestionnaires (`platform_action`) et au journal de sécurité :
  - **Envoyer un lien de nouveau mot de passe** : le même lien que « Mot de passe oublié », valable une heure, envoyé dans la boîte de la personne. Le hub **ne voit ni ne choisit jamais** un mot de passe ; aucune commande n'a de champ pour en porter un.
  - **Débloquer** : efface les essais ratés de l'adresse.
  - **Désactiver**, avec une raison : la personne ne peut plus se connecter, ses sessions sont fermées tout de suite, et elle **reçoit un e-mail** avec la raison (nouveau modèle `account_status`).
  - **Réactiver**, avec une raison : même e-mail, « votre compte est de nouveau actif ».
- **Jamais** le compte d'un gestionnaire de la plateforme (il se gère dans « Gestionnaires »), jamais le sien.
- Droits (étape 4) : nouvelle page « Comptes » dans le tableau des droits. Par défaut **support modifie**, finance et lecture seule **lisent** ; qui lit voit l'adresse masquée (`c…@club.be`) et aucun bouton.
- L'e-mail de désactivation ne part que si le compte est **toujours** désactivé au moment de l'envoi (réactivé entre-temps : il ne part pas). Il vit hors de toute organisation (`mail_job.resource_type = 'account'`).

## Accès de support durci (§4)

« Ouvrir comme président (support) » existait. Les sept garde-fous du §4 sont maintenant appliqués :

1. **Lecture seule par défaut.** Modifier se demande en cochant « Modifier des données », avec une **seconde raison**. L'ouverture et le droit de modifier sont **deux lignes** du journal des gestionnaires et du journal de l'organisation (`platform.borrow`, `platform.borrow.write`). En lecture seule, le serveur refuse **toute** modification dans l'organisation (`SUPPORT_READ_ONLY`, à l'entrée de l'API, `src/lib/http.ts`).
2. **Code récent** : si le dernier code de double authentification date de plus de **15 minutes**, la fenêtre redemande un code, puis ouvre l'accès.
3. **Bandeau rouge** sur toutes les pages de l'organisation : « Vous êtes dans X en tant que support, jusqu'à 15 h 30. Lecture seule. » avec **Terminer**, qui ramène au hub. Il ne se ferme pas.
4. Toujours la **présidence** de l'organisation, jamais le compte d'une personne (inchangé).
5. **Santé masquée** : pendant l'accès, les droits `people.sensitive` et `documents.sensitive` sont retirés, même en modification (y compris les deux écrans qui lisaient les droits du rôle : équipes et déplacements).
6. **Propriétaire et support seulement** (déjà à l'étape 4) ; un **seul accès ouvert à la fois** par gestionnaire, quelle que soit l'organisation.
7. La présidence est prévenue à l'ouverture (lecture seule ou modification, raisons, heure de fin) **et à la fin**, avec le **nombre d'actions et leur type** (« 2 action(s) faite(s) : team.update (2) »). Le résumé est gardé avec l'accès (`platform_borrow.summary`) et montré dans la fiche de l'organisation. La fin est la même que l'accès soit terminé à la main, à son heure, ou avec le retrait du gestionnaire.

Les accès ouverts avant cette étape pouvaient modifier : ils sont marqués comme tels, le journal reste vrai.

## Recherche du hub

Une case **Rechercher dans le hub** en haut du menu, sur toutes les pages. Résultats sur `/console/search` : clubs et fédérations, comptes, contacts et prospects, demandes de support, **chacun seulement si la page est permise** à ce gestionnaire. Jamais dans les données d'un club (joueurs, documents, son carnet).

## Technique

- Migration `0159_hub_support.sql` : `platform_borrow.write`, `write_reason`, `summary` ; type de mail `account`.
- `src/domains/console/borrow.ts` (accès de support), `accounts.ts`, `search.ts` ; routes `/api/console/accounts`, `/api/console/search`.
- `src/domains/access/service.ts` : `supportRights` (santé masquée), `supportBanner` (donné au bandeau par `/api/workspace`).
- Événements de sécurité : `support.borrow_write`, `account.deactivated`, `account.reactivated`, `account.unlocked`, `account.reset_sent`.
- Écrans : `src/components/console/borrow.tsx`, `accounts.tsx`, `search.tsx`, `search-box.tsx`, `src/components/support-banner.tsx`, textes dans `support-copy.ts` (fr, nl, en).

## Tests

- `tests/hub-support.test.ts` : lecture seule par défaut, garde à l'entrée de l'API, santé masquée, droits par défaut, adresse masquée, aucune commande ne porte de mot de passe.
- `tests/integration/hub-support.integration.ts` : code récent, raison d'écriture, un accès à la fois, bandeau et droits sans santé, résumé à la fin ; recherche, déblocage, lien, désactivation avec e-mail, réactivation, refus sur un gestionnaire ; recherche selon les droits.
- `tests/e2e/hub-support.spec.ts` (390 px, axe) : comptes et recherche. `international-console.spec.ts` vérifie le bandeau rouge, le refus en lecture seule et « Terminer ».

## Ce qui reste pour plus tard

- Les **demandes RGPD** du menu Support restent « bientôt » (suppression de compte par anonymisation, §4) : elles viennent avec l'étape 10, qui pose aussi l'export et l'archivage.
- Le résumé de fin cite les actions par leur code technique (`team.update`) ; la présidence en lit le détail, avec les libellés, dans son journal.
