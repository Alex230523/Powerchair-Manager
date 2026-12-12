# Mise en production à coût zéro

Ce guide met Powerchair Manager en ligne pour un vrai club, uniquement avec des offres gratuites. Rien n'est activé tant que tu ne suis pas ces étapes : la production reste ignorée par `vercel.json`, les modèles de workflow sont dans `docs/production/` (hors de `.github/workflows/`) et aucun abonnement n'est souscrit.

Quotas vérifiés le 22 octobre 2026 sur les pages officielles (liens en fin de document). Ils changent : relis-les avant de te lancer.

## 1. Les choix, et ce qui obligerait à payer

| Besoin | Service gratuit proposé | Limite gratuite | Seuil qui oblige à payer |
|---|---|---|---|
| Hébergement de l'application | Vercel, offre Hobby | 1 000 000 d'appels de fonction, 4 h de CPU actif, 100 Go de transfert par mois ; fonctions de 300 s au plus | Dépassement mensuel (le service se met en pause 30 jours), ou **usage commercial** (voir l'encadré) |
| Base PostgreSQL en Europe | Neon, offre Free, région Francfort (`aws-eu-central-1`) | 1 Go par projet, 100 heures de calcul par mois, mise en veille après 5 minutes, 6 heures d'historique | Plus de 1 Go de données (fichiers compris), ou besoin d'un historique plus long |
| Tâches de fond fréquentes | GitHub Actions planifié, ou cron-job.org | 2 000 minutes par mois sur un dépôt privé (illimité sur un dépôt public) ; chaque exécution compte au moins 1 minute | Planification plus fréquente que toutes les 30 minutes sur un dépôt privé |
| Tâches quotidiennes | Vercel Cron (Hobby) | 1 exécution par jour et par tâche, à l'heure près | Besoin d'une fréquence plus élevée |
| Emails automatiques | Brevo, offre gratuite (SMTP) | 300 emails par jour | Plus de 300 emails un même jour (le reste part le lendemain, voir § 4) |
| Sauvegardes | Artefacts GitHub Actions | 500 Mo de stockage d'artefacts (dépôt privé), 30 jours de conservation | Base de plus d'environ 15 Mo compressés × 30 jours |

> **Usage commercial et Vercel Hobby.** Les conditions de Vercel réservent l'offre Hobby à un usage personnel et non commercial, et citent comme commercial « toute manière de demander ou de traiter un paiement des visiteurs du site ». Les dons ne sont pas concernés. Une ASBL qui fait payer ses cotisations depuis l'application (QR de virement, B1) peut tomber dans ce cas. Avant la mise en ligne, demande confirmation au support de Vercel. Sinon, deux voies : l'offre Pro de Vercel (payante), ou un autre hébergeur dont l'offre gratuite accepte l'usage commercial (à vérifier au cas par cas). Rien dans le code ne dépend de Vercel : la même application tourne derrière `npm run build && npm start`.

> **GitHub Actions est actuellement bloqué** sur le compte du dépôt par un problème de facturation. Il faut le régler avant d'activer les modèles de workflow (planificateur et sauvegardes), ou passer par cron-job.org pour le planificateur.

## 2. Checklist de mise en ligne

1. **Base** : créer un projet Neon en région Francfort ; noter l'adresse de connexion `DATABASE_URL` (avec `sslmode=require`, sans quoi le site refuse de démarrer). Les fonctions de Vercel tournent déjà à Francfort (`vercel.json`). Créer aussi un rôle en lecture seule pour les sauvegardes.
2. **Migrations** : `DATABASE_URL=… npm run db:migrate` depuis ton poste (elles sont additives et idempotentes).
3. **Premier président** : `npm run admin:bootstrap` (création) puis `npm run admin:account` (vérification), comme décrit dans `docs/GUIDE-LOCAL.md`. Jamais de comptes de démonstration en production.
4. **Hébergeur** : dans Vercel, ajouter les variables du § 3 en environnement *Production* uniquement. **En dernier**, ajouter `PFM_PRODUCTION_READY=oui` (Production seulement) : c'est l'interrupteur. Sans lui, `vercel.json` saute le build de production et `scripts/vercel-build.mjs` le refuse aussi. Puis *Redeploy* du dernier déploiement de `main`. Le build de production :
   - refuse de partir s'il manque l'une de `DATABASE_URL`, `BETTER_AUTH_URL` (en `https://`), `BETTER_AUTH_SECRET`, `PFM_DATA_KEY`, `CRON_SECRET` (32 caractères au moins), et les nomme toutes d'un coup ;
   - refuse `PFM_DEMO_PASSWORD`, `PFM_DEMO_SWITCH`, `PFM_LOCAL_MAIL` et `PFM_RATE_LIMIT_SCALE` en Production ;
   - s'arrête si la base contient une organisation de démonstration (c'est alors la base des aperçus, reliée par erreur) ;
   - sinon : migrations, contrôle et rechiffrement de la clé (`key:check`, `key:rekey`), puis `next build`. **Jamais** le club de démonstration.

   > **Tant que l'interrupteur est éteint**, l'adresse de production (`powerchair-manager.vercel.app`) continue de servir un ancien déploiement qui n'a pas de base : toutes ses pages de données répondent 503 et `/api/health` dit `unavailable`. Ce n'est pas un build qui échoue, c'est une production jamais allumée (constat du 12/12/2026).
