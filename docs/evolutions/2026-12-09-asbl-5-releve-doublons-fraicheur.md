# Finances aux normes ASBL, étape 5 : doublons et fraîcheur du relevé (9 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181. Pas de migration.

## Ce qui change

- **Finances › Relevés de compte, « À rapprocher »** : une ligne qui a le même jour, le même montant et la même communication qu'une autre ligne du même compte (le même virement lu par un CSV puis un CODA) porte « À vérifier : double probable… ». Une ligne dont l'opération a déjà été saisie à la main au livre (même jour, même sens, même montant, même communication) porte « Déjà au livre ? L'opération n° … ». Rien n'est écarté d'office : le trésorier ignore la ligne s'il s'agit du même virement.
- **Comptes bancaires** : sous chaque compte actif, « Dernier relevé lu il y a N jours » et la date de la dernière ligne. Au-delà de 30 jours, ou si aucun relevé n'a jamais été lu, le compte porte « À mettre à jour ».
- Module pur `src/domains/bank/checks.ts` (`probableTwins`, `freshness`, `FRESH_DAYS`) ; `bankView` rend `twins` et `freshness`.

## Tests

`tests/asbl-bank-checks.test.ts`, `tests/integration/asbl-bank-checks.integration.ts` (deux fichiers, livre saisi à la main, âge par compte, clubs séparés), `tests/e2e/bank.spec.ts` (compte jamais lu, lu aujourd'hui, double signalé puis ignoré, axe).
