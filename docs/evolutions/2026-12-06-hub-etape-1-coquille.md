# Hub de la plateforme, étape 1 : la coquille et « Mes espaces »

Première étape du hub du gestionnaire de plateforme (`docs/HUB-PLATEFORME.md`, ticket #185). Aucune fonction ajoutée ni retirée dans la console : elle est rangée.

## Une adresse par page

La console était un seul écran à huit onglets dont l'adresse ne changeait pas. Chaque page a maintenant la sienne, et un menu latéral les range en six groupes au plus, cinq entrées au plus (règles de `docs/NAVIGATION.md`) :

| Groupe                | Entrée                    | Adresse                                      |
| --------------------- | ------------------------- | -------------------------------------------- |
| Accueil               | Accueil                   | `/console`                                   |
| Organisations         | Clubs et fédérations      | `/console/organizations` (fiche : `/console/organizations/<id>`) |
|                       | Demandes d'adhésion       | `/console/requests` (sortie de la liste des organisations) |
|                       | Pays                      | `/console/countries`                         |
|                       | Contacts et prospects     | bientôt (étape 3)                            |
|                       | Partenaires               | bientôt (étape 3)                            |
| Support               | Demandes de support       | `/console/support`                           |
|                       | Comptes, Demandes RGPD    | bientôt (étape 5) ; les demandes RGPD restent lisibles dans Santé et journal |
| Argent                | Abonnements et factures   | `/console/billing` (formules, abonnements, factures, codes de réduction) |
| Communication         | Annonces, Bandeau, Nouveautés | bientôt (étape 9)                        |
| Technique et sécurité | Santé et journal          | `/console/supervision`                       |
|                       | Erreurs et mails, Interrupteurs | bientôt (étape 7)                      |
|                       | Gestionnaires             | `/console/operators` (rôles, sessions, clés MCP et SYLAS, alertes) |

- Une entrée « bientôt » n'est pas un lien : un lien vers rien se lit comme une panne.
- Sur téléphone, seul le groupe de la page est ouvert ; sur grand écran, tous.
- L'**assistant** quitte les onglets : c'est un bouton du bandeau, présent sur toutes les pages du hub (`/console/assistant`). Le panneau latéral prévu par la proposition viendra plus tard ; la page fait la même chose aujourd'hui.
- Le code : `src/components/console.tsx` (2 200 lignes) est découpé en un fichier par page dans `src/components/console/` ; `frame.tsx` porte le menu, `hub-nav.ts` sa liste. La garde ne change pas : chaque route de `/api/console` refuse qui n'est pas opérateur, le menu ne fait que s'afficher ou non.

## « Mes espaces »

Un bouton toujours visible en haut, dans l'application et dans le hub (`src/components/spaces-menu.tsx`) : l'espace en cours, et au clic la liste de tous les espaces de la personne, le hub (pour un gestionnaire seulement), puis chaque fédération et chaque club où elle a un mandat, avec son rôle. Un président de fédération qui dirige aussi un club bascule de la même façon. Avec un seul espace, le bouton montre son nom sans liste.

- `GET /api/workspace` dit désormais si la personne est opérateur (`operator`), avec la même règle que la console (`isOperator`). La bascule ne donne aucun droit.
- Le dernier club ou la dernière fédération choisis sont rouverts à la connexion suivante (profil par défaut, inchangé). Rouvrir le hub lui-même à la connexion viendra avec la double authentification (étape 4), qui change justement l'entrée dans le hub.
- Le sélecteur du menu du compte reste en place.

## Tests

- `tests/hub-shell.test.ts` : règles du menu, adresses, textes dans les trois langues, « Mes espaces » réservé aux opérateurs pour le hub.
- `tests/e2e/international-console.spec.ts`, `club-independant.spec.ts`, `security-journal.spec.ts` : parcours par les nouvelles adresses et par le menu replié sur téléphone, accessibilité (axe), pas de défilement horizontal à 390 px.
- Les tests qui relisaient `console.tsx` relisent le dossier `src/components/console/`. `docs/MATRICE-DROITS.md` régénéré avec les nouvelles pages.
