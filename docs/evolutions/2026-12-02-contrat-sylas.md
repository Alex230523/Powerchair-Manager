# Contrat SYLAS : la console vue depuis le méga hub d'Alex

SYLAS est le système de gestion personnelle du propriétaire de la plateforme (dépôt `Alex230523/Sylas`, hébergé sur son NAS). Son **méga hub** rassemble les tâches, les demandes des utilisateurs et les chiffres de toutes ses applications, par une petite API standard : le **contrat SYLAS v1.0** (spécification : `packages/contrat-sylas/README.md` du dépôt SYLAS ; décision : son ADR 0021). Cette évolution implémente ce contrat dans Powerchair Manager, en lecture seule.

## Ce que ça fait

- **Quatre routes**, sous `/api/sylas/v1`, ouvertes **seulement** par une clé de SYLAS en jeton Bearer (jamais par la session, jamais en cache) :

  | Route           | Ce que SYLAS lit                                                                                                                                                       |
  | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `GET /info`     | L'application (`powerchair-manager`), la version du contrat, ses capacités : `tasks`, `requests`, `metrics`. Pas `close_task` : SYLAS ne peut rien fermer ni changer. |
  | `GET /tasks`    | Le « À faire » de la console, **une tâche par règle et par organisation** (« Facture en retard : Club X »), avec sa priorité et, quand il y en a une, sa date.        |
  | `GET /requests` | Les tickets de support : objet, état, priorité, auteur, catégorie et organisation. **Jamais un message, jamais une adresse e-mail.**                                 |
  | `GET /metrics`  | Des chiffres seulement : clubs, fédérations, comptes actifs, joueurs, matchs, tickets, demandes RGPD hors délai, factures en retard, facturé ce mois-ci.             |

- **Les tâches** reprennent les neuf règles du « À faire » de la console (`console/service.ts`, `todos`) avec les mêmes conditions. Elles sont gardées dans `sylas_task` et recalculées au début de chaque lecture de SYLAS : un cas nouveau ouvre une tâche, un cas réglé la passe à « faite » (jamais supprimée, pour que SYLAS l'apprenne). Priorités : demande RGPD hors délai **urgente** ; sans président, sans accord de traitement, facture en retard **hautes** ; fermeture programmée, fin de saison **normales** ; le reste **basse**.
- **Les tickets** : « nouveau » tant qu'aucun opérateur n'a répondu, « ouvert » ensuite, « en attente » quand la personne doit répondre, « fermé ». Un ticket de catégorie **données personnelles** part sans son objet ni son auteur (« Demande sur des données personnelles ») : comme pour l'assistant de la console, il reste lisible dans la console seulement.
- **Lecture des changements** : `updatedSince` (inclusif) et un curseur « par clé » (date exacte de la base et identifiant) : un élément modifié pendant la lecture passe en fin de liste au lieu d'en faire sauter un autre. `support_ticket` reçoit une colonne `updated_at` tenue par un déclencheur à **chaque** modification (réponse, changement d'état ou de priorité, réouverture).
- **Clés de SYLAS** (`sylas_key`) : onglet **Opérateurs**, carte « Brancher SYLAS (méga hub) », **propriétaires seulement**. Le secret `sylas_app_…` n'est montré qu'une fois ; seule son empreinte SHA-256 reste. Révocables ; 60 appels par minute ; nombre d'appels, dernier appel et revue des clés (jamais utilisée, inactive, ancienne) comme pour les clés MCP. Création et révocation inscrites dans `platform_action` (`sylas.key.create`, `sylas.key.revoke`) et le journal de sécurité (`operator.key_created`).
- **Porte** : la clé n'est acceptée que tant que celui qui l'a créée est opérateur (table ou `PFM_OPERATOR_EMAILS`, le même test que la console) et que son compte est actif ; retirer un opérateur révoque aussi ses clés de SYLAS. Une clé refusée s'inscrit au journal de sécurité (`key.invalid`, `api: sylas`) ; l'adresse est comptée avant la lecture de la clé (`api-ip`).

