# Hub de la plateforme, étape 7 : la technique

Septième étape du hub (`docs/HUB-PLATEFORME.md` §3 « Technique et sécurité », ticket #185). Le groupe « Technique » du menu compte maintenant quatre pages ; « Gestionnaires » et « Sécurité » passent dans un groupe à part, « Gestionnaires et sécurité » (six groupes, cinq entrées au plus, comme le veut `docs/NAVIGATION.md`).

## Journal (`/console/journal`)

- Une seule liste pour **les actions des gestionnaires** (accès de support, coupures, exports, comptes…) et **les événements sensibles** des organisations (connexions refusées, clés, purges…).
- Filtres : personne, action, organisation, du… au…, source (tout, gestionnaires, événements sensibles). Les 300 lignes les plus récentes s'affichent ; au-delà, le dire et proposer l'export.
- **Exporter (CSV)** : les lignes filtrées, 5 000 au plus. L'export lui-même s'écrit au journal (`journal.export`).
- Le détail d'un événement sensible n'est **jamais** montré ni exporté : il peut contenir une adresse. Seuls la sorte, la gravité, l'organisation et la date le sont.
- Le journal se **lit** seulement : la page ne peut pas monter au-dessus de « lecture ».

## Erreurs et mails (`/console/errors`)

- **Erreurs récentes** : chaque erreur inattendue d'une route (par `failure()`) ou d'un rendu (par `onRequestError` de Next) est comptée **une fois par sorte et par endroit** (table `app_error`). Le message est nettoyé avant d'être écrit : adresses e-mail, liens, identifiants, valeurs entre guillemets, `(champ)=(valeur)` de Postgres, longs jetons et chiffres deviennent des marques (`<e-mail>`, `<n>`…). Jamais un nom, une adresse ni une valeur.
- **Marquer réglée** : l'erreur passe en bas ; si elle revient, elle se rouvre et son compteur continue.
- **Mails** : les comptes de la semaine par état, puis les mails en échec ou incertains des 30 derniers jours, avec leur modèle, leur organisation et leur code d'erreur, **jamais leur destinataire ni leur texte**.
- **Renvoyer** : seulement un mail **en échec**. Un mail « incertain » est peut-être arrivé : il n'est jamais renvoyé d'office (refus `MAIL_NOT_FAILED`). Chaque renvoi est écrit au journal (`mail.retry`).
- **Aperçu des modèles** (replié) : chaque modèle de mail, dans chaque langue, tel que la personne le lit, rempli de valeurs d'exemple.
- Qui modifie : propriétaires, **support** (« je n'ai pas reçu le mail » arrive chez lui) et **finance** (qui suivait déjà les mails dans Santé).

## Sauvegardes (dans « Santé »)

Une carte en tête de Santé : dernière sauvegarde, dernier test de restauration, réussis ou non. « En retard » après deux jours sans copie réussie ou 35 jours sans test de restauration. Les scripts `scripts/backup.sh` et `scripts/restore-check.sh` l'écrivent dans `backup_run` quand `RECORD_URL` est donnée (voir `docs/PRODUCTION.md`, « Sauvegardes »). Tant que rien n'est écrit, la carte dit « Jamais enregistrée ».

## Interrupteurs (`/console/switches`)

- **Couper un module** (finances, cotisations, matériel, matchs, licences, rappels, communication, statistiques, déplacements, financements) pour **une organisation**, pour **tous les clubs d'une fédération** (en coupant la fédération) ou pour **toutes les organisations**. Une raison est obligatoire (5 caractères au moins) et gardée au journal (`switch.off`, `switch.on`).
- **Rien n'est effacé** : couper cache le module, rallumer rend tout.
- Le **choix du club reste à lui** : une nouvelle colonne `own_disabled_modules` garde ce que le club a coupé, `platform_disabled_modules` ce que la plateforme coupe. `disabled_modules`, que tout le reste de l'application lit déjà, devient l'union des deux, tenue par la base (déclencheurs de la migration `0170`). Une organisation créée pendant une coupure générale la reçoit aussi.
- Côté club (Réglages › Modules) : la case d'un module coupé par la plateforme est **grisée**, avec la phrase « Les cases grisées sont coupées par la plateforme, pour l'instant. Écrivez-nous si vous en avez besoin. » Le club ne peut pas la rallumer ; ce qu'il enregistre ne touche que son propre choix.
- Qui modifie : les propriétaires. Les autres lisent (finance compris : couper un module reste une décision de propriétaire).

## Fichiers

- Migration `db/migrations/0170_hub_technical.sql` (`app_error`, `backup_run`, `hub_switch`, `hub_switch_reason`, colonnes et déclencheurs de modules).
- `src/domains/jobs/app-errors.ts`, `src/domains/console/technical.ts`, routes `/api/console/journal` et `/api/console/technical`.
- Écrans `src/components/console/{journal,errors,switches}.tsx`, mots dans `technical-copy.ts`.
- Droits par page : `journal`, `errors`, `switches` dans `src/domains/console/hub-access.ts`.
- Tests : `tests/hub-technical.test.ts`, `tests/integration/hub-technical.integration.ts`, `tests/integration/wave6.integration.ts` (case du club), `tests/e2e/hub-technical.spec.ts` (390 px, axe).
