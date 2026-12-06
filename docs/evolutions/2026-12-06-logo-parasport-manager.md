# Logo Parasport Manager (piste B « L'élan »)

Première étape du ticket #193. Décision et règles : [LOGO.md](../LOGO.md).

## Ce qui change

- **Nouveau symbole** : un anneau ouvert d'où s'échappe un point sarcelle, choisi par Alex le 6 décembre 2026 parmi quatre pistes. Il remplace le « PCM » noir et orange.
- **Favicon** (`public/icon.svg`) : l'anneau passe en clair quand le système est en thème sombre.
- **Icônes d'application** (192, 512, masquable, Apple) refaites depuis le même dessin.
- **Barre latérale** : `BrandMark` montre le nouveau symbole quand le club n'a pas de logo (l'anneau suit la couleur du texte). `BrandLogo` et `logoPaths` (l'ancien wordmark, plus utilisé) sont retirés.
- **`--logo-accent`** passe de l'orange au sarcelle `#12A08C` : il n'y a plus d'orange dans `globals.css`.
- **Fichiers du logo** dans `docs/logo/` (symbole et nom, clair, sombre, noir, blanc) et leur script (`docs/logo/source/generer-logo.py`). L'ancien logo est gardé sous `docs/logo/ancien-logo-pcm.svg`.

## Fichiers

`public/icon.svg`, `icon-maskable.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `src/components/icons.tsx`, `src/app/globals.css`, `docs/LOGO.md`, `docs/logo/`, tests `tests/logo.test.ts` et `tests/wave13-design.test.ts`.

## Limites connues

- Le nom affiché reste « Powerchair Manager » jusqu'à l'étape 9 du chantier multisport (#189).
- L'en-tête des mails garde l'orange de l'ancien logo : il prendra le logo avec le nom au renommage.
