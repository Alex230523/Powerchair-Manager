# Matrice des droits

Fichier généré par `npm run audit:access` depuis `tests/access-matrix.ts` : ne pas le modifier à la main.

Chaque route d'API est appelée pour de vrai par chaque rôle (`tests/audit/access.spec.ts`), sur le club de démo, un deuxième club, la fédération de démo et une deuxième fédération. Le test échoue si la réponse diffère de ce tableau, si une lecture montre des données de l'autre club ou de l'autre fédération, ou si une écriture au corps vide est acceptée.

Lecture (GET) : « oui » accès, « connexion » il faut se connecter, « refusé » le rôle n'y a pas droit, « introuvable » rien à son nom (ou un identifiant qui n'existe pas), « invalide » requête incomplète, « · » pas de lecture.

## Routes d'API

| Route | Visiteur | Président | Coach | Joueur | Parent | Fédération | Arbitre | Permanent fédéral | Président club B | Fédération B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/api/absences` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/account/avatar` | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/accounts` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/accounts/book` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/accounts/journal` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/accounts/export` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/affiliations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/association` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/attendance` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/auth/[...all]` | · | · | · | · | · | · | · | · | · | · |
| `/api/authorizations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/automations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/bank` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/calendar` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/calendar/feed/[token]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/calendar/season` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | refusé | oui | oui |
| `/api/calendar/types` | connexion | oui | refusé | refusé | refusé | oui | refusé | refusé | oui | oui |
| `/api/circulars` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/circulars/file` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/classification` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/classification/texts` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/club` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/demo/switch` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/account/deletion` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/club/federation` | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/club/billing` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | refusé | oui | oui |
| `/api/club/export/[token]` | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/club/logo` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/club/obligations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/club/security` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/club/sport` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/coach-profile` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/communication` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/console` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/mcp-keys` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/sylas-keys` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/home` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/console/journal` | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/technical` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/archive` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/console/merge` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/console/communication` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/alerts` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/reports` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/assistant` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/support` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/club-requests` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/contacts` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/sports` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/partners` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/accounts` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/security` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/search` | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/console/billing` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/contacts` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/courses` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/courses/proof` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/billing/mollie` | · | · | · | · | · | · | · | · | · | · |
| `/api/cron/[job]` | · | · | · | · | · | · | · | · | · | · |
| `/api/dashboard` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/discipline` (+ écriture) | connexion | oui | oui | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/documents` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/documents/drive` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/documents/file/[id]` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/documents/sign/[id]` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/dues` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/dues/attestations` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/dues/attestations/form` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/dues/attestations/pdf` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/dues/attestations/settings` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/dues/split` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/dues/solidarity` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/equipment` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/equipment/compliance` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/equipment/workshop` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/equipment/workshop/report` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/exercises` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/exercises/[id]` | connexion | introuvable | introuvable | refusé | refusé | refusé | refusé | refusé | introuvable | refusé |
| `/api/exercises/[id]/diagram` | connexion | introuvable | introuvable | refusé | refusé | refusé | refusé | refusé | introuvable | refusé |
| `/api/exercises/library` (+ écriture) | connexion | oui | oui | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/exercises/library/[id]/diagram` | connexion | introuvable | introuvable | refusé | refusé | introuvable | refusé | introuvable | introuvable | introuvable |
| `/api/exercises/program/[eventId]` | connexion | introuvable | introuvable | refusé | refusé | refusé | refusé | refusé | introuvable | refusé |
| `/api/expenses` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/expenses/file/[id]` | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/exports` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/family` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/federal-calendar` | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/finance/expenses` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/expenses/batch/[id]` | connexion | introuvable | refusé | refusé | refusé | introuvable | refusé | introuvable | introuvable | introuvable |
| `/api/finance/group-sales` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/fines` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/federation/commission` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/policy` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/registry` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/affiliations` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/clubs` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/licenses` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/referees` | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/federation/teams` | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/support` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/feedback` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/feedback/shot/[token]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/finance` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/allocations` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/forecast` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/operations` | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/receipt/[id]` (+ écriture) | connexion | introuvable | refusé | refusé | refusé | introuvable | refusé | introuvable | introuvable | introuvable |
| `/api/finance/report` | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/statements` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/finance/statements/[id]` | connexion | introuvable | refusé | refusé | refusé | introuvable | refusé | introuvable | introuvable | introuvable |
| `/api/funding` (+ écriture) | connexion | oui | refusé | refusé | refusé | oui | refusé | oui | oui | oui |
| `/api/funding/attachment` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/funding/deadlines` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/funding/grants/[id]/chairs` | connexion | introuvable | refusé | refusé | refusé | introuvable | refusé | introuvable | introuvable | introuvable |
| `/api/funding/proof/[id]` (+ écriture) | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/funding/report` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/funding/report/proof` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/fundraising` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/fundraising/public` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/governance` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/governance/journal` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/guide` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/guide/image` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/guide/knowledge` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/guide/public` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/hall-of-fame/[widget]/[id]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/health` | oui | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/integrations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/keys` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/licences` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/licences/copy` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/licenses` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/mail-templates` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/mcp/org` (+ écriture) | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 |
| `/api/mcp` (+ écriture) | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 | 405 |
| `/api/matches` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/matches/journey` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/matches/journey/sheet` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/matches/registry` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | refusé | refusé |
| `/api/matches/vote` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/matches/journey/tactic` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/national` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | refusé | oui | refusé | oui |
| `/api/national/staff` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/national/care` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/national/player` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/news` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/notifications` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/notifications/preview` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/offboarding` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/onboarding` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/open-events` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/open-events/export` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/open-events/public` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/people` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/people/export` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/player-profile` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/player-profile/overview` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/presidency` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/privacy` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/privacy/export` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/privacy/mine` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/privacy/mine/health` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/privacy/requests` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/progress` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/public/live/[token]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/public/club/[slug]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/public/ics/[token]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/push` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/push/respond` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/referee` (+ écriture) | connexion | refusé | refusé | refusé | refusé | refusé | oui | refusé | refusé | refusé |
| `/api/refereeing` (+ écriture) | connexion | refusé | refusé | refusé | refusé | oui | oui | oui | refusé | oui |
| `/api/registrations` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/registrations/file/[id]` (+ écriture) | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/join/club` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/join/club/confirm` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/registrations/guest` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/registrations/public/[id]` | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/reminders` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/search` | oui | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/season-check` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/seasons/plan` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/seasons/rollover` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/setup` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/staff-roles` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/statistics/awards` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/statistics/awards/[id]/photo` | connexion | introuvable | introuvable | introuvable | introuvable | refusé | refusé | refusé | introuvable | refusé |
| `/api/statistics/club` | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/statistics/game` | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/statistics/mine` | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/statistics/impact` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/statistics/report` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/sylas/v1/info` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/sylas/v1/metrics` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/sylas/v1/requests` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/sylas/v1/tasks` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/tasks` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/tasks/rotations` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/tax` (+ écriture) | connexion | introuvable | introuvable | introuvable | introuvable | refusé | refusé | refusé | introuvable | refusé |
| `/api/tax/export` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/tax/identity` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/tax/receipt/[token]` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/tax/receipts/[id]` | connexion | introuvable | introuvable | introuvable | introuvable | refusé | refusé | refusé | introuvable | refusé |
| `/api/teams` (+ écriture) | connexion | oui | oui | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/tournaments` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/tournaments/[id]` | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/tournaments/days` | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/tournaments/trophies` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/tournaments/trophies/[id]/photo` (+ écriture) | connexion | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable | introuvable |
| `/api/transfers` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/transfers/proof` | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/transfers/threads` | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/trips` (+ écriture) | connexion | oui | oui | oui | oui | refusé | refusé | refusé | oui | refusé |
| `/api/tutorial` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/undo` (+ écriture) | · | · | · | · | · | · | · | · | · | · |
| `/api/unsubscribe` (+ écriture) | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/v1/events` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/v1/matches` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/v1/openapi.json` | oui | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/v1/teams` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/v1/tournaments` | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion | connexion |
| `/api/venues` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/venues/bookings` (+ écriture) | connexion | oui | refusé | refusé | refusé | refusé | refusé | refusé | oui | refusé |
| `/api/venues/bookings/file` (+ écriture) | connexion | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide | invalide |
| `/api/welcome/[token]` (+ écriture) | oui | oui | oui | oui | oui | oui | oui | oui | oui | oui |
| `/api/workspace` (+ écriture) | connexion | oui | oui | oui | oui | oui | oui | oui | oui | oui |

Notes :

- `/api/association` : Vie de l'ASBL : registre des membres, assemblée générale et conseil (point 17)
- `/api/auth/[...all]` : Better Auth (connexion, inscription sur invitation) : couvert par tests/e2e/access.spec.ts
- `/api/authorizations` : Autorisations parentales : textes du club (Réglages › Documents), demandes à toutes les familles, relances ; refus par un parent (point 28)
- `/api/calendar/season` : Planifier la saison : congés scolaires de référence, fermetures, créneaux de la saison (H9)
- `/api/circulars` : Circulaires : reçues par les membres et arbitres ; rédaction, envoi, suivi et export par la compétence communication de la fédération
- `/api/circulars/file` : Pièce jointe d'une circulaire : destinataires et communication de la fédération
- `/api/demo/switch` : Changer de profil de démo (12/11/2026) : seulement sur un aperçu Vercel avec PFM_DEMO_PASSWORD, depuis un compte de démo, vers un des six comptes de démo ; ailleurs GET dit « non » et POST répond 404
- `/api/account/deletion` : Supprimer son compte (12/11/2026) : 30 jours pour changer d'avis, l'adresse tapée pour confirmer, jamais seul à une présidence ; seulement son propre compte
- `/api/club/federation` : Page Fédération du club (12/11/2026) : circulaires reçues, tournois, transferts, discipline (présidence et coachs), clubs affiliés ; jamais pour une fédération ni un club d'une autre fédération
- `/api/club/billing` : Abonnement à la plateforme (05/11/2026) : la présidence lit sa formule et ses factures ; 12/11/2026 : la présidence d'un club sans fédération ajoute un code de réduction (POST, compteur user-code)
- `/api/console` : Console de l'exploitant de la plateforme (05/11/2026) : comptages et états, organisations, supervision, opérateurs ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/mcp-keys` : Clés MCP d'un opérateur (06/11/2026) ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/sylas-keys` : Clés de SYLAS, le système personnel du propriétaire (02/12/2026) ; réservée aux propriétaires de la plateforme (platform_operator owner ou PFM_OPERATOR_EMAILS), jamais à un mandat de club
- `/api/console/home` : Accueil du hub (étape 6) : confier ou reporter une ligne « À faire », seuils d'alerte (propriétaires) ; réservé aux gestionnaires
- `/api/console/journal` : Journal du hub (étape 7) : actions des gestionnaires et événements de sécurité, filtrés, export en tableau journalisé ; jamais le détail d'un événement
- `/api/console/technical` : Erreurs et mails, interrupteurs de fonction (hub, étape 7) : erreurs sans donnée personnelle, mail renvoyé seulement s'il a échoué, coupure d'un module avec raison
- `/api/console/archive` : Archiver un club (hub, étape 10) : propriétaires seuls, export prêt et nom retapé, lecture seule 90 jours, effacement confirmé ensuite
- `/api/console/merge` : Fusionner deux clubs (hub, étape 10b) : propriétaires seuls, même sport, aperçu chiffré, exports des deux prêts, accord daté des deux présidences, nom retapé ; le club absorbé est archivé
- `/api/console/communication` : Annonces, bandeau et nouveautés (hub, étape 9) : destinataires comptés avant l'envoi, journal sans les personnes, nouveautés au même format que content/changelog
- `/api/console/alerts` : Alerte quotidienne d'un opérateur (06/11/2026) ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/reports` : Rapports mensuels de la console (06/11/2026) ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/assistant` : Assistant de la console (06/11/2026) : opérateurs seulement, écritures sur confirmation ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/support` : Support et demandes RGPD de la console (06/11/2026) : tickets, réponses types, rappels aux présidences ; opérateurs owner et support pour écrire ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/console/club-requests` : Demandes de club sans fédération (12/11/2026) : acceptées ou refusées à la main par les opérateurs owner et support, jamais par un mandat de club ou de fédération
- `/api/console/contacts` : Carnet de contacts et prospects de la plateforme (hub, étape 3) : propre à la plateforme, jamais le carnet d'un club ; owner et support écrivent, finance et lecture seule lisent sans e-mail ni téléphone
- `/api/console/sports` : Sports de la plateforme et sport d'une organisation (plusieurs handisports, étape 7) : lecture par la page Pays, changement par Organisations en écriture, avec raison
- `/api/console/partners` : Partenaires et prestataires de la plateforme (hub, étape 3) : owner et finance écrivent, les autres opérateurs lisent
- `/api/console/accounts` : Comptes (hub, étape 5) : recherche par adresse, état, lien de mot de passe, déblocage, désactivation ; jamais le mot de passe ni le compte d'un gestionnaire
- `/api/console/security` : Porte du hub et droits et sécurité (hub, étape 4) : double authentification de l'opérateur avant toute page du hub, droits par page modifiés par les propriétaires seulement
- `/api/console/search` : Recherche globale du hub (hub, étape 5) : organisations, comptes, contacts et demandes, chaque sorte selon les droits de l'opérateur
- `/api/console/billing` : Facturation de la plateforme (05/11/2026) : formules, abonnements, factures, rappels ; opérateurs owner et finance ; réservée aux comptes de platform_operator ou PFM_OPERATOR_EMAILS, jamais à un mandat de club
- `/api/billing/mollie` : Retour de Mollie, sans session : l'identifiant du lien seulement, relu par l'API ; 503 tant que MOLLIE_API_KEY manque (comme les tâches sans CRON_SECRET), GET 405 (tests/international-console.test.ts, tests/integration/billing-mollie.integration.ts)
- `/api/cron/[job]` : Appelé par le planificateur avec CRON_SECRET seulement : 401 sans le secret, 503 tant qu'aucun secret n'est configuré (tests/b2-production.test.ts)
- `/api/discipline` : Discipline (point 34) : bureau de la fédération (compétence discipline : règles par saison, sanctions proposées, décisions, recours, amendes) ; page du club (présidence et coachs ; recours et paiement des amendes par la présidence) ; ?player= historique d'un joueur (son club et sa fédération) ; ?file= pièce d'un recours
- `/api/dues/attestations/form` : Formulaire propre à une mutuelle, vierge ou complété (point 9)
- `/api/dues/attestations/pdf` : Attestation de mutuelle en PDF, avec logo, BCE et signature (point 9)
- `/api/dues/attestations/settings` : Signataire et signature (administrateurs), envoi automatique des attestations (point 9)
- `/api/dues/split` : Deux foyers : qui reçoit les cotisations et les attestations d'un enfant, répartition en % (point 29)
- `/api/dues/solidarity` : Aide solidaire : demande d'une famille, lue par la seule présidence (finances ASBL, étape 6)
- `/api/equipment/compliance` : Conforme pour un match : contrôles d'un fauteuil (lecture si le fauteuil est visible, saisie avec equipment.manage)
- `/api/expenses` : Notes de frais : chacun dépose les siennes et ne voit qu'elles (finances ASBL, étape 2)
- `/api/expenses/file/[id]` : Pièce d'une note : son auteur et qui lit les finances
- `/api/family` : Ma famille : les enfants de tous les clubs, réponses, autorisations, part des cotisations ; ses propres coordonnées (points 27 à 29)
- `/api/finance/expenses` : Notes de frais côté trésorerie : quatre yeux, seuil de la présidence, lots SEPA
- `/api/finance/expenses/batch/[id]` : Fichier SEPA pain.001 d'un lot de remboursements
- `/api/finance/group-sales` : Ventes groupées : stock confié aux équipes, retours, versements au livre
- `/api/support` : Écrire au support de la plateforme (06/11/2026) : chaque compte, ses propres demandes et leurs réponses ; vingt ouvertes au plus ; écrit même quand l'organisation est suspendue
- `/api/feedback` : Signaler un problème dans l'application (point 19) : chaque compte, ses propres signalements et leur état ; 10 par jour ; envoi vers GitHub par le serveur, jeton jamais exposé
- `/api/feedback/shot/[token]` : Capture d'un signalement (déjà masquée), par jeton imprévisible, liée depuis l'issue d'un dépôt privé ; 404 sans jeton valide
- `/api/finance/allocations` : Fonds réservés : affectations, opérations rattachées, export justificatif (point 9)
- `/api/finance/forecast` : Trésorerie prévisionnelle sur 12 mois, simulations et seuil, export PDF (H4)
- `/api/funding/attachment` : Rapport d'impact joint au dossier d'un subside (H13)
- `/api/guide` : Guide du jeu : chapitres publiés de sa fédération ; rédaction par la fédération ; note « Chez nous » du club
- `/api/guide/image` : Image de la galerie ou photo d'un modèle : lecteurs de la fédération ; sans compte seulement si un chapitre public la montre
- `/api/guide/knowledge` : Lexique, galerie, catalogue des fauteuils, quiz : lecture par les membres de la fédération, rédaction par la fédération
- `/api/guide/public` : Public : chapitre ouvert par la fédération, sans compte
- `/api/keys` : Clés et badges d'un coach ou d'un membre du staff (H10)
- `/api/mcp/org` : Connecteur MCP d'un club (06/11/2026, série E) : jeton Bearer pfmorg_ de la présidence seulement, jamais la session, lecture seule ; GET n'a pas de flux à offrir
- `/api/mcp` : Serveur MCP de la console (06/11/2026) : jeton Bearer d'opérateur seulement, jamais la session ; GET n'a pas de flux à offrir
- `/api/matches/registry` : Sport Easy, étape 6 : carnet des adversaires et compétitions, pour qui gère les matchs
- `/api/matches/vote` : Sport Easy, étape 4 : homme du match et notes du coach
- `/api/news` : Nouveautés (point 20) : chaque compte, filtrées sur le rôle du profil utilisé ; lu ou non lu et fenêtre désactivable par compte
- `/api/offboarding` : Fin de coach : le départ d'un coach (?profile=), pour qui gère les membres et pour le coach lui-même ; attestation PDF
- `/api/onboarding` : Parcours d'accueil : ses propres parcours ; modèles et suivi pour qui gère les membres
- `/api/player-profile/overview` : Vue d'ensemble d'une fiche (point 40) : chaque bloc selon le droit du lecteur ; jamais d'argent ni de santé pour un coach ; un parent voit celle de son enfant sans les notes du club ; 404 hors de l'organisation
- `/api/privacy/mine` : « Mes données » : ce que la plateforme garde sur la personne connectée (point 12)
- `/api/privacy/mine/health` : « Qui a consulté mon dossier » : lectures de la santé de la personne connectée ou de qui elle représente (chiffrement, étape 4b)
- `/api/refereeing` : Arbitrage (points 25 et 36 à 39) : bureau de la fédération (compétence arbitrage : désignations, niveaux, barème, formations, notes de frais, export CSV, récapitulatif PDF) ; bureau de l'arbitre (réponses, itinéraires, rapport, notes de frais, formations) ; ?report= relecture du rapport par le club dans les 48 heures
- `/api/join/club` : Club sans fédération (12/11/2026) : la demande publique, confirmée par e-mail ; même réponse quelle que soit l'adresse
- `/api/join/club/confirm` : Club sans fédération (12/11/2026) : le lien de confirmation de la demande
- `/api/season-check` : Vérification de début de saison : ce que la personne connectée doit relire ; ?view=club pour le suivi du club (point 8)
- `/api/seasons/plan` : Préparer la saison suivante : l'assistant annuel, réservé à la présidence du club (point 16)
- `/api/staff-roles` : Rôles de staff : lecture par les membres du club, modification et attribution avec mandates.manage
- `/api/statistics/mine` : Sport Easy, étape 3 : « Mes statistiques », les chiffres du joueur ou des enfants du parent, jamais ceux d'un autre
- `/api/statistics/impact` : Rapport d'impact d'une période : chiffres, PDF, Excel, ajustements, réglages (H13)
- `/api/sylas/v1/info` : Contrat SYLAS v1.0 (02/12/2026) : clé Bearer de SYLAS seulement, jamais la session
- `/api/sylas/v1/metrics` : Contrat SYLAS v1.0 (02/12/2026) : clé Bearer de SYLAS seulement, jamais la session
- `/api/sylas/v1/requests` : Contrat SYLAS v1.0 (02/12/2026) : clé Bearer de SYLAS seulement, jamais la session
- `/api/sylas/v1/tasks` : Contrat SYLAS v1.0 (02/12/2026) : clé Bearer de SYLAS seulement, jamais la session
- `/api/tasks/rotations` : Sport Easy, étape 5 : tâches tournantes, réservées à qui organise

