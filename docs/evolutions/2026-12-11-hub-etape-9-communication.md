# Hub de la plateforme, étape 9 : la communication

Neuvième étape du hub (`docs/HUB-PLATEFORME.md` §3 « Communication », ticket #185). Le groupe « Communication » du menu, jusqu'ici annoncé « bientôt », ouvre ses trois pages. Elles ont leur propre ligne dans les droits par page (`communication`) : les propriétaires et le support écrivent, la finance et la lecture seule lisent. Un propriétaire peut changer ces cases dans « Droits et sécurité ».

Seul le français est obligatoire. Les champs néerlandais et anglais sont repliés : sans traduction, la personne lit le français.

## Annonces (`/console/announcements`)

- **Pour** : toute la plateforme, une fédération et ses clubs, ou un pays.
- **Qui** : tous les membres, présidents seulement, présidents + équipe fédérale + coachs, coachs, arbitres, joueurs et parents. Le choix se fait sur les rôles en cours dans l'organisation.
- **Compter les destinataires** avant d'envoyer : « 12 personnes dans 4 organisations ». Le bouton d'envoi reprend ce nombre ; s'il a changé entre-temps, le serveur refuse (`RECIPIENTS_CHANGED`) et il faut recompter. Personne ne correspond : refusé (`NO_RECIPIENTS`).
- **Chaque personne une seule fois**, même membre de deux clubs (un club passe avant une fédération). **Jamais** la démonstration, **jamais** un club suspendu, jamais un compte désactivé.
- L'annonce arrive dans les **notifications** (catégorie « Administration ») et, si la case est cochée, **par e-mail** (`mail_job`, sorte `platform_announcement`, ressource `announcement`). Chacun garde ses réglages : qui a coupé les e-mails ne la reçoit que dans l'application.
- L'historique montre, pour chaque annonce, le public, le nombre de destinataires, combien l'ont lue, qui l'a envoyée. Le journal (`announcement.send`) garde le public et le nombre, **jamais les personnes ni le texte**.

## Bandeau (`/console/banner`)

- Une phrase (200 caractères au plus) en haut de toutes les pages des organisations, ou seulement d'une fédération et de ses clubs.
- **Début** et **fin** (la fin doit venir après le début et ne pas être passée : `PERIOD_PAST`), **niveau** « Information » (bleu) ou « Attention » (jaune). Aperçu avant de le poser.
- Le bandeau d'une fédération passe avant le bandeau général dans ses clubs ; entre deux du même genre, le plus récent. **Retirer** l'arrête tout de suite. Les anciens restent listés.
- Il passe par l'espace de travail (`/api/workspace`, champ `banner`) et s'affiche sous le bandeau rouge de l'accès de support, qui reste au-dessus. Il ne porte aucun bouton : c'est la plateforme qui parle, pas le club.
- Journal : `banner.set`, `banner.stop`.

## Nouveautés (`/console/releases`)

- Une note de version écrite à l'écran rejoint la page « Nouveautés » de chacun, à côté des fichiers de `content/changelog` qui restent écrits avec le code.
- Mêmes règles qu'un fichier : date, pour qui (tout le monde, présidents, coachs, joueurs, parents, fédérations), page à ouvrir, titre (90 caractères) et texte (20 à 400). Son identifiant a la même forme (`2026-12-11-hub-xxxxxxxx`), donc « lu », le badge « Nouveau » et la fenêtre après connexion marchent pareil.
- **Brouillon** d'abord, puis **Publier** ; **Retirer** l'enlève de la page de chacun. Le nombre de lectures s'affiche une fois publiée.
- Journal : `release.draft`, `release.publish`, `release.withdraw`.

## Base de données

Migration `db/migrations/0181_hub_communication.sql` (0180 laissée au fil des tâches tournantes, dont la 0179 doublonne celle de main) : `hub_announcement`, `hub_banner`, `hub_release` ; la contrainte `mail_job_resource_type_check` accepte `announcement`.

## Fichiers

- `src/domains/console/communication.ts` (commandes, destinataires, vue), `banner.ts` (lecture du bandeau pour l'espace de travail, sans dépendance au hub).
- `src/domains/news/schema.ts` (`releaseEntry`, `mergeEntries`) et `service.ts` (les nouveautés publiées du hub rejoignent celles des fichiers).
- Écrans `src/components/console/communication.tsx`, `banner.tsx`, `releases.tsx`, mots dans `communication-copy.ts` ; `src/components/platform-notice.tsx` en haut des pages.
- Route `src/app/api/console/communication/route.ts` (lignes ajoutées à `tests/access-matrix.ts` et `docs/MATRICE-DROITS.md`).

## Tests

- `tests/hub-communication.test.ts` : public, repli sur le français, tri des nouveautés, droits par défaut, objet du mail.
- `tests/integration/hub-communication.integration.ts` : compte sans doublon ni démo ni club suspendu, envoi refusé sans droit ou si le nombre a changé, e-mail au choix, bandeau d'une fédération ou général, nouveauté publiée puis retirée.
- `tests/e2e/hub-communication.spec.ts` : les trois pages à 390 px sans défaut axe, le bandeau visible dans le club de la fédération, la nouveauté sur « Nouveautés ».

## Reste à faire

- Étape 10 : archiver et fusionner.
- Une annonce part dans la même transaction pour tous ses destinataires ; au-delà de quelques milliers de personnes, il faudra la découper en lots.
