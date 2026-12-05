# Finances aux normes ASBL, étape 1 : livre numéroté et clôtures (6 décembre 2026)

Référence légale et plan des étapes : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md).

Migration `0151_finance_book_lock.sql` (ajouts seulement) : `finance_transaction.entry_no`, table `finance_counter`, `organization.finance_locked_until`, table `finance_lock_event`, fonction `finance_day_closed`, déclencheurs `finance_transaction_guard` et `finance_receipt_guard`.

## Ce qui change pour le club

- **Numéro de pièce.** Chaque opération reçoit un numéro continu propre au club, jamais réutilisé (les opérations existantes sont numérotées dans l'ordre de leur saisie). Il s'affiche dans la colonne « N° » des opérations et dans l'export.
- **Rien ne s'efface.** La base refuse toute suppression d'une opération. Le bouton « Supprimer » garde son rôle (sortir un doublon des totaux, avec un motif et l'annulation possible) mais la ligne reste au livre.
- **Clôture.** Comptes annuels > « Clôture et livre des recettes et dépenses » : « Clôturer jusqu'au » (proposé : fin du mois dernier). Tout ce qui est daté jusque-là ne bouge plus : ni ajout à cette date, ni modification, ni annulation, ni retrait de pièce, depuis n'importe quel écran (cotisations, banque, subsides, affiliations…). Les boutons Annuler, Supprimer et retirer une pièce disparaissent de ces lignes, qui portent le badge « Clôturée ». Un exercice approuvé par l'AG est figé de la même façon.
- **Réouverture.** Repliée sous « Rouvrir une période » : nouvelle date (ou vide pour tout rouvrir) et motif d'au moins dix caractères, gardé dans l'historique et le journal d'audit. Impossible avant la fin d'un exercice approuvé : il faut d'abord rouvrir ses comptes (nouvelle version).
- **Livre légal.** « Livre des recettes et dépenses (Excel) » : modèle de l'annexe 2 de l'AR du 21/10/2018, numéro, date, libellé, tiers, référence, rubrique, recettes et dépenses en colonnes Banque / Caisse / Autre, soldes d'ouverture et de clôture, annulations visibles avec leur motif et sans montant compté, nombre de dépenses sans pièce, cadre de signature.
- **Deux contrôles de plus** avant l'AG : « Chaque dépense a sa pièce justificative » et « L'exercice entier est clôturé dans le livre ».
- Une écriture refusée par la clôture répond 409 `PERIOD_CLOSED` avec un message qui dit quoi faire (corriger à une date ouverte, ou rouvrir).

## Droits

Comme les comptes annuels : droit Argent en lecture pour voir l'état et télécharger le livre, en gestion (trésorier, président ; finances de la fédération) pour clôturer et rouvrir, avec la double authentification.

## Tests

- Unitaires (`tests/asbl-book.test.ts`) : fin du mois dernier, règles de clôture et de réouverture, répartition banque / caisse, ordre et totaux du livre, textes fr/nl/en, lecture des codes de la base.
- Intégration (`tests/integration/asbl-book.integration.ts`, deux clubs) : numérotation sans trou par club, suppression et renumérotation refusées, ajout / modification / déplacement / annulation / retrait de pièce refusés dans la période close, liens d'analyse et nouvelle pièce acceptés, autre club non touché, réouverture motivée et historique, refus avant un exercice approuvé, journal d'audit, livre avec annulation et soldes par trésorerie.
- `wave15-accounts.integration.ts` : une opération datée dans un exercice approuvé est maintenant refusée ; elle passe après la nouvelle version.

## Vérification

`npm run check`, `npm run test:integration`.
