# Joueur qui décroche, et tout le « À faire » dans la to-do

Demande d'Alex du 06/12/2026, après la comparaison avec PRET : « une alerte quand un joueur décroche », et « que toutes les tâches reviennent se mettre dans la to-do ».

## Joueur qui décroche

- **Règle** (`src/domains/attendance/dropout.ts`, fonction pure) : on lit les séances **pointées** de l'équipe, depuis le début de la saison en cours (ou l'arrivée du joueur dans l'équipe si elle est plus tardive).
  - **Absences d'affilée** : les N dernières séances manquées (3 par défaut).
  - **Taux de présence** : après X séances (6 par défaut), présent à moins de Y % (50 % par défaut).
  - Une absence **excusée** ne compte ni dans l'un ni dans l'autre : le joueur a prévenu. Un retard ou un départ anticipé compte comme une présence.
- **Ce qui se passe** : une tâche automatique « Prendre des nouvelles de Lou · U15 : 3 absences d'affilée » (ou « présent à 40 % des séances »), catégorie Sport, confiée aux **coachs de l'équipe** (le premier en responsable, les autres en participants ; tous prévenus une fois comme pour une tâche donnée à la main). Elle ouvre la fiche du joueur.
  - Elle se ferme seule quand le joueur revient (la série est rompue, ou le taux remonte).
  - Une nouvelle série après un retour fait une **nouvelle** tâche (la clé porte la date de la première absence).
  - Le taux bas ne fait **qu'une** tâche par saison : un coach qui a appelé la famille n'est pas relancé chaque jour.
- **Réglage** : Paramètres › Activités › « Joueur qui décroche » (mêmes droits que l'effectif attendu : `mandates.manage` + double authentification). Activer ou couper, et les trois seuils. Colonne `organization.dropout_rules` (migration 0151) ; un objet vide veut dire « valeurs par défaut ». Chaque changement est inscrit au journal (`dropout.rules`).

## Le « À faire » de l'accueil remonte dans la to-do

Ces compteurs de l'accueil n'existaient pas comme tâches. Ils deviennent des tâches automatiques (`src/domains/tasks/sources.ts`), créées et fermées par le passage quotidien comme les autres :

| Tâche                                                 | Quand                                                      | À qui                                                                   | Ouvre                                 |
| ----------------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------------- |
| Traiter les demandes d'inscription en attente (n)     | une demande envoyée, à traiter                             | gestionnaires (catégorie Admin)                                         | Inscriptions                          |
| Vérifier les documents déposés (n)                    | un document déposé ou en revue                             | gestionnaires (Admin), **sans nom** : certains documents sont sensibles | Documents                             |
| Ajouter un représentant légal aux joueurs mineurs (n) | un mineur actif sans représentant                          | gestionnaires (Admin)                                                   | Joueurs, filtre « sans représentant » |
| Pointer et clôturer les présences : séance · date     | séance finie depuis moins de 30 jours, appel encore ouvert | coachs de l'équipe                                                      | Présences                             |
| Répondre à la demande de matériel : titre             | demande en attente                                         | gestionnaires (Matériel)                                                | Matériel                              |

Les trois premières sont des **piles** : une tâche par pile, ancrée sur son plus ancien élément, et son nombre se met à jour à chaque passage. Quand la pile se vide, la tâche se ferme ; la pile suivante est une nouvelle tâche. La limite de 30 jours pour les appels évite qu'un club qui n'a jamais clôturé reçoive des centaines de tâches d'un coup.

## Ce qui n'a pas changé

La to-do de PCM était déjà au niveau de celle de PRET (filtre « Mes tâches », compteur du menu rouge en cas de retard, catégories repliables, sous-listes, modèles, tâches automatiques) : rien n'est retiré, seuls les nouveaux types s'ajoutent. Les titres sont traduits (FR/NL/EN) à l'affichage, avec tous les paramètres de la tâche (`{n}`, `{rate}`, `{about}`).

## Tests

- `tests/dropout.test.ts` : la règle (série, excusé, retard, taux, coupé, défauts) et les titres dans les trois langues.
- `tests/integration/todo-sources-dropout.integration.ts` : série → tâche aux coachs, fermeture au retour, réglage et coupure, appel ouvert, demande de matériel, mineurs (nombre qui bouge), aucun effet chez un autre club.
