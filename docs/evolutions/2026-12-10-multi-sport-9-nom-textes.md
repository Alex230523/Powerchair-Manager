# Multi-sport, étape 9 : le nom « Parasport Manager » dans les textes (10/12/2026)

Ticket #189. Décision d'Alex du 10/12/2026 : commencer le renommage par les
textes, sans toucher au domaine ni au dépôt.

## Ce qui change pour l'utilisateur

- Les écrans, titres de page, mails, notifications, PDF, attestations,
  factures (nom du vendeur par défaut), invitations et textes légaux disent
  « Parasport Manager » au lieu de « Powerchair Football Manager » ou
  « Powerchair Manager ». Les rares « PCM » visibles (notes de frais, plan
  comptable, bénévoles) aussi.
- L'application installée s'appelle « Parasport Manager », « Parasport » en
  nom court, et se décrit comme « gestion des clubs et fédérations de
  handisport ». La page d'accueil des visiteurs aussi.
- Les conditions d'utilisation et le contrat de sous-traitance décrivent un
  service pour les clubs et fédérations **de handisport** (le hockey est ouvert
  depuis le 09/12). Date de mise à jour : 10/12/2026. La version du contrat de
  sous-traitance (`DPA_VERSION`) ne change pas : le service et les traitements
  sont les mêmes, seul le nom change, donc les clubs n'ont pas à l'accepter de
  nouveau.
- Les mails du club (lettres, annonces) et l'export imprimable des listes
  perdent l'orange de l'ancien logo : en-tête, bouton et filet passent à
  l'encre `#16181B` (base neutre de `docs/DESIGN.md` ; la sarcelle du logo
  n'est pas une couleur de club, `docs/LOGO.md`).
- La page publique d'un club porte le nom de **son** sport dans son titre
  (« Club · Hockey en fauteuil électrique »), plus « Powerchair Football » pour
  tous.
- La double authentification du hub s'affiche sous « Parasport Manager » dans
  les applications d'authentification. Un code déjà enregistré garde son ancien
  libellé et fonctionne toujours.

## Ce qui ne change pas, exprès

- Les identifiants techniques : codes `PFM-…` du registre et du RGPD, en-tête
  `X-PFM-Signature` des webhooks, `UID …@pfm` et `PRODID` des calendriers déjà
  abonnés ne changent pas (sauf le libellé du PRODID), variables `PFM_*`,
  comptes `@demo.pfm`, nom technique du serveur MCP. Les changer casserait des
  intégrations existantes.
- Le contrat SYLAS (`src/domains/sylas/`) garde « Powerchair Manager » : c'est
  un contrat avec un autre système, à changer avec lui.
- Les notes d'évolution passées gardent l'ancien nom (ce sont des archives).
- L'adresse web, l'expéditeur des mails et le dépôt GitHub : après la
  vérification du domaine et de la marque par Alex (`docs/MULTI-SPORT.md` §8).