## Pages

Une page se charge pour toute personne connectée ; ce qu'elle montre dépend de l'API qu'elle lit. « menu » : la page figure dans le menu du rôle.

| Page | Président | Coach | Joueur | Parent | Fédération | Arbitre | Permanent fédéral | Président club B | Fédération B | API |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/` |  |  |  |  |  |  |  |  |  |   |
| `/access` |  |  |  |  |  |  |  |  |  |   |
| `/attendance` |  |  |  |  |  |  |  |  |  |   |
| `/c/[slug]` |  |  |  |  |  |  |  |  |  |   |
| `/circulars` |  |  |  |  |  |  |  |  |  |   |
| `/circulars/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/classification` |  |  |  |  |  |  |  |  |  |   |
| `/c/[slug]/widget/[kind]` |  |  |  |  |  |  |  |  |  |   |
| `/cagnotte/[token]` |  |  |  |  |  |  |  |  |  |   |
| `/calendar` |  |  |  |  |  |  |  |  |  |   |
| `/calendar/season` |  |  |  |  |  |  |  |  |  |   |
| `/club` |  |  |  |  |  |  |  |  |  |   |
| `/club/manage` |  |  |  |  |  |  |  |  |  |   |
| `/club/association` |  |  |  |  |  |  |  |  |  |   |
| `/club/billing` |  |  |  |  |  |  |  |  |  |   |
| `/club/federation` |  |  |  |  |  |  |  |  |  |   |
| `/club/public` |  |  |  |  |  |  |  |  |  |   |
| `/club/rollover` |  |  |  |  |  |  |  |  |  |   |
| `/club/season-plan` |  |  |  |  |  |  |  |  |  |   |
| `/coaches` |  |  |  |  |  |  |  |  |  |   |
| `/coaches/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/coaches/former` |  |  |  |  |  |  |  |  |  |   |
| `/communication` |  |  |  |  |  |  |  |  |  |   |
| `/communication/templates` |  |  |  |  |  |  |  |  |  |   |
| `/console` |  |  |  |  |  |  |  |  |  |   |
| `/console/assistant` |  |  |  |  |  |  |  |  |  |   |
| `/console/billing` |  |  |  |  |  |  |  |  |  |   |
| `/console/countries` |  |  |  |  |  |  |  |  |  |   |
| `/console/operators` |  |  |  |  |  |  |  |  |  |   |
| `/console/organizations` |  |  |  |  |  |  |  |  |  |   |
| `/console/organizations/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/console/organizations/new` |  |  |  |  |  |  |  |  |  |   |
| `/console/contacts` |  |  |  |  |  |  |  |  |  |   |
| `/console/contacts/new` |  |  |  |  |  |  |  |  |  |   |
| `/console/contacts/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/console/partners` |  |  |  |  |  |  |  |  |  |   |
| `/console/security` |  |  |  |  |  |  |  |  |  |   |
| `/console/accounts` |  |  |  |  |  |  |  |  |  |   |
| `/console/accounts/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/console/search` |  |  |  |  |  |  |  |  |  |   |
| `/console/requests` |  |  |  |  |  |  |  |  |  |   |
| `/console/supervision` |  |  |  |  |  |  |  |  |  |   |
| `/console/unpaid` |  |  |  |  |  |  |  |  |  |   |
| `/console/discounts` |  |  |  |  |  |  |  |  |  |   |
| `/console/announcements` |  |  |  |  |  |  |  |  |  |   |
| `/console/banner` |  |  |  |  |  |  |  |  |  |   |
| `/console/releases` |  |  |  |  |  |  |  |  |  |   |
| `/console/journal` |  |  |  |  |  |  |  |  |  |   |
| `/console/errors` |  |  |  |  |  |  |  |  |  |   |
| `/console/switches` |  |  |  |  |  |  |  |  |  |   |
| `/console/support` |  |  |  |  |  |  |  |  |  |   |
| `/contacts` |  |  |  |  |  |  |  |  |  |   |
| `/design` |  |  |  |  |  |  |  |  |  |   |
| `/desinscription/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/discipline` |  |  |  |  |  |  |  |  |  |   |
| `/documents` |  |  |  |  |  |  |  |  |  |   |
| `/don/[token]` |  |  |  |  |  |  |  |  |  |   |
| `/dues` |  |  |  |  |  |  |  |  |  |   |
| `/expenses` |  |  |  |  |  |  |  |  |  |   |
| `/family` |  |  |  |  |  |  |  |  |  |   |
| `/dues/attestations` |  |  |  |  |  |  |  |  |  |   |
| `/equipment` |  |  |  |  |  |  |  |  |  |   |
| `/equipment/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/evenement/[token]` |  |  |  |  |  |  |  |  |  |   |
| `/events` |  |  |  |  |  |  |  |  |  |   |
| `/events/checkin/[code]` |  |  |  |  |  |  |  |  |  |   |
| `/exercises` |  |  |  |  |  |  |  |  |  |   |
| `/exercises/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/exercises/program/[eventId]` |  |  |  |  |  |  |  |  |  |   |
| `/federal-calendar` |  |  |  |  |  |  |  |  |  |   |
| `/federation/affiliations` |  |  |  |  |  |  |  |  |  |   |
| `/federation/clubs` |  |  |  |  |  |  |  |  |  |   |
| `/federation/courses` |  |  |  |  |  |  |  |  |  |   |
| `/federation/commission` |  |  |  |  |  |  |  |  |  |   |
| `/federation/policy` |  |  |  |  |  |  |  |  |  |   |
| `/federation/registry` |  |  |  |  |  |  |  |  |  |   |
| `/federation/discipline` |  |  |  |  |  |  |  |  |  |   |
| `/federation/licenses` |  |  |  |  |  |  |  |  |  |   |
| `/federation/national` |  |  |  |  |  |  |  |  |  |   |
| `/funding/expenses` |  |  |  |  |  |  |  |  |  |   |
| `/funding/sales` |  |  |  |  |  |  |  |  |  |   |
| `/national` |  |  |  |  |  |  |  |  |  |   |
| `/federation/referees` |  |  |  |  |  |  |  |  |  |   |
| `/federation/team` |  |  |  |  |  |  |  |  |  |   |
| `/federation/teams` |  |  |  |  |  |  |  |  |  |   |
| `/funding` |  |  |  |  |  |  |  |  |  |   |
| `/funding/affiliations` |  |  |  |  |  |  |  |  |  |   |
| `/funding/annual-accounts` |  |  |  |  |  |  |  |  |  |   |
| `/funding/budget` |  |  |  |  |  |  |  |  |  |   |
| `/funding/forecast` |  |  |  |  |  |  |  |  |  |   |
| `/funding/grants` |  |  |  |  |  |  |  |  |  |   |
| `/funding/grants-sponsors` |  |  |  |  |  |  |  |  |  |   |
| `/funding/operations` |  |  |  |  |  |  |  |  |  |   |
| `/funding/partners` |  |  |  |  |  |  |  |  |  |   |
| `/funding/partners/[id]/agreement` |  |  |  |  |  |  |  |  |  |   |
| `/funding/report` |  |  |  |  |  |  |  |  |  |   |
| `/funding/reserved` |  |  |  |  |  |  |  |  |  |   |
| `/funding/statements` |  |  |  |  |  |  |  |  |  |   |
| `/funding/tax` |  |  |  |  |  |  |  |  |  |   |
| `/guide` |  |  |  |  |  |  |  |  |  |   |
| `/guide/[slug]` |  |  |  |  |  |  |  |  |  |   |
| `/guide/chairs` |  |  |  |  |  |  |  |  |  |   |
| `/guide/chairs/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/guide/gallery` |  |  |  |  |  |  |  |  |  |   |
| `/guide/help` |  |  |  |  |  |  |  |  |  |   |
| `/guide/help/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/guide/lexicon` |  |  |  |  |  |  |  |  |  |   |
| `/guide/public/[federation]/[slug]` |  |  |  |  |  |  |  |  |  |   |
| `/fundraising` |  |  |  |  |  |  |  |  |  |   |
| `/hall-of-fame-widget/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/inscription/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/live/[token]` |  |  |  |  |  |  |  |  |  |   |
| `/join` |  |  |  |  |  |  |  |  |  |   |
| `/join/club` |  |  |  |  |  |  |  |  |  |   |
| `/legal/[doc]` |  |  |  |  |  |  |  |  |  |   |
| `/licenses` |  |  |  |  |  |  |  |  |  |   |
| `/matches` |  |  |  |  |  |  |  |  |  |   |
| `/matches/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/matches/[id]/terrain` |  |  |  |  |  |  |  |  |  |   |
| `/messages` |  |  |  |  |  |  |  |  |  |   |
| `/notifications` |  |  |  |  |  |  |  |  |  |   |
| `/nouveautes` |  |  |  |  |  |  |  |  |  |   |
| `/partner-report/[token]` |  |  |  |  |  |  |  |  |  |   |
| `/players` |  |  |  |  |  |  |  |  |  |   |
| `/players/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/players/[id]/payment/[receivable]` |  |  |  |  |  |  |  |  |  |   |
| `/players/former` |  |  |  |  |  |  |  |  |  |   |
| `/privacy` |  |  |  |  |  |  |  |  |  |   |
| `/referee` |  |  |  |  |  |  |  |  |  |   |
| `/registration-widget/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/registrations` |  |  |  |  |  |  |  |  |  |   |
| `/registrations/mine` |  |  |  |  |  |  |  |  |  |   |
| `/reminders` |  |  |  |  |  |  |  |  |  |   |
| `/settings` |  |  |  |  |  |  |  |  |  |   |
| `/settings/[category]` |  |  |  |  |  |  |  |  |  |   |
| `/signalements` |  |  |  |  |  |  |  |  |  |   |
| `/support` |  |  |  |  |  |  |  |  |  |   |
| `/statistics` |  |  |  |  |  |  |  |  |  |   |
| `/statistics/club` |  |  |  |  |  |  |  |  |  |   |
| `/statistics/game` |  |  |  |  |  |  |  |  |  |   |
| `/statistics/mine` |  |  |  |  |  |  |  |  |  |   |
| `/statistics/impact` |  |  |  |  |  |  |  |  |  |   |
| `/statistics/report` |  |  |  |  |  |  |  |  |  |   |
| `/t/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/tasks` |  |  |  |  |  |  |  |  |  |   |
| `/teams` |  |  |  |  |  |  |  |  |  |   |
| `/teams/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/tournaments` |  |  |  |  |  |  |  |  |  |   |
| `/tournaments/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/tournaments/trophies` |  |  |  |  |  |  |  |  |  |   |
| `/transfers` |  |  |  |  |  |  |  |  |  |   |
| `/trips` |  |  |  |  |  |  |  |  |  |   |
| `/trips/[id]` |  |  |  |  |  |  |  |  |  |   |
| `/trips/[id]/roadsheet` |  |  |  |  |  |  |  |  |  |   |
| `/venues` |  |  |  |  |  |  |  |  |  |   |
| `/welcome/[token]` |  |  |  |  |  |  |  |  |  |   |
