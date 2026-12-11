# Hub de la plateforme, étape 8 : l'argent

Huitième étape du hub (`docs/HUB-PLATEFORME.md` §3 « Argent », ticket #185). Le groupe « Argent » du menu compte maintenant trois pages : « Abonnements et factures » (déjà là), « Impayés » et « Remises et essais ». Les deux nouvelles suivent les droits de la page des factures : propriétaires et finance modifient, les autres gestionnaires lisent.

Les codes de réduction et les essais existaient déjà (clubs sans fédération, 12/11/2026). Cette étape ajoute ce qui manquait.

## Impayés (`/console/unpaid`)

- Toutes les factures de la plateforme envoyées et en retard, **regroupées par organisation**, la plus ancienne dette d'abord.
- Pour chaque facture : montant, échéance, jours de retard, rappels déjà envoyés (sur 3), jour du prochain rappel automatique (3, 10 et 20 jours après l'échéance).
- Trois totaux : jusqu'à 30 jours, de 31 à 60 jours, plus de 60 jours.
- **Relancer maintenant** et **Marquer payée** (avec la date), les mêmes gestes que sur la page des factures.
- Les cotisations des familles ne viennent **jamais** ici : elles restent au club.
- La tuile « Paiements en retard » de l'accueil mène maintenant à cette page.

## Remises et essais (`/console/discounts`)

- **Essais en cours** : les abonnements pas encore facturés qui ont une fin d'essai, avec les jours restants (ou « terminé depuis n jours »). **Changer la fin** demande une raison (5 caractères au moins), gardée au journal (`billing.trial`) et dans le journal de l'organisation. Impossible dans le passé, et impossible une fois la première facture faite (`TRIAL_INVOICED`).
- **Tarif solidaire** : un pourcentage de **10 à 100 %** (100 % = gratuit), pour une organisation, avec une **raison** et une **date de fin**. Un seul à la fois : en accorder un nouveau arrête le précédent, et les deux restent dans l'historique. **Arrêter** demande une raison. Il s'applique aux factures dont la période **commence** pendant sa durée, **après** le code de réduction : 240 € avec un code de 10 % et un tarif de 50 % donnent 108 €. La facture le dit dans son objet (« tarif solidaire 50 % : -108 € ») et garde le montant (`solidarity_cents`).
- Le club voit son tarif dans Réglages › Abonnement à la plateforme (« Tarif solidaire : -50 % sur vos factures jusqu'au … »), **jamais sa raison**, qui est une note de l'équipe.
- **Codes de réduction** : la carte quitte la page des factures pour venir ici.
- **Qui a pris les codes** : chaque utilisation, avec l'organisation, la personne et la façon (par le club, par le hub, à la demande d'adhésion). Les codes pris avant cette étape sont repris avec leur organisation, sans personne (« avant le suivi »).

## Décision d'Alex

La question ouverte du document (« pourcentage, montant fixe ou gratuité ? ») a été tranchée par Alex le 09/12/2026 : **un pourcentage, de 10 à 100 %, 100 % valant la gratuité**, avec une raison et une date de fin. Elle couvre la réduction partielle et la gratuité en une seule case, et suit le prix si la formule change.

## Fichiers

- Migration `db/migrations/0172_hub_money.sql` : `billing_discount_use`, `billing_solidarity`, `billing_invoice.solidarity_cents`.
- `src/domains/billing/hub-money.ts` (vues), `schema.ts` (commandes `trial`, `solidarity`, `solidarityStop` ; `solidarityOf`, `daysLate`, `ageBucket`, `nextReminderOn`), `service.ts` (facture, `claimDiscount` qui note qui a pris le code).
- Écrans `src/components/console/unpaid.tsx`, `discounts.tsx`, mots dans `money-copy.ts`.
- Tests : `tests/hub-money.test.ts`, `tests/integration/hub-money.integration.ts`, `tests/e2e/hub-money.spec.ts` (390 px, axe), `tests/e2e/club-independant.spec.ts` (codes sur la nouvelle page).
