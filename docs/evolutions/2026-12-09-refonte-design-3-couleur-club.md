# Refonte du design, étape 3 : la couleur du club

Troisième étape du plan de [DESIGN.md](../DESIGN.md#le-plan--cinq-étapes-une-pull-request-chacune-vers-main) (ticket #176). Chaque club, et chaque fédération, choisit librement **une** couleur d'identité ; le reste de l'appli reste neutre.

## Ce qui change

- **Réglages > Club > Apparence** : au lieu de quatre palettes fixes, dix couleurs prêtes à l'emploi, « Aucune » et « Autre couleur » (n'importe quelle couleur). Un aperçu montre le monogramme, l'entrée de menu et le bloc de match dans cette couleur, et toute la page change en direct avant d'enregistrer. Le fond teinté (neutre, léger, marqué) est gardé.
- **Couleur peu lisible** : l'appli l'ajuste légèrement pour que le texte posé dessus reste lisible (4,5:1), et le dit sous l'aperçu. Elle ne refuse jamais une couleur.
- **Fédération** : la fédération a maintenant sa page « Club » des réglages, limitée à l'apparence, pour choisir sa couleur.
- **Où se voit la couleur** : l'entrée active du menu latéral, l'onglet actif de la barre du bas sur téléphone, la barre du navigateur sur mobile, le monogramme du club quand il n'a pas de logo, et les pages publiques (inscription, cagnotte).
- **Clubs existants** : ils gardent la couleur de leur ancienne palette (bleu nuit, bordeaux, aubergine, brun).

## Fichiers

- `db/migrations/0162_theme_accent.sql` : colonne `theme_accent` (code strict), reprise des palettes.
- `src/lib/accent.ts` : couleurs prêtes à l'emploi, contraste, ajustement, variables `--club*` et bloc de style.
- `src/lib/appearance.ts`, `src/app/[locale]/layout.tsx`, `src/components/club-palette.tsx` : pose avant le premier rendu (`data-club`, `<style nonce>`).
- `src/components/club-appearance.tsx`, `appearance-copy.ts` : le nouveau réglage, en FR, NL et EN.
- `src/domains/club/service.ts`, `src/components/settings-nav.ts`, `settings.tsx` : enregistrement, ouvert à la fédération.
- `src/components/app-shell.tsx`, `src/app/pages.css` : menu actif, barre du bas, monogramme, styles du réglage.
- Tests : `tests/design-accent.test.ts`, `tests/xss-safety.test.ts`, `tests/integration/wave15-palette.integration.ts`, `tests/e2e/palettes.spec.ts`.

## Reste à faire

Étape 4 (tableau de bord, bloc du prochain match dans la couleur du club) et étape 5 (retirer les palettes fixes et la colonne `theme_palette`).
