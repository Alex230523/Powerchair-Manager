# Refonte du design, étape 5 : le nettoyage

Dernière étape du plan de [DESIGN.md](../DESIGN.md#le-plan--cinq-étapes-une-pull-request-chacune-vers-main) (ticket #176).

## Ce qui change

- **Les quatre palettes fixes disparaissent** : plus de règles `[data-palette]` dans `globals.css`, plus d'attribut `data-palette` sur la page, plus de colonne `organization.theme_palette` (migration `0167_drop_theme_palette`). La couleur libre de l'étape 3 (`theme_accent`) les remplace depuis le 9 décembre ; chaque club y a repris la couleur de son ancienne palette (migration `0163`).
- **Le fond teinté** (`theme_tint`) reste ; la teinte « marquée » se calcule maintenant depuis la couleur du club (`--club`), ou l'encre si le club n'en a pas.
- **Page de démonstration du design** (`/fr/design`, développement seulement) : la section « Couleur du club » montre l'aperçu dans cinq couleurs prêtes à l'emploi et sans couleur, en clair et en sombre, vérifié par axe.
- **Polices** : le rapport PowerPoint (`src/domains/report/pptx.ts`) et le mail récapitulatif (`src/domains/digest/build.ts`) passent de Source Serif 4 et DM Sans à Lexend (repli Arial dans les messageries qui ne l'ont pas).
- **Couleur de l'application installée** (`public/manifest.webmanifest`) : l'encre `#16181b` au lieu de l'ancien bleu nuit.

## Fichiers

- `src/app/globals.css`, `src/app/design-home.css` (styles de la galerie).
- `src/lib/appearance.ts`, `src/domains/club/appearance.ts`, `src/domains/club/service.ts`, `src/components/club-palette.tsx`, `src/components/club-appearance.tsx`, `src/components/appearance-copy.ts`.
- `src/components/design-gallery.tsx`, `src/components/design-copy.ts`.
- `db/migrations/0167_drop_theme_palette.sql`.
- Tests : `tests/wave15-palettes.test.ts` (plus aucune règle `[data-palette]`, teinte calculée depuis la couleur du club), `tests/e2e/design.spec.ts` (axe sur la nouvelle section).

## Reste à faire

Rien pour ce plan. Les prochaines retouches de design suivent les règles de [DESIGN.md](../DESIGN.md).
