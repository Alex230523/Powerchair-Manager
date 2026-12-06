# Hub de la plateforme, étape 3 : le carnet de contacts, prospects et partenaires

Troisième étape du hub (`docs/HUB-PLATEFORME.md`, ticket #185). Le menu « Organisations » gagne deux pages : **Contacts et prospects** (`/console/contacts`) et **Partenaires** (`/console/partners`).

## Le carnet

- **Trois onglets, une adresse chacun** : `?tab=clients`, `?tab=prospects` (par défaut), `?tab=others`.
- **Clients** : les clubs et fédérations de la plateforme, lus en direct (la démonstration n'y est pas). Leur suivi (état, prochaine action, note, échanges) se tient sur la fiche de l'organisation, dans les cartes « Suivi dans le carnet » et « Échanges ». La fiche du carnet naît au premier geste.
- **Prospects** et **Autres** : des fiches d'organisation ou de personne, écrites à la main. Une organisation peut porter ses personnes. Les clubs qui demandent à rejoindre la plateforme (en attente) apparaissent en tête des prospects, « en discussion », avec un lien vers leur demande.
- **Filtres** comme la recherche de clubs de Sportéa : nom ou sport, pays, province ou région, type de handicap (les neuf de Sportéa), état. La province d'un club (code du marché des transferts) s'affiche sous son nom : Liège, Namur, Bruxelles…
- **Échanges** : appel, e-mail, rencontre ou note, avec la date et qui l'a eu. Le premier échange fait passer « à contacter » à « contacté ». La liste montre le dernier contact, son type et son auteur.
- **Prochaine action** avec sa date : en retard en rouge, dans les sept jours en orange. Arrivée à échéance, elle remonte dans « À faire aujourd'hui » (et dans SYLAS).
- **Devenu client** : sur une fiche d'organisation, ouvre « Créer une organisation » prérempli (nom, type, pays, e-mail). À la création, la fiche passe dans les clients, liée à l'organisation, avec ses personnes.

## Ce qu'il contient dès le premier jour

La migration `0155_hub_contacts.sql` remplit :

- **29 prospects publics**, uniquement des organisations et jamais un nom de personne : les fédérations de powerchair football listées par l'EPFA, Sportéa, la LHF, G-sport Vlaanderen, et la liste de `docs/prospects/organisations-handisport.csv` (PR 190). La colonne « à vérifier » du fichier est reprise et s'affiche sous le nom.
- **5 partenaires**, ceux de `docs/PRODUCTION.md` : Vercel, Neon, Brevo, Mollie, Anthropic, tous marqués « touche aux données ».

Laissés de côté, faute de nom sûr : les membres de la FIPFA hors Europe (Argentine, Australie…) et la Pologne, le Portugal et la Turquie. Ils s'ajoutent à la main au premier contact, une fois le nom vérifié.

**Jamais importé** : le carnet d'un club (`contact`, `contact_organization`). Il appartient au club ; le copier dans le hub serait un usage que ses contacts n'ont pas accepté.

## Données personnelles

- Une personne porte sa **base légale** (intérêt légitime ou consentement) et son **accord pour être contactée**.
- Sans nouvelles depuis **trois ans** (dernier échange, ou création), une personne est signalée « Sans nouvelles depuis 3 ans » et remonte dans « À faire ». **Effacer la fiche** la supprime avec ses échanges.
- L'e-mail et le téléphone d'une personne ne s'affichent qu'aux rôles qui écrivent (propriétaire et support), comme pour les responsables d'une organisation.
- Vers SYLAS, une personne n'est jamais nommée : la tâche dit « une personne du carnet ».

## Les partenaires

Nom, ce qu'il fait, coût et rythme (gratuit, par mois, par an, à l'usage, une fois), fin de contrat, préavis en jours, s'il **touche aux données** et lesquelles. Le jour du préavis (fin de contrat moins préavis), il remonte dans « À faire ». « Marquer terminé » le garde dans la liste, grisé. Les rôles propriétaire et finances modifient ; les autres lisent.

## Qui peut quoi

| Rôle          | Carnet                                  | Partenaires |
| ------------- | --------------------------------------- | ----------- |
| Propriétaire  | lit et écrit                            | lit et écrit |
| Support       | lit et écrit                            | lit         |
| Finances      | lit, sans e-mail ni téléphone           | lit et écrit |
| Lecture seule | lit, sans e-mail ni téléphone           | lit         |

Chaque geste s'écrit dans les actions de la plateforme (`contact.created`, `contact.updated`, `contact.deleted`, `contact.exchange`, `partner.saved`, `partner.ended`), sans nom ni contenu.

## Le code

- `db/migrations/0155_hub_contacts.sql` : tables `hub_contact`, `hub_exchange`, `hub_partner`, et le préremplissage.
- `src/domains/console/contacts.ts` (serveur) et `contacts-shared.ts` (listes pures, couleur de l'échéance).
- `src/app/api/console/contacts` et `src/app/api/console/partners`.
- `src/components/console/contacts.tsx`, `contact.tsx`, `exchanges.tsx`, `partners.tsx`, `contacts-copy.ts`.
- « À faire » : trois nouvelles règles (`contactsDue`, `partnersNotice`, `contactsToErase`), aussi lues par SYLAS.
- Tests : `tests/integration/hub-contacts.integration.ts`, `tests/e2e/hub-contacts.spec.ts` (390 px, axe).
