# Finances aux normes ASBL, étape 7 : les ventes groupées (9 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181.

Migration `0175_group_sale.sql` (ajout seul) : tables `group_sale` (article, prix, stock, coût, fournisseur, clôture), `group_sale_allocation` (part confiée à une équipe ou à une personne) et `group_sale_return` (invendus rendus et/ou versement, annulable, lié à sa recette). Nouvelle source d'écriture automatique `groupSale`.

## Ce qui change

- **Finances › Ventes groupées** (nouvel onglet, `/funding/sales`) : créer une vente (gaufres, calendriers, tombola), confier du stock à une équipe ou à une personne, noter un retour (invendus rendus, montant versé, liquide ou virement, date).
- Pour chaque vente : stock au club, confié, vendu ou en main, encaissé, reste dû, bénéfice ; par équipe ou personne : confié, rendu, versé, reste dû (ou « versé en trop »).
- Chaque versement entre au livre comme recette numérotée ; annuler un retour annule la recette (refusé dans une période close).
- Garde-fous : pas plus que le stock, pas plus de retours qu'en main, prix figé dès le premier retour, vente avec versements non supprimable (on la clôture), vente clôturée en lecture seule.
- Route `GET/POST /api/finance/group-sales`, ajoutée à la matrice des droits.

## Tests

`tests/asbl-group-sales.test.ts` (calculs), `tests/integration/asbl-group-sales.integration.ts` (recette au livre, reste dû, annulation, refus, cloisonnement des clubs, vente clôturée, période close), `tests/e2e/group-sales.spec.ts` (création, stock confié, retour, recette, annulation, axe).