5. **Domaine** : brancher le domaine du club, attendre le certificat HTTPS, mettre `BETTER_AUTH_URL=https://le-domaine`.
6. **Emails** : créer le compte Brevo, authentifier le domaine (§ 5), renseigner les variables SMTP, `MAIL_TRANSPORT=smtp`, `MAIL_ALLOW_EXTERNAL=true`, `MAIL_DAILY_LIMIT=300`.
7. **Tâches de fond** : générer `CRON_SECRET` (`openssl rand -hex 32`), le mettre sur l'hébergeur, puis activer le planificateur (§ 6). Ensuite seulement : `PFM_JOBS_EXPECTED=true`.
8. **Alertes** : `OPS_ALERT_EMAIL` ; brancher un moniteur de disponibilité gratuit sur `https://le-domaine/api/health`.
9. **Sauvegardes** : secrets `PROD_DATABASE_URL` et `BACKUP_PASSPHRASE`, copier `docs/production/backup.yml` dans `.github/workflows/`, lancer une fois à la main et vérifier l'étape de restauration.
10. **Vérification finale** : se connecter, créer un événement, recevoir l'email d'invitation, ouvrir `/api/health` (tout à `ok`), consulter le premier artefact de sauvegarde.

## 3. Variables d'environnement

| Variable | Obligatoire | Rôle |
|---|---|---|
| `DATABASE_URL` | oui | Base PostgreSQL (TLS) |
| `BETTER_AUTH_URL` | oui | Adresse publique du site, en `https://` (cookies sécurisés) |
| `BETTER_AUTH_SECRET` | oui | Au moins 32 caractères aléatoires ; secret des sessions seulement. Seul `npm run key:rekey` s'en sert encore, pour convertir une base ou une sauvegarde d'avant `PFM_DATA_KEY` ; l'application ne lit plus l'ancien format |
| `PFM_DATA_KEY` | oui | Clé des données sensibles (santé, documents, emails en file) : `npm run key:new`. **Copie de secours chez le président seul** (gestionnaire de mots de passe et copie hors ligne, jamais avec `BACKUP_PASSPHRASE`), avec son empreinte. La perdre, c'est perdre ces données. Sans elle, le serveur refuse de démarrer ; au build, `key:check` puis `key:rekey` |
| `PFM_DATA_KEY_PREVIOUS` | non | Seulement pendant un changement de clé : l'ancienne, en lecture seule |
| `MAIL_TRANSPORT` | oui | `smtp` en production (`local` écrit les emails dans un dossier) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | oui | Fournisseur d'emails ; `SMTP_FROM` sur le domaine authentifié |
| `MAIL_ALLOW_EXTERNAL` | oui | `true` : autorise l'envoi vers l'extérieur (garde-fou contre un envoi accidentel) |
| `MAIL_DAILY_LIMIT` | conseillé | Plafond quotidien du fournisseur (300 chez Brevo) |
| `MAIL_BATCH` | non | Emails par exécution (50 par défaut) |
| `CRON_SECRET` | oui | Ouvre `/api/cron/<tâche>` au planificateur (32 caractères au moins) |
| `PFM_JOBS_EXPECTED` | oui | `true` une fois le planificateur actif : une tâche jamais lancée devient « en retard » |
| `OPS_ALERT_EMAIL` | conseillé | Reçoit l'alerte « tâche de fond en retard » |
| `STORAGE_DRIVER` | non | `postgres` (seule valeur aujourd'hui) |
| `PFM_CONTACT_EMAIL` | non | Adresse affichée aux fédérations |
| `PFM_LOCAL_MAIL` | **jamais** en production | Capture locale des emails |
| `PFM_DEMO_PASSWORD`, `PFM_DEMO_SWITCH` | **jamais** en production | Comptes de démo des aperçus et changement de profil de démo (désactivé en production quoi qu'il arrive) |
| `PFM_VAPID_PUBLIC_KEY`, `PFM_VAPID_PRIVATE_KEY` | pour les notifications sur téléphone (B4) | Paire de clés VAPID, générée une fois avec `node scripts/vapid-keys.mjs` ; la clé privée reste secrète, la changer désabonne tous les appareils |
| `PFM_VAPID_SUBJECT` | avec les clés | `mailto:` ou `https://` de contact pour les services de notification |
| `MOLLIE_API_KEY` | non | Paiement en ligne des factures de la plateforme (console, série B) : clé `live_…` en production, `test_…` pour essayer ; vide, les paiements sont enregistrés à la main. Le retour de Mollie arrive sur `/api/billing/mollie` |
| `PFM_SELLER_NAME`, `PFM_SELLER_VAT`, `PFM_SELLER_ADDRESS`, `PFM_SELLER_POSTAL`, `PFM_SELLER_CITY`, `PFM_SELLER_COUNTRY`, `PFM_SELLER_IBAN`, `PFM_SELLER_EMAIL`, `PFM_VAT_RATE` | conseillé | Le vendeur sur les factures électroniques (UBL, Peppol BIS 3.0) et le taux de TVA (21 ; 0 si non assujetti) |
| `PFM_OPERATOR_SESSION_HOURS` | non | Durée maximale (heures) d'une session sur la console des opérateurs (série D) ; 12 par défaut |
| `PUSH_TRANSPORT` | non | `web` par défaut en production avec les clés ; `local` écrit les notifications dans `PFM_PUSH_DIR` |

Secrets de GitHub (modèles de workflow) : `PFM_URL`, `CRON_SECRET`, `PROD_DATABASE_URL`, `BACKUP_PASSPHRASE`.

## 4. Emails automatiques

- Tous les emails passent par la file `mail_job` : chiffrés, dédoublonnés, retentés avec un délai croissant, et jamais envoyés à une personne qui a quitté le club ou s'est désinscrite. Le lien de désinscription reste dans les emails du club.
- La tâche `mail` envoie au plus `MAIL_BATCH` emails par exécution et s'arrête au `MAIL_DAILY_LIMIT` du jour (heure de Bruxelles). Le surplus reste « en attente » et part dès le lendemain, rien n'est perdu. `/api/health` montre les emails en attente depuis plus de 30 minutes.
- Exemple Brevo : SMTP `smtp-relay.brevo.com`, port 587, identifiant et clé SMTP du compte.

## 5. Domaine d'envoi : SPF, DKIM, DMARC

À faire chez le gestionnaire du domaine du club, avec les valeurs exactes que donne le fournisseur d'emails :

1. **SPF** : un seul enregistrement TXT sur le domaine, par exemple `v=spf1 include:spf.brevo.com ~all`. S'il en existe déjà un (messagerie du club), ajouter l'`include` dans le même enregistrement.
2. **DKIM** : l'enregistrement (TXT ou CNAME) fourni par le fournisseur, du type `mail._domainkey`. Attendre que le fournisseur affiche le domaine comme « authentifié ».
3. **DMARC** : un TXT sur `_dmarc`, en commençant par `v=DMARC1; p=none; rua=mailto:adresse-du-club`. Après deux à quatre semaines sans anomalie dans les rapports, passer à `p=quarantine`.
4. `SMTP_FROM` utilise ce domaine (par exemple `club@le-domaine.be`) ; les réponses vont à l'adresse de contact choisie par le club.

## 6. Tâches de fond

Les anciens processus permanents (`scripts/mail-worker.ts`, `documents-worker.ts`, `attendance-worker.ts`) ne tournent pas sur un hébergement sans serveur. Ils restent pour le poste local ; en production, chaque tâche est une fonction idempotente appelée par une route protégée :

| Tâche | Route | Rythme attendu | Contenu |
|---|---|---|---|
| `mail` | `/api/cron/mail` | 5 min | File d'emails, résumé hebdomadaire |
| `attendance` | `/api/cron/attendance` | 5 min | Rappels de présence, emails d'événement programmés |
| `reminders` | `/api/cron/reminders` | 60 min | Tâches automatiques (A1), relances de cotisations, subsides et sponsors, affiliations, permis, prêts de fauteuils |
| `documents` | `/api/cron/documents` | 60 min | Documents expirés |
| `watchdog` | `/api/cron/watchdog` | 60 min | Alerte si une tâche n'a pas tourné depuis deux cycles |
| `platform` | `/api/cron/platform` | 60 min | Console : relevé des chiffres du jour, alerte quotidienne des opérateurs, rapport mensuel |
| `rekey` | `/api/cron/rekey` | 1 jour | Pendant un changement de clé des données, rechiffre ce qui ne l'est pas encore (45 s au plus par passage) ; sinon ne fait rien |

- Appel : `POST` (ou `GET`, ce que fait Vercel Cron) avec l'en-tête `Authorization: Bearer <CRON_SECRET>`. Sans `CRON_SECRET`, les routes répondent 503.
- Un verrou PostgreSQL (`pg_try_advisory_lock`) empêche deux exécutions simultanées ; la seconde répond `locked`. Chaque exécution est écrite dans `job_run` (nom, durée, compteurs, code d'erreur), sans donnée personnelle.
- En ligne de commande : `npx tsx scripts/run-job.ts mail`.

**Planifier gratuitement.** Le plus simple : copier `docs/production/scheduler.yml` dans `.github/workflows/` (toutes les 30 minutes, environ 1 440 minutes par mois sur un dépôt privé). Pour des emails plus réactifs, utiliser un service de cron gratuit qui sait envoyer un en-tête (par exemple cron-job.org, à vérifier) pour `mail` et `attendance` toutes les 5 minutes, et garder GitHub pour le reste. Vercel Cron en Hobby ne permet qu'une exécution par jour : utile seulement en secours pour `reminders` et `documents`, en ajoutant dans `vercel.json` :

```json
"crons": [
  { "path": "/api/cron/reminders", "schedule": "0 6 * * *" },
  { "path": "/api/cron/documents", "schedule": "30 6 * * *" }
]
```

## 7. Fichiers

- Les fichiers restent dans PostgreSQL (aucun coût, sauvegardés avec la base), chiffrés pour les documents. Les documents passent par `src/lib/storage-adapter.ts` : un stockage externe compatible S3 pourra s'y brancher plus tard (`STORAGE_DRIVER`), sans toucher aux modules.
- Limites existantes : 2 Mo par document envoyé, quota de stockage par club (vague 16). Les photos sont allégées dans le navigateur avant l'envoi (2 000 pixels au plus, JPEG 82 %, `src/lib/image-compress.ts`).
- Surveiller la taille de la base dans Neon : au-delà d'environ 800 Mo, prévoir le stockage externe ou l'offre payante.

## 8. Sauvegardes

- `scripts/backup.sh` : `pg_dump` au format compressé, puis chiffrement AES-256 avec `BACKUP_PASSPHRASE` (au moins 24 caractères). La phrase de passe doit aussi être gardée **hors de GitHub** (coffre du président, gestionnaire de mots de passe) : sans elle, aucune copie n'est lisible.
- `docs/production/backup.yml` : chaque nuit, copie chiffrée conservée 30 jours comme artefact, puis restauration dans une base jetable et comparaison des comptes de lignes (`scripts/restore-check.sh`).
- La CI fait déjà ce test sur la base de démonstration à chaque modification (étape « Backup and restore »).
- **Voir les sauvegardes dans le hub** (étape 7) : avec le secret facultatif `PROD_RECORD_URL` (un rôle qui ne peut qu'ajouter des lignes à `backup_run` : `GRANT INSERT ON backup_run TO …`), chaque copie et chaque test de restauration s'écrit dans la base, et la page « Santé » du hub dit quand ils ont tourné. Plus de deux jours sans copie réussie, ou plus de 35 jours sans test de restauration : la carte passe « En retard ».
- **Restaurer en vrai** : télécharger l'artefact, créer une base neuve, `BACKUP_PASSPHRASE=… RESTORE_URL=… scripts/restore-check.sh fichier.dump.enc`, vérifier, puis faire pointer `DATABASE_URL` vers elle. Ne jamais restaurer par dessus la base en service.
- Neon garde en plus 6 heures d'historique : utile pour annuler une erreur récente.

## 9. Observabilité

- Journaux en JSON, une ligne par événement (`src/lib/log.ts`) ; les champs qui ressemblent à une donnée personnelle (email, nom, téléphone) sont retirés avant l'écriture.
- `/api/health` : base joignable, emails en retard, dernière exécution et dernière réussite de chaque tâche. Réponse 200 avec `status: "degraded"` si une tâche est en retard, 503 si la base est injoignable. Aucune donnée personnelle.
- La tâche `watchdog` envoie un email à `OPS_ALERT_EMAIL` (au plus un par jour) quand une tâche a manqué deux cycles ou que des emails attendent depuis plus de 30 minutes.

## 10. Sécurité

- En-têtes sur toutes les pages (`src/lib/security-headers.ts`) : HSTS deux ans, CSP qui interdit l'intégration dans un cadre, les plugins et l'envoi de formulaires ailleurs, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`. Les widgets (inscription, palmarès) restent intégrables par les sites des clubs.
- Cookies de session : `Secure`, `HttpOnly` et `SameSite=Lax` dès que `BETTER_AUTH_URL` est en `https://`. Ne jamais mettre une adresse `http://` en production.
- Domaine : une seule adresse canonique (rediriger `www` vers le domaine nu ou l'inverse dans l'hébergeur), sinon les cookies et les liens des emails divergent.
- Secrets uniquement dans l'hébergeur et dans GitHub ; `CRON_SECRET` et `BACKUP_PASSPHRASE` changés si une personne quitte le comité.
- **Réglages du cloud** (audit du 06/11/2026, `tests/cloud-safety.test.ts`) :
  - Les fonctions tournent à Francfort (`"regions": ["fra1"]` dans `vercel.json`), à côté de la base. Sans ce réglage, Vercel les place aux États-Unis (`iad1`) : les données de santé de mineurs y transiteraient, et la page de confidentialité annonce un hébergement dans l'UE.
  - Une base hors de la machine n'est jointe qu'en chiffré : l'application et le build des aperçus refusent une `DATABASE_URL` sans `sslmode=require` (ou `verify-full`).
  - Chaque connexion demande à la base de couper une requête de plus de 5 secondes et une transaction oubliée depuis 2 minutes. En production, poser aussi ces limites sur le rôle de l'application, pour qu'elles valent même hors du site : `ALTER ROLE <rôle> SET statement_timeout = '5s'; ALTER ROLE <rôle> SET idle_in_transaction_session_timeout = '2min';` (le rôle de sauvegarde garde ses propres réglages, un `pg_dump` dure plus longtemps).
  - Les réponses de l'API ne sont jamais indexées (`X-Robots-Tag`), un aperçu ne l'est nulle part. Aucune route de l'API n'ouvre le CORS, aucune réponse qui lit une session n'est mise en cache partagé, les pages envoient `Cross-Origin-Opener-Policy: same-origin`, les fichiers de correspondance des sources (source maps) ne partent jamais vers le navigateur.
  - Les workflows (et les modèles de `docs/production/`) utilisent chaque action à une version figée par son empreinte, avec un jeton en lecture seule.
- **À régler à la main, une fois** (ce sont des réglages de compte, que le code ne peut pas poser) :
  - GitHub, dépôt public : activer *Secret scanning* et *Push protection* (gratuits sur un dépôt public), les alertes et mises à jour de sécurité *Dependabot*, et protéger `main` (pull request obligatoire, contrôles de la CI requis, pas de force-push). Aujourd'hui, tout est désactivé et `main` n'est pas protégée.
  - Journal de sécurité (audit du 07/11/2026) : la tâche `security` (toutes les 5 minutes) envoie les alertes aux propriétaires de la console et à `OPS_ALERT_EMAIL` ; les journaux (`audit_log`, `platform_action`, `security_event`) ne se modifient pas et ne s'effacent pas avant douze mois. Les journaux techniques de Vercel ne gardent qu'une heure sur l'offre gratuite : un *Log Drain* les garde plus longtemps.
  - Limitation des requêtes (audit du 07/11/2026) : l'API compte chaque compte et chaque adresse réseau (`src/lib/rate-limit.ts`). `PFM_RATE_LIMIT_SCALE` reste vide en production. Pour une attaque en volume sur les pages, activer une règle de limitation dans le pare-feu de Vercel (*Firewall*, *Rate limiting*), ou l'*Attack Challenge Mode* pendant l'attaque.
  - Dépendances (audit du 07/11/2026) : la CI vérifie chaque paquet contre les failles connues et les versions malveillantes (`scripts/check-deps.mjs`) et contre les signatures du registre (`npm audit signatures`). Une faille jugée sans danger se consigne dans `security/reviewed-advisories.json`, avec une date d'expiration.
  - Vercel : garder *Deployment Protection* sur les aperçus (Vercel Authentication), garder *Git Fork Protection* (un fork ne déploie pas sans accord), et ne mettre aucun secret de production dans l'environnement *Preview*.
  - Neon : rôle de l'application sans droit de création de base ni de rôle, rôle de sauvegarde en lecture seule, et *IP Allow* si l'offre le permet un jour.

## 11. En cas d'incident

1. **Ouvrir `/api/health`.** Base injoignable : vérifier l'état de Neon (quota de calcul épuisé, maintenance) ; le site revient seul quand la base répond.
2. **Une tâche en retard** : relancer à la main (`workflow_dispatch` du planificateur, ou `curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://le-domaine/api/cron/<tâche>`). Lire `job_run` : `SELECT job,started_at,ok,error_code FROM job_run ORDER BY started_at DESC LIMIT 20`.
3. **Emails qui ne partent plus** : plafond du jour atteint (normal, ils partent demain), identifiants SMTP expirés (`error_code` dans `mail_job`), domaine désauthentifié chez le fournisseur.
4. **Données perdues ou abîmées** : arrêter les écritures si possible, restaurer dans une base neuve (historique Neon de 6 heures, ou dernière sauvegarde), comparer, basculer.
5. **Fuite suspectée** (données de santé de mineurs) : changer `BETTER_AUTH_SECRET` (toutes les sessions tombent), `CRON_SECRET` et les mots de passe de la base. Avant de changer `BETTER_AUTH_SECRET`, vérifier que `npm run key:check` ne compte plus aucune valeur `legacy` (sinon lancer `npm run key:rekey` d'abord) : celles-là dépendent encore de lui. Si c'est `PFM_DATA_KEY` qui a pu fuiter, ne jamais la remplacer d'un coup : nouvelle clé dans `PFM_DATA_KEY`, ancienne dans `PFM_DATA_KEY_PREVIOUS`, puis rechiffrement (rotation, `CHIFFREMENT-SANTE.md` § 4.5) ; documenter ; si des données personnelles sont touchées, notifier l'Autorité de protection des données dans les 72 heures (RGPD, article 33) et prévenir les familles concernées.
6. **Changer la clé des données** (`PFM_DATA_KEY`, seulement après un incident : décision d'Alex n° 4, `CHIFFREMENT-SANTE.md` § 6) :
   1. `npm run key:new` sur un poste sûr. Noter l'empreinte affichée, et ranger la nouvelle clé avec la copie de secours (président seul).
   2. Chez l'hébergeur (Production, et Preview si la même base sert), mettre l'**ancienne** clé dans `PFM_DATA_KEY_PREVIOUS` et la **nouvelle** dans `PFM_DATA_KEY`. Ne jamais retirer l'ancienne à ce moment : sans elle, les valeurs pas encore rechiffrées seraient perdues.
   3. Redéployer. Le build lance `key:check` puis `key:rekey`. La tâche `rekey` termine le travail si la base est grosse (`/api/cron/rekey`, à relancer à la main si besoin).
   4. Suivre **Hub › Santé › Clé des données** (ou `npm run key:check`) : la clé en service porte la nouvelle empreinte, et le nombre de valeurs sous l'ancienne descend à zéro.
   5. À zéro, retirer `PFM_DATA_KEY_PREVIOUS` chez l'hébergeur, redéployer, puis détruire l'ancienne clé partout où elle était rangée.
   6. Faire un test de restauration avec la nouvelle clé (`PFM_DATA_KEY=… scripts/restore-check.sh`) : il échoue si la copie contient des valeurs d'une clé absente. Les sauvegardes d'avant la rotation se lisent encore avec l'ancienne clé : la garder hors ligne tant qu'elles existent.
7. Noter chaque incident (date, cause, durée, action) dans `docs/` pour la suite.

## Sources

- [Vercel, limites des cron jobs par offre](https://vercel.com/docs/cron-jobs/usage-and-pricing)
- [Vercel, offre Hobby](https://vercel.com/docs/plans/hobby)
- [Vercel, usage équitable et usage commercial](https://vercel.com/docs/limits/fair-use-guidelines)
- [Neon, offres et limites](https://neon.com/docs/introduction/plans)
- [Neon, régions](https://neon.com/docs/introduction/regions)
- [Brevo, serveur SMTP gratuit](https://www.brevo.com/free-smtp-server)
- [GitHub, facturation d'Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
