# Hub de la plateforme, étape 4 : double authentification et droits par page

Quatrième étape du hub (`docs/HUB-PLATEFORME.md` §5, ticket #185). Deux décisions d'Alex du 06/12/2026 : la double authentification est **obligatoire pour les gestionnaires de plateforme**, et chaque rôle reçoit des droits **page par page** (aucun, lecture, modification).

## La porte du hub

- **Aucune page du hub ne s'ouvre sans le code**, ni à l'écran ni par l'API : `operatorScope` refuse toute session où le code n'a pas été donné (`SECOND_FACTOR_SETUP` ou `SECOND_FACTOR_REQUIRED`). Le cadre du hub n'affiche ni le menu ni la page tant que la porte est fermée.
- **Première visite** : le gestionnaire installe une application d'authentification (Microsoft Authenticator, Google Authenticator, 2FAS…), scanne le code QR (ou recopie la clé), tape un code. Il reçoit alors **8 codes de secours**, affichés une seule fois, à imprimer.
- **Ensuite** : le code est demandé **une fois par session** de l'application. La session du hub reste limitée à 12 heures (comme avant). Se déconnecter ferme le hub avec la session.
- **Un code ne sert qu'une fois** (RFC 6238 §5.2), avec une tolérance de 30 secondes avant et après pour l'horloge du téléphone.
- **Cinq codes faux** ferment le hub pendant 15 minutes et l'écrivent au journal de sécurité.
- **Codes de secours** : un code ouvre le hub une fois à la place du téléphone ; « Nouveaux codes de secours » dans « Droits et sécurité » remplace les huit.
- **Téléphone perdu** : un propriétaire retire la double authentification d'un autre gestionnaire (jamais la sienne). Le dernier propriétaire sans téléphone ni codes passe par le serveur : `npm run hub:reset-factor`.
- **Pas pour les clubs ni les fédérations** : leurs comptes restent sans double authentification (décision du 06/12/2026).
- Les clés du serveur MCP et les appels internes de l'assistant n'ont pas de session : la clé est créée depuis le hub, donc déjà derrière la porte.
- « Mes espaces » montre toujours le hub à un gestionnaire : le code est demandé en y entrant.

Technique : TOTP écrit dans `src/lib/totp.ts` sans dépendance (testé sur les vecteurs de la RFC 6238). Le secret est **chiffré** avec la clé des données (`operator_second_factor.secret_sealed`, ajouté à `SEALED_COLUMNS`) ; les codes de secours ne sont gardés qu'en **empreintes scrypt**. La session ouverte est une ligne de `operator_hub_unlock`, effacée avec la session (migration `0158_hub_security.sql`).

## Droits page par page

Nouvelle page **Droits et sécurité** (`/console/security`, menu « Technique et sécurité ») : ma double authentification, celle des gestionnaires (propriétaire), et le tableau des droits.

- Douze pages : accueil, clubs et fédérations, demandes d'adhésion, pays, carnet, partenaires, support, abonnements et factures, santé de la plateforme, gestionnaires, droits et sécurité, assistant.
- **Par défaut, rien ne change** : support modifie les organisations, les demandes, le carnet et le support ; finance modifie les factures, les partenaires et les rapports ; lecture seule lit tout. Le propriétaire a toujours tout.
- Un **propriétaire** change une case pour un rôle (support, finance, lecture seule). Une page « Aucun » disparaît du menu et son adresse répond « accès refusé ». Chaque changement est écrit au journal des gestionnaires et au journal de sécurité.
- **Bornes** : gérer les gestionnaires et leurs droits reste aux propriétaires ; l'accueil et « Droits et sécurité » restent lisibles par tous (chacun doit pouvoir atteindre sa double authentification) ; l'assistant se lit ou non. L'**accès de support** à une organisation demande en plus le rôle propriétaire ou support (§4).
- Le serveur applique ces droits partout (`requireAccess`, `may`) : les anciennes règles `canWrite` et `canBill` sont remplacées.

## Journal

- `platform_action` : `hub.unlock` (code, secours ou mise en place), `hub.backup_codes`, `hub.factor_reset`, `hub.rights`.
- `security_event` : `operator.factor_locked` (avertissement), `operator.factor_reset` (critique, alerte immédiate des propriétaires), `operator.rights_changed`.

## Tests

- `tests/hub-security.test.ts` : vecteurs RFC 6238, tolérance, codes de secours, droits par défaut et bornes.
- `tests/integration/hub-security.integration.ts` : porte fermée puis ouverte dans cette session seulement, code déjà utilisé, code de secours unique, verrou après cinq erreurs, retrait par un propriétaire, droits appliqués par le serveur.
- `tests/e2e/hub-security.spec.ts` : mise en place à 390 px sans violation axe, codes de secours, changement d'un droit, code redemandé dans un autre navigateur.
- Les tests existants de la console ouvrent la porte par `unlockHub` (base) et `unlockHub` de `tests/support/session.ts` (navigateur).
