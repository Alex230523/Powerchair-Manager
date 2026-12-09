# Les parcours de A à Z, profil par profil

Ce document dit **comment chaque personne arrive dans Powerchair Manager**, de la première demande jusqu'à son premier geste utile. Il sert à l'équipe : avant de changer un écran d'arrivée, vérifier ici que le chemin reste entier. L'application dit la même chose aux personnes elles-mêmes, aux endroits cités. Écrit le 09/12/2026 (aide intégrée, étape 4, ticket de suivi #179).

## La règle commune

On rejoint la plateforme **sur invitation**. Personne ne crée un compte seul : une invitation part par email, liée à une adresse et à un rôle, valable 7 jours. Le compte se crée avec **l'adresse qui a reçu l'email** (`src/domains/access/invite.ts` refuse une autre adresse). Un lien expiré se renvoie depuis la liste « Invitations » de la page des accès.

La page publique **« Rejoindre la plateforme »** (`/join`, `src/components/join.tsx`) présente chaque chemin en trois étapes numérotées. Le **mode d'emploi** (`/guide/help`) a une fiche par geste et par profil.

Après la première connexion, chaque rôle a sa **visite d'accueil**, puis une courte visite sur chaque page importante (`docs/AIDE.md`).

## Les huit profils

| Profil | Qui l'invite | Ce qu'il voit en arrivant | Fiche d'aide |
| --- | --- | --- | --- |
| Joueur adulte | Le club (fiche joueur, case « Envoyer une invitation par email »), ou l'acceptation de sa demande d'inscription | Visite d'accueil, ses activités, ses cotisations | « Suivre ma demande d'inscription », « Répondre à une invitation » |
| Parent | Le club, à l'invitation d'un joueur mineur (adresse du parent), ou l'acceptation de la demande faite pour l'enfant | Ma famille, avec chaque enfant relié | « Gérer plusieurs enfants », « Payer par QR code » |
| Coach | Le président (page des coachs, ou rôle donné dans les accès) | Ses équipes, rien de plus | « Faire l'appel », « Inviter un joueur ou un parent » si le droit lui est donné |
| Président de club affilié | La fédération (Clubs de la fédération, « Inviter un président ») | La carte « Bien démarrer », 10 étapes avec leur raison | « Émettre les cotisations », « Inviter un joueur ou un parent » |
| Président de club indépendant | L'équipe de la plateforme, après sa demande « Créer mon club » | « Bien démarrer », et l'encadré « Votre essai » tant que l'essai court | « Ouvrir mon club sans fédération » |
| Arbitre | La fédération (Arbitres, « Inviter un arbitre ») | Mon espace arbitre : disponibilités, désignations | « Refuser une désignation » |
| Collaborateur fédéral | Le président de la fédération, avec des droits choisis | L'espace de la fédération, selon ses droits | « Désigner un arbitre » |
| Président de fédération | L'équipe de la plateforme (console, « Créer une organisation », type Fédération) | L'espace de la fédération, avec sa visite d'accueil | aucune pour l'instant |

## Les chemins en détail

### Joueur ou parent, par le formulaire d'inscription

1. Le club publie un formulaire (Inscriptions) et en donne le lien. Sans compte, le formulaire propose un lien personnel envoyé par email pour le remplir.
2. Le joueur, ou son parent, remplit puis touche « Soumettre au club ».
3. **« Mes candidatures »** (`/registrations/mine`) montre où en est la demande, en quatre étapes : remplir, envoyée, lue par le club, réponse. Une phrase dit ce qui vient ensuite (`src/components/application-steps.tsx`). Un email part à chaque changement.
4. Le club accepte, met en liste d'attente, demande un complément ou refuse. Accepté, et sans accès à ce club, le demandeur reçoit l'invitation (joueur pour lui-même, parent pour un enfant), après le délai d'annulation de la décision.

### Joueur ou parent, invité directement

1. Le président (ou un coach qui en a le droit) ajoute la fiche dans Joueurs et coche « Envoyer une invitation par email ». Pour un mineur, l'invitation part au parent.
2. La personne ouvre le lien, crée son compte, et arrive dans le club.

### Président de club affilié, coach, arbitre

1. La fédération invite le président du club ; le président invite ses coachs ; la fédération invite ses arbitres.
2. Chacun ouvre son email, choisit son mot de passe, et arrive dans son espace avec la visite de son rôle.
3. Le président suit la carte « Bien démarrer » : chaque étape dit pourquoi elle compte (`src/components/setup-copy.ts`).

### Club sans fédération

1. Le futur président remplit « Créer mon club » (`/join/club`) : sport, pays, nom, adresse.
2. Il confirme son adresse par le lien reçu (7 jours). La réponse du formulaire est toujours la même, pour ne rien révéler.
3. L'équipe de la plateforme lit la demande dans la console et l'accepte ou la refuse (avec sa raison, par email).
4. Acceptée : le club est créé, l'invitation de président part, l'essai gratuit de 30 jours commence.
5. Sur l'accueil, l'encadré **« Votre essai »** (`src/components/trial-card.tsx`) dit combien de jours il reste, la date de fin et le prix ensuite. Il disparaît à la fin de l'essai. Le détail est dans Réglages › Abonnement à la plateforme.

### Fédération

1. La fédération écrit à l'équipe (adresse `PFM_CONTACT_EMAIL`, affichée sur `/join`).
2. L'équipe la crée dans la console : « Créer une organisation », type Fédération, puis « Créer et inviter le président » (`src/domains/console/organizations.ts`, hub étape 2, 06/12/2026). Le président reçoit une vraie invitation, comme tout le monde. La ligne de commande (`scripts/bootstrap.ts`) n'est plus nécessaire pour cela.
3. Le président de la fédération ajoute ses clubs, invite leurs présidents, ses arbitres et ses collaborateurs.

## Quand on change un écran d'arrivée

- Garder les trois étapes de `/join` vraies (`src/components/join-copy.ts`).
- Garder les fiches d'aide vraies (`src/domains/guide/help.ts`) : les libellés cités entre « » sont ceux des boutons.
- Mettre à jour ce document dans la même PR.
