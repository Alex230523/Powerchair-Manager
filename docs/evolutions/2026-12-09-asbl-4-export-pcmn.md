# Finances aux normes ASBL, étape 4 : export pour le comptable en partie double (9 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181.

Migration `0169_pcmn_mapping.sql` (ajout seulement) : table `pcmn_mapping` (club, clé `in:<catégorie>`, `out:<catégorie>` ou `treasury:<bank|cash|other>`, compte de 3 à 10 chiffres). Une ligne n'existe que si le club a changé la proposition.

## Ce qui change

- **Comptes annuels › Export pour le comptable** : deux liens téléchargent les écritures de l'exercice affiché, en CSV (point-virgule, virgule décimale) ou en Excel. Chaque opération du livre devient deux lignes équilibrées : la trésorerie (banque, caisse) et le compte de produits ou de charges de sa catégorie. Colonnes : journal, date, pièce, compte, libellé, débit, crédit, tiers, référence. Les opérations annulées n'y sont pas.
- **Comptes utilisés** (replié sous l'export) : la proposition de compte PCMN pour chaque catégorie, en recettes et en dépenses, et pour chaque trésorerie. La trésorerie (gestion de l'argent) peut changer un compte ; un compte changé porte la mention « modifié » et rappelle la proposition. Les autres lisent.
- Route `GET /api/accounts/journal?year=&locale=&format=csv|xlsx` (droit « finance », limite d'export, événement de sécurité `data.export`). Le serveur refuse un export déséquilibré.

## Tests

`tests/asbl-pcmn.test.ts` (propositions, équilibre, CSV et neutralisation des formules), `tests/integration/asbl-pcmn.integration.ts` (annulées exclues, clubs séparés, droits, retour à la proposition, audit), `tests/e2e/annual-accounts.spec.ts` (étape 4c : compte changé, CSV et Excel téléchargés, axe).
