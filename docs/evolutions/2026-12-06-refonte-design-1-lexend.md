# Refonte du design, étape 1 : la police Lexend

Première des cinq étapes de la refonte décidée avec Alex le 5 décembre 2026 (décisions et plan complet : [DESIGN.md](../DESIGN.md)).

## Ce qui change

- **Une seule police, Lexend**, pour les titres, les chiffres et le texte. Elle remplace DM Sans (texte) et Source Serif 4 (titres). Lexend a été choisie par Alex parmi quatre polices essayées sur la maquette du tableau de bord, pour sa lisibilité.
- **Plus rien au-dessus du demi-gras (600).** Les graisses 650, 700, 750 et 800 de `globals.css` passent à 600, et `strong` / `b` aussi. Seules les graisses 400, 500 et 600 sont chargées : un gras demandé au navigateur serait fabriqué par lui, plus épais et flou.
- Les jetons `--font-ui` et `--font-display` pointent tous deux sur Lexend. `--font-display` reste un jeton à part pour pouvoir changer les titres seuls plus tard.

## Fichiers

- `src/app/fonts.ts` : Lexend 400, 500, 600 en fichiers locaux (sous-ensemble latin de Fontsource 5.3.0, licence `src/app/fonts/OFL-lexend.txt`). Aucun appel à Google, à l'exécution comme à la construction.
- `src/app/fonts/` : fichiers DM Sans et Source Serif 4 retirés.
- `src/app/globals.css` : jetons de police, graisses ramenées à 600, règle `strong, b`.
- Tests : `tests/wave13-design.test.ts` (Lexend partout, aucune graisse au-dessus de 600) et `tests/e2e/new-pages.spec.ts` (titres et texte dans la même police servie par le site).

## Limites connues

- Lexend est un peu plus large que DM Sans : des libellés longs (surtout en néerlandais) peuvent passer sur deux lignes. Les tests de débordement à 320, 390, 1024 et 1440 px restent en place.
- Les écarts de graisse qui distinguaient deux niveaux (600 contre 700) se confondent : la hiérarchie repose sur la taille. À revoir écran par écran à l'étape 4.
- Le rapport PowerPoint (`src/domains/report/pptx.ts`) et l'e-mail récapitulatif (`src/domains/digest/build.ts`) nomment encore DM Sans et Source Serif 4 : prévu à l'étape 5.
