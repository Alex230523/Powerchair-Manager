# Hub de la plateforme, étape 6 : l'accueil

Sixième étape du hub (`docs/HUB-PLATEFORME.md` §3 « Accueil », ticket #185). L'accueil `/console` montre d'abord **ce qui demande une action**, puis replie le reste. Rien n'est retiré : tous les chiffres d'avant sont dans « Tous les chiffres ».

## Six tuiles, chacune mène à son écran

| Tuile | Ce qu'elle compte | Elle mène à |
| --- | --- | --- |
| Clubs et fédérations | clubs, fédérations, nouvelles du mois | Organisations |
| Joueurs actifs | joueurs actifs dans les clubs, écart sur 30 jours | Organisations |
| Inscriptions du mois | demandes d'inscription envoyées ce mois-ci, acceptées, clubs indépendants qui attendent une réponse | Demandes d'adhésion |
| Paiements en retard | factures de la plateforme en retard (nombre et montant) ; **à part**, cotisations en retard dans les clubs, **en nombre seulement** | Factures |
| Mails sur 7 jours | envoyés, en échec | Supervision |
| Incidents techniques | tâches de fond en retard, mails en attente depuis plus de 30 minutes | Supervision |

Le titre d'une tuile n'est un lien que pour un gestionnaire qui peut ouvrir l'écran (droits de l'étape 4). Les montants des familles ne quittent jamais le club : le hub ne compte que des dossiers en retard.

## Seuils d'alerte

À partir d'un seuil, la tuile passe en **orange** et le dit en toutes lettres (« Seuil d'alerte atteint »), pour ne pas reposer sur la couleur seule. Six seuils, dans le bloc replié « Seuils d'alerte » :

| Seuil | Par défaut |
| --- | --- |
| Factures de la plateforme en retard | 1 |
| Cotisations en retard dans les clubs | 50 |
| Mails en échec sur 7 jours | 5 |
| Incidents techniques | 1 |
| Demandes de support sans réponse depuis 24 heures | 1 (gardé pour la page Support, pas encore de tuile) |
| Clubs qui attendent une réponse | 1 |

`0` veut dire « jamais d'alerte ». Tous les gestionnaires lisent les seuils ; **seuls les propriétaires** les changent, et chaque changement est écrit au journal des gestionnaires (`home.thresholds`). Table `hub_threshold` (migration `0164`, le numéro `0163` est laissé à une PR ouverte qui en a besoin).

## « À faire aujourd'hui » : confier et reporter

Les lignes sont toujours calculées par les mêmes règles (sans président, inactifs 60 jours, RGPD hors délai, factures en retard, carnet…). Ce qui est nouveau :

- **Confier à** un gestionnaire (ou à soi). La ligne affiche « Pris par … ».
- **Pour moi** / **Tout** : filtre les lignes qu'on vous a confiées.
- **Me le rappeler lundi** : la ligne disparaît jusqu'au lundi suivant (un lundi donne le lundi d'après). **Reporter…** permet de choisir un jour, entre demain et 90 jours.
- Les lignes reportées sont pliées sous « Reportés (n) », avec **Reprendre maintenant**.
- Reporter **cache** une ligne, il ne la règle pas : la règle continue de compter.

Qui peut le faire : tout gestionnaire qui peut **modifier au moins une page** ; un gestionnaire en lecture seule voit qui a pris quoi mais ne change rien. On ne confie qu'à un gestionnaire actif de la plateforme. Table `hub_todo_state` (une ligne par règle).

## Replié

- **Ce qui s'est passé** : les 30 derniers jours, du plus récent au plus ancien : organisation créée, président nommé, facture payée, demande de support ouverte, accès de support ouvert. Chaque entrée mène à son écran ; une sorte que le gestionnaire ne peut pas ouvrir n'apparaît pas. Une demande de support montre son organisation, **jamais son objet** (ce sont les mots de la personne).
- **Tous les chiffres** : les sept tuiles détaillées d'avant (personnes, activité, santé, support, facturation, conformité).
- **Tendances sur douze mois**.
- **Seuils d'alerte**.

## Technique

- `src/domains/console/home.ts` (données et commande), `home-rules.ts` (règles pures : lundi suivant, plage de report, seuil), route `POST /api/console/home`.
- Écran : `src/components/console/home.tsx`, `home-todo.tsx`, `home-parts.tsx`, mots dans `home-copy.ts` (fr, nl, en).
- Nouvelles erreurs : `TODO_ASSIGNEE`, `SNOOZE_RANGE`.
- Tests : `tests/hub-home.test.ts`, `tests/integration/hub-home.integration.ts`, `tests/e2e/hub-home.spec.ts` (390 px, axe).
