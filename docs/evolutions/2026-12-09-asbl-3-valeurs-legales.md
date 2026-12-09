# Finances aux normes ASBL, étape 3 : valeurs légales datées et défraiement des volontaires (9 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181.

Migration `0165_volunteer_regime.sql` (ajouts seulement) : table `volunteer_regime` (régime d'une personne pour une année civile, forfait ou frais réels, plafond sportif) ; `expense_claim.kind` (`actual`, `flat`, `mileage`), `days`, `km`, `vehicle`, `rate` (le tarif appliqué, gardé avec la note), contrainte `expense_claim_kind_fields`. Renumérotée 0165 : 0163 et 0164 sont pris dans main (couleur du club, accueil du hub).

## Ce qui change

- **Valeurs légales** (`src/domains/legal-values/values.ts`) : un seul endroit pour les montants que fixe la loi, chacun avec sa date d'effet, sa source et un drapeau « sous réserve de confirmation ». Forfait des volontaires par jour et par an (et plafond sportif), 2 000 km en voiture, indemnité kilométrique voiture par trimestre et vélo, seuils de la très petite ASBL (comptabilité simplifiée), franchise de TVA. Une date non couverte n'a pas de valeur : PCM refuse de calculer plutôt que de reprendre un autre montant.
- **Mes notes de frais** : une note est désormais de trois sortes. Frais réels (avec ticket, comme avant), forfait de volontaire (un nombre de jours) ou kilomètres (voiture ou vélo). Pour un forfait ou des kilomètres, PCM calcule le montant au tarif légal du jour de l'activité ; la pièce devient facultative. Le formulaire ne propose que ce que permet le régime de l'année. Un bloc « Votre défraiement en … » montre le régime et, au forfait, où en sont le plafond annuel et les kilomètres en voiture.
- **Finances › Notes de frais** : un bloc « Volontaires en … » liste chaque volontaire de l'année (régime, forfait demandé sur le plafond, kilomètres en voiture), avec une alerte à 80 % et au plafond, et un formulaire pour choisir le régime d'une personne du club.
- **Payé** : un forfait ou des kilomètres sans ticket reçoivent un décompte PDF (qui, quand, combien, à quel tarif légal, validé par qui, quel lot), qui devient la pièce de l'écriture : le contrôle « chaque dépense a sa pièce » reste vrai.
- **Comptes annuels** : un bloc « À vérifier avec un comptable » compare les recettes de l'exercice au seuil de la comptabilité simplifiée et signale le sponsoring encaissé au regard de la franchise de TVA.

## Règles

- Jamais forfait et frais réels la même année civile : le formulaire ne le propose pas, le serveur refuse (`VOLUNTEER_FLAT_REGIME`, `VOLUNTEER_ACTUAL_REGIME`) et le régime ne change plus une fois des notes de l'autre sorte déposées (`REGIME_LOCKED`).
- Un plafond dépassé ferait de toute la somme une rémunération imposable : la note qui le dépasserait est refusée, pas réduite (`VOLUNTEER_CAP`, `VOLUNTEER_KM_CAP`).
- Seule la trésorerie (gestion de l'argent) choisit le régime ; le volontaire le voit.

## Tests

`tests/asbl-legal-values.test.ts` (périodes sans chevauchement, règles du défraiement, décompte, signaux), `tests/integration/asbl-volunteers.integration.ts`, `tests/e2e/volunteer-allowance.spec.ts`.
