# Finances aux normes ASBL, étape 2 : notes de frais et virements groupés SEPA (6 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181.

Migration `0159_expense_claims.sql` (ajouts seulement) : `organization.expense_threshold_cents` (200 € par défaut), tables `expense_claim`, `expense_claim_file`, `expense_batch`, contrainte `expense_claim_four_eyes`, source automatique `expenseClaim` au livre, vue `storage_file` reprise avec les pièces des notes.

## Ce qui change

- **Mes notes de frais** (`/expenses`, menu : « Au club » pour les joueurs et parents, « Argent » pour le staff, même sans droit sur l'argent). Un formulaire d'un écran, prévu pour le téléphone : date, ce qui a été payé, type, montant, titulaire et IBAN (vérifié, gardé pour la fois suivante), photo ou PDF du ticket (obligatoire). La liste montre l'état de chaque note (en attente, validée, refusée avec le motif, virement en préparation, remboursée) ; une note en attente se retire.
- **Finances › Notes de frais** (`/funding/expenses`, nouvel onglet après Opérations) :
  - **À décider** : valider (en corrigeant le type si besoin) ou refuser avec un motif que la personne lira. Sa propre note ne se valide pas ; au-dessus du seuil, seule la présidence valide ; la raison s'affiche à la place des boutons.
  - **À rembourser** : cocher les notes, choisir le compte du club et la date : « Préparer le virement groupé » donne un fichier SEPA (pain.001.001.03) à importer dans la banque en ligne.
  - **Virements groupés** : télécharger le fichier, « Marquer payé » à la date du virement (chaque note devient une dépense numérotée au livre, avec sa pièce), ou annuler le lot (les notes reviennent à rembourser).
  - **Historique** replié, et **seuil de la présidence** replié (la présidence seule le change).
- La pièce d'une note compte dans le stockage du club (catégorie Finances).

## Droits

Toute personne active dans un club (ou une fédération) dépose ses notes et ne voit qu'elles. Lecture de l'argent : voir les notes du club et leurs pièces. Gestion de l'argent, avec la double authentification : décider, préparer, payer, annuler. Le module Finances éteint ferme aussi les notes de frais.

## Tests

- Unitaires (`tests/asbl-expenses.test.ts`) : fichier pain.001 (totaux, montants sans virgule flottante, caractères SEPA, échappement, sans BIC), **validé contre le schéma ISO officiel** (`tests/fixtures/sepa/`, par `xmllint`) ; quatre yeux et seuil ; IBAN ; identifiants.
- Intégration (`tests/integration/asbl-expenses.integration.ts`, deux clubs) : dépôt avec pièce obligatoire, chacun ses notes, pièce lisible par son auteur et la trésorerie seulement, retrait ; quatre yeux dans le service et dans la base ; seuil et note de la présidence ; refus motivé ; lot, fichier, annulation, paiement en dépenses numérotées avec pièce déplacée ; paiement refusé dans une période close sans rien changer.
- Bout en bout (`tests/e2e/expenses.spec.ts`) : dépôt au téléphone (390 px) avec une photo, sa propre note bloquée, validation de celle d'un coach, fichier SEPA téléchargé, payé, écriture n° 1 au livre ; axe à chaque étape.
- Menus : `wave14.test.ts`, `a2-grants-sponsors.test.ts`, `wave17-finances.test.ts` mis à jour pour la nouvelle entrée et le nouvel onglet.

## Vérification

`npm run check`, `npm run test:integration`, `npm run test:e2e:db -- tests/e2e/expenses.spec.ts`.
