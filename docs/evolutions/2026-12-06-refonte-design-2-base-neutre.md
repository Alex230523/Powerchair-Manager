# Refonte du design, étape 2 : la base neutre

Deuxième des cinq étapes de la refonte décidée avec Alex le 5 décembre 2026 (décisions et plan complet : [DESIGN.md](../DESIGN.md), suivi : ticket #176).

## Ce qui change

- **Plus de bleu nuit.** Fonds, cartes, textes, filets et bordures de champs passent aux neutres de la maquette : encre presque noire `#16181B`, gris `#575E67`, fond `#F1F3F5`, cartes blanches ; en sombre, fond `#0F1012`, cartes `#1A1B1F`, encre `#ECEDEF`.
- **Les boutons principaux sont à l'encre** (noirs en clair, presque blancs en sombre). La couleur du club arrivera à l'étape 3, réservée à l'identité (bloc du match, menu actif, monogramme).
- Les ombres et le voile des fenêtres prennent l'encre neutre au lieu du bleu.
- La palette par défaut (`night`, clé gardée en base pour ne rien migrer) s'appelle maintenant « Neutre ». Les trois autres palettes fixes (bordeaux, aubergine, brun) restent jusqu'à l'étape 5.
- La couleur de la barre du navigateur (`theme-color`) et les couleurs de l'e-mail récapitulatif suivent les neutres.

## Contrastes

Tous remesurés, tous au-dessus des seuils (4,5:1 texte, 3:1 bordures de champs) : tableau dans [DESIGN.md](../DESIGN.md). `tests/wave15-palettes.test.ts` les vérifie à chaque passage.

## Fichiers

- `src/app/globals.css` : jetons de `:root` (valeurs de repli et `light-dark()`), bloc `[data-palette="night"]`, fond teinté fort en sombre.
- `src/lib/appearance.ts`, `src/app/[locale]/layout.tsx` : `theme-color`.
- `src/components/appearance-copy.ts` : « Neutre » / « Neutraal » / « Neutral ».
- `src/domains/digest/build.ts` : couleurs de l'e-mail (les polices suivent à l'étape 5).
- Tests : `tests/wave13-design.test.ts`, `tests/integration/wave15-palette.integration.ts`.

## Limites connues

- Tant que l'étape 3 n'est pas faite, les clubs qui avaient gardé le bleu nuit voient un écran noir et blanc, sans leur couleur. L'étape 3 remplira `theme_accent` depuis l'ancienne palette (`night` → `#213C60`).
