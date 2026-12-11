# Finances aux normes ASBL, étape 7 bis : la part de l'équipe pour ses entraîneurs (11 décembre 2026)

Demande d'Alex du 11/12/2026. Référence : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md), ticket #181.

## Ce qui change

- **Fiche d'une équipe › Vue d'ensemble** : carte « Ventes groupées de l'équipe » pour ses entraîneurs (et les lecteurs de l'argent). Pour chaque vente où l'équipe a reçu du stock : confiées, rendues, versé, reste à verser, et les retours notés. Lecture seule ; la trésorerie continue de noter les retours dans Finances › Ventes groupées.
- Rien des autres équipes, ni coût, ni bénéfice, ni remarque, ni auteur d'un retour. Double authentification requise. Une équipe sans part n'affiche rien.
- `GET /api/finance/group-sales?team=<id>` (`teamSalesView`), même route que l'écran de la trésorerie. Pas de migration.

## Tests

`tests/integration/asbl-group-sales.integration.ts` (entraîneur de l'équipe, d'une autre équipe, autre club, champs cachés) et `tests/e2e/group-sales.spec.ts` (carte sur la fiche de l'équipe, sans bouton, axe).
