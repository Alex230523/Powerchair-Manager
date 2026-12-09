# `legal-values/` : les montants que fixe la loi, datés et sourcés

Finances aux normes ASBL, étape 3 ([docs/finances/CONFORMITE-ASBL.md](../../../docs/finances/CONFORMITE-ASBL.md)).

- `values.ts` : la table `legalValues` (clé, premier et dernier jour d'effet, valeur, source, confirmée ou non) et les fonctions pures qui la lisent : `legalValueAt`, `volunteerLimits`, `kmAmountCents`, `capLevel`, `legalSignals`.
- Unités : centimes pour l'argent, dix-millièmes d'euro pour l'indemnité kilométrique (4326 = 0,4326 €/km).
- Mettre à jour : **ajouter** une ligne par nouvelle période, avec sa source ; ne jamais modifier une période passée (une note déposée garde son tarif, mais l'historique doit rester lisible). Une valeur publiée « sous réserve » porte `confirmed: false` : l'écran le dit.
- Pas de valeur pour une date : PCM refuse le calcul (`LEGAL_VALUE_MISSING`) plutôt que de reprendre le montant d'une autre période. Chaque janvier, ajouter les montants des volontaires ; chaque trimestre, l'indemnité kilométrique.
