# Aide intégrée, étape 2 : les infobulles aux endroits importants

- 23 infobulles « (i) » nouvelles, en français, néerlandais et anglais (`src/components/help-tips-copy.ts`), posées sur 11 des 12 endroits du plan : paiement par virement, cotisations, finances, comptes annuels et attestations fiscales, droits et rôles, documents, licences, présences, bord de terrain et arbitrage, inscriptions, équipes, création du compte. La liste est dans `docs/AIDE.md`.
- `PageHeader` et `Field` acceptent `tip` : le « (i) » se place à côté du titre ou du libellé, jamais dedans. Classe `.with-tip` pour les autres cas.
- `tests/icon-buttons.test.ts` : aucun bouton à icône seule sans nom. `tests/aide-visites.test.ts` : aucune infobulle écrite mais posée nulle part.
- Pas de migration. Les réglages (modules, saison) et la feuille de match suivront, après les PR ouvertes sur ces écrans.
