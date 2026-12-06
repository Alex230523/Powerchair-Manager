# Hub de la plateforme, étape 2 : créer une fédération ou un club depuis l'écran

Deuxième étape du hub (`docs/HUB-PLATEFORME.md`, ticket #185). Jusqu'ici, une fédération ne naissait que par `npm run admin:bootstrap`, en ligne de commande. Le script reste pour le tout premier compte ; l'usage courant passe par l'écran.

## Ce que fait l'écran

- **Clubs et fédérations** porte un bouton principal, **Créer une organisation**, qui ouvre `/console/organizations/new` (page à elle, rangée sous « Clubs et fédérations » dans le menu).
- Un seul formulaire : le type (club ou fédération), le nom, le pays (ceux ouverts dans **Pays**), la ville, un e-mail de contact facultatif, pour un club la fédération qu'il rejoint, et le **premier président** (prénom, nom, e-mail).
- À l'envoi, l'organisation est créée, le président reçoit son lien d'invitation (7 jours, comme toute invitation) et le hub ouvre la fiche de la nouvelle organisation.
- Sur la fiche, la carte **Invitations** montre les invitations de présidence (en attente, expirée, annulée, acceptée) avec **Renvoyer** et **Annuler l'invitation**, et **Inviter un président** tant que l'organisation n'en a pas.

## Les règles décidées

1. **Le hub ne nomme qu'un premier président.** Il invite seulement quand personne n'occupe la présidence (`PRESIDENT_IN_OFFICE` sinon), et l'acceptation le revérifie : un lien du hub resté ouvert ne peut jamais prendre la place d'un président en fonction. Un changement de président passe par la succession du club ou de sa fédération (étape 5 pour l'aide du support).
2. **Un club placé dans une fédération n'est qu'une demande d'affiliation.** La fédération la reçoit (notification à sa présidence) et accepte ou refuse dans son écran **Clubs**, comme quand un club demande lui-même. Le hub ne décide pas à la place d'une fédération.
3. **Une invitation à la fois.** Inviter à nouveau ou renvoyer arrête le lien précédent du hub.
4. **Qui peut quoi.** Les rôles « propriétaire » et « support » créent et invitent ; « finances » et « lecture seule » voient la fiche et l'état des invitations, sans l'adresse e-mail.
5. **Doublon.** Même nom, même type, même pays : refusé (`NAME_TAKEN`), on ouvre la fiche existante.
6. **Traçabilité.** Chaque geste s'écrit dans les actions de la plateforme (`organization.created`, `president.invited`, `president.resent`, `president.cancelled`) et dans le journal de l'organisation.
7. **Accord de traitement.** Un club créé ici attend, comme tout club, que son président accepte l'accord de traitement avant d'inviter ses membres.

Pas d'abonnement ouvert d'office : il s'ouvre depuis la fiche (bloc Abonnement) en attendant l'étape 8 (Argent).

## Question tranchée

« Une fédération peut-elle déjà créer ses clubs elle-même ? » Oui, c'était déjà le cas (`federationClubsExecute`, écran Clubs de la fédération). Le hub crée donc les fédérations, les clubs indépendants, et les clubs qu'une fédération n'a pas encore créés, toujours sous forme de demande qu'elle accepte.

## Le code

- `src/domains/console/organizations.ts` : création, invitation, renvoi, annulation, liste des invitations, choix du formulaire.
- `src/domains/access/invite.ts` : la règle d'acceptation d'une invitation du hub (club ou fédération, sans président en fonction).
- `src/components/console/create.tsx`, `presidency.tsx`, `create-copy.ts` : l'écran et ses textes en trois langues.
- Tests : `tests/integration/hub-create.integration.ts` (base réelle), `tests/e2e/hub-create.spec.ts` (parcours à 390 px avec axe).