## Brancher

1. Console › Opérateurs › **Brancher SYLAS** : nom (« SYLAS sur le NAS ») › **Créer une clé SYLAS** › copier la clé (Bitwarden).
2. SYLAS › Réglages › Méga hub › **Brancher une application** : l'adresse de la plateforme (celle affichée sur la carte, sans `/api/…`) et la clé. SYLAS essaie la clé avant de l'enregistrer, puis lit la plateforme toutes les 5 minutes.

Essai à la main :

```sh
read -rs SYLAS_KEY
curl -fsS -H "Authorization: Bearer $SYLAS_KEY" https://<votre domaine>/api/sylas/v1/info
unset SYLAS_KEY
```

## Fichiers

| Fichier                                                   | Rôle                                                                                                 |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `src/domains/sylas/contrat.ts`                            | **Copie** du contrat SYLAS v1.0 (schémas Zod) : ne pas modifier ici, recopier depuis le dépôt SYLAS |
| `src/domains/sylas/schema.ts`                             | Parties pures : commandes, règles et titres des tâches, état d'un ticket, pages et curseur           |
| `src/domains/sylas/service.ts`                            | Clés, porte (`sylasAuth`), tâches (`refreshSylasTasks`), demandes, chiffres                          |
| `src/lib/sylas-api.ts`                                    | Une route du contrat : adresse comptée, clé, erreurs au format du contrat                            |
| `src/app/api/sylas/v1/*`, `src/app/api/console/sylas-keys` | Les routes                                                                                          |
| `src/components/console.tsx` (`SylasKeys`)                | La carte de l'onglet Opérateurs (textes dans `console-copy.ts`, trois langues)                       |

## Migrations

`0150_sylas.sql` (additive) : `sylas_key`, `sylas_key_rate`, `sylas_task`, `support_ticket.updated_at` et son déclencheur.

## Permissions

- `sylas/v1/*` : 401 pour tous sans clé de SYLAS valable, session ou non (matrice des droits à jour).
- `console/sylas-keys` : propriétaires de la plateforme seulement (403 aux autres opérateurs et à tous les rôles de club et de fédération).

## Limites

- Lecture seule : pas de capacité `close_task`. Une tâche du « À faire » se règle dans la console (président nommé, accord accepté…), et SYLAS la voit passer à « faite » à la lecture suivante.
- Le lien « ouvrir dans l'app » mène à la console, pas encore à l'organisation ou au ticket précis.
- Titres et chiffres en français (SYLAS parle français).
- Si une règle du « À faire » change dans la console, mettre à jour `ruleSql` dans `src/domains/sylas/service.ts` : `tests/sylas.test.ts` (mêmes règles) et `tests/integration/sylas.integration.ts` (mêmes comptes) le rappellent.

## Vérification

- `tests/sylas.test.ts` : copie du contrat, présentation en lecture seule, règles identiques à la console, états des tickets, pages et curseur, portes des routes, trois langues.
- `tests/integration/sylas.integration.ts` : clés réservées aux propriétaires, secret montré une fois, journal ; porte (format, clé inconnue, révoquée, opérateur retiré, propriétaire de `PFM_OPERATOR_EMAILS`, 60 appels par minute) ; mêmes tâches que la console, fermées une fois réglées, jamais supprimées ; pages sans saut même quand un ticket change pendant la lecture ; aucun message ni adresse e-mail ; ticket de données personnelles gardé dans la console ; chiffres sans personne.
- `tests/e2e/international-console.spec.ts` : clé créée dans la console, montrée une fois, API qui répond avec elle et refuse sans ; axe sans violation.
- Tests de sécurité mis à jour : matrice des droits, adresse comptée, `key.invalid`, révocation avec l'opérateur, format de clé détecté dans le dépôt et masqué dans les journaux.
