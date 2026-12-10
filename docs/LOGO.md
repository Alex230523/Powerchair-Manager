# Logo de Parasport Manager — la référence

Décidé avec Alex le 6 décembre 2026. Ticket de suivi : #193. Le nom « Parasport Manager » vient du chantier multisport (#189) ; le renommage complet de l'appli en est l'étape 9. Le logo est posé avant, sans renommer le reste.

## La décision

Quatre pistes ont été dessinées et montrées sur une planche (symbole seul, symbole et nom, clair, sombre, une couleur, 16 / 32 / 512 px, en situation : onglet, icône d'application, en-tête de mail) :

| Piste               | Idée                                              |                      |
| ------------------- | ------------------------------------------------- | -------------------- |
| A · La roue         | Le P dont la panse est une roue, moyeu en couleur |                      |
| **B · L'élan**      | **Un anneau ouvert d'où s'échappe un point**      | **Choisie par Alex** |
| C · La tuile « P. » | Un P dans une tuile, suivi d'un point             |                      |
| D · Le fanion       | Un mât et une flamme qui dessinent un P           |                      |

L'élan se lit comme une roue, une tête ou une balle qui part : il évoque le handisport sans se limiter au fauteuil électrique ni au football, ce que demande l'ouverture à d'autres sports.

## Les règles

- **Formes** : grille de 64. Anneau de centre (30, 34), rayon 18, trait 10 à bouts ronds, ouvert entre 12° et 78°. Point de rayon 7,5, à 27 du centre, à 45°. Le dessin est centré sur (32, 32). Toutes les valeurs sont dans `docs/logo/source/generer-logo.py`.
- **Couleurs** : anneau à l'encre (`#16181B` en clair, `#ECEDEF` en sombre), point en sarcelle `#12A08C`, la couleur de la plateforme. Elle ne sert qu'au point ; dans l'appli c'est le jeton `--logo-accent`. Elle n'est **jamais** la couleur d'un club ni une couleur de statut.
- **Une seule couleur** : tout en noir, ou tout en blanc sur fond sombre. Le symbole reste lisible ainsi (fax, tampon, broderie, impression bon marché).
- **Le nom** : « Parasport » en Lexend 600, « Manager » en Lexend 400, en gris (`#575E67` / `#A2A8B0`). Converti en tracés dans les SVG, pour s'afficher pareil sans la police.
- **Petites tailles** : le symbole seul en dessous de 24 px (favicon, onglet). Pas de nom sous le symbole dans une icône d'application.
- **Ne pas** : déformer, tourner, ajouter une ombre ou un dégradé, changer l'ouverture de l'anneau, mettre le point dans la couleur d'un club.
- **Droits** : aucun emprunt aux « agitos » du mouvement paralympique, au pictogramme international du fauteuil roulant ni à l'emblème d'une fédération. Ces signes sont protégés et ne doivent jamais être ajoutés au logo. Une vérification de marque (Benelux, UE) et des noms de domaine reste à faire avant le lancement public.

## Les fichiers

| Fichier                                                                                      | Usage                                                       |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `docs/logo/symbole-clair.svg`, `symbole-sombre.svg`, `symbole-noir.svg`, `symbole-blanc.svg` | Symbole seul                                                |
| `docs/logo/parasport-manager-clair.svg`, `-sombre.svg`, `-noir.svg`, `-blanc.svg`            | Symbole et nom                                              |
| `public/icon.svg`                                                                            | Favicon ; l'anneau suit le thème clair ou sombre du système |
| `public/icon-192.png`, `icon-512.png`                                                        | Icône d'application (tuile blanche arrondie)                |
| `public/icon-maskable.svg`, `icon-maskable-512.png`                                          | Icône masquable : tout le dessin tient dans la zone sûre    |
| `public/apple-touch-icon.png`                                                                | iPhone et iPad (180 px, carré plein)                        |
| `src/components/icons.tsx` (`BrandMark`)                                                     | Symbole de la barre latérale quand le club n'a pas de logo  |
| `docs/logo/ancien-logo-pcm.svg`                                                              | L'ancien logo « PCM », gardé pour l'histoire                |

Refaire les fichiers : `pip install fonttools brotli`, puis `python3 docs/logo/source/generer-logo.py` depuis la racine. Les PNG se rendent ensuite à leur taille depuis `docs/logo/source/icone-application.svg`, `icone-apple.svg` et `public/icon-maskable.svg` (un navigateur sans tête suffit). Penser à reporter l'anneau et le point dans `logoMark` (`src/components/icons.tsx`) : `tests/logo.test.ts` vérifie qu'ils correspondent.

## Ce qui attend le renommage (étape 9 du chantier multisport)

- Fait le 10/12/2026 (`docs/evolutions/2026-12-10-multi-sport-9-nom-textes.md`) : le nom affiché dans l'appli, le manifeste (`name`, `short_name`), les titres de page et la barre latérale disent « Parasport Manager » ; l'en-tête des mails (`src/domains/communication/schema.ts`) a quitté l'orange pour l'encre neutre.
- Reste : une image du logo dans l'en-tête des mails, avec l'expéditeur et le domaine.
- `theme_color` du manifeste suit la base neutre de la refonte (#176), pas le logo.
