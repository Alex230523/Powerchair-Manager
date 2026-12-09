# Design de Powerchair Manager — la référence

Ce document fixe le design décidé avec Alex le 5 décembre 2026 et le plan pour l'appliquer. **Toute session qui touche à l'interface le lit d'abord**, et le met à jour quand une étape avance ou qu'une décision change.

Maquettes (privées, ouvertes par Alex) :

- Planche des styles et version finale : <https://claude.ai/artifact/EUYAwpoL6kiRbvEwRRxeRZ> (artboards « Version finale · orange » et « Version finale · bleu »).
- Plan détaillé, avec les points à trancher : <https://claude.ai/artifact/MKEpExtTmhUfjQdvooGiEZ>.

Ce document reprend tout ce qu'elles contiennent d'utile : il suffit à lui seul pour continuer.

## Pourquoi une refonte

L'appli doit pouvoir servir **tous les clubs et fédérations de Powerchair Football**, pas seulement les Tigerstorms. Le design doit donc être neutre et prendre l'identité de chaque club par **une seule couleur**, choisie par le club. Il doit aussi rester très lisible : joueurs en fauteuil, parents, coachs, arbitres, fédération (WCAG 2.2 AA au minimum).

## Décisions

| Sujet                                       | Décision                                                                                                                                                                          |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mise en page                                | Celle du style « A » : menu à gauche, bloc du prochain match en grand, rangée de chiffres, « À venir » et résultats en bas.                                                       |
| Police                                      | **Lexend** partout (titres, chiffres, texte). Graisses chargées : 400, 500, 600. **Jamais plus gras que 600** : l'ancien gras 700 était « un poil trop gras ».                    |
| Base                                        | Neutre : encre presque noire, gris, blanc, fond gris très clair. Pas de bleu nuit, pas de teinte « Tigerstorms ».                                                                 |
| Couleur du club                             | **Une seule**, choisie par le club dans ses réglages (pas une liste fermée). Les Tigerstorms prennent l'orange (`#E8631A`).                                                       |
| Rôle de la couleur du club                  | L'identité seulement : bloc du prochain match, entrée active du menu, monogramme du club. Les **boutons principaux sont à l'encre**, pas dans la couleur du club.                 |
| Lisibilité sur la couleur                   | Le texte posé sur la couleur du club passe **tout seul en noir ou en blanc**, selon le meilleur contraste (calculé sur les deux bouts du dégradé).                                |
| Formes gardées                              | Dégradés (de la couleur du club vers une version plus sombre d'elle-même), cartes arrondies avec ombre douce, pastilles colorées de statut, icônes. Alex a demandé de les garder. |
| Icônes                                      | Toujours avec un mot à côté dans le menu (accessibilité).                                                                                                                         |
| Caractère                                   | Réponses à un match en petits carrés remplis (7 sur 9), forme de l'équipe en lettres V / N / D, gros chiffres en demi-gras.                                                       |
| Thèmes                                      | Clair et sombre restent, comme aujourd'hui (`light-dark()`).                                                                                                                      |
| Couleurs de statut, d'équipe, de graphiques | Inchangées : elles ne suivent jamais la couleur du club.                                                                                                                          |
| Logo                                        | Symbole « L'élan » de Parasport Manager (anneau ouvert et point sarcelle `#12A08C`), choisi par Alex le 6 décembre 2026. Règles et fichiers : [LOGO.md](LOGO.md), ticket #193.    |

Valeurs de la maquette, reprises dans les jetons de `globals.css` à l'étape 2 :

| Jeton                         | Clair     | Sombre    |
| ----------------------------- | --------- | --------- |
| Fond                          | `#F1F3F5` | `#0F1012` |
| Surface (cartes)              | `#FFFFFF` | `#1A1B1F` |
| Encre (texte)                 | `#16181B` | `#ECEDEF` |
| Gris (texte secondaire)       | `#575E67` | `#A2A8B0` |
| Filets                        | `#E2E5E9` | `#2D3035` |
| Fond doux (pastilles neutres) | `#EDEFF2` | `#2A2C31` |

Contrastes remesurés à l'étape 2 (seuils : 4,5:1 pour le texte, 3:1 pour les bordures de champs) :

| Paire                                 | Clair  | Sombre |
| ------------------------------------- | ------ | ------ |
| Gris sur fond                         | 5,9:1  | 7,9:1  |
| Gris sur fond doux                    | 5,7:1  | 5,8:1  |
| Texte du bouton principal sur l'encre | 17,8:1 | 15,2:1 |
| Bordure de champ sur surface          | 3,7:1  | 3,5:1  |

Le reste des jetons de l'étape 2 : survol du bouton principal `#33373D` / `#D2D5D9`, texte courant `#24272C` / `#E4E6E9`, fond doux secondaire `#F6F7F8` / `#202226`, filet appuyé `#D0D4D9` / `#3A3E44`, bordure de champ `#80868E` / `#6B717A`, ombres à l'encre `rgb(22 24 27 / x)`. La palette `night` (clé gardée en base) devient « Neutre » ; les trois autres palettes fixes restent jusqu'à l'étape 5.

## Le plan : cinq étapes, une pull request chacune, vers `main`

Chaque étape laisse l'appli utilisable, passe `npm run check`, les tests d'intégration et les tests de bout en bout (axe compris), et part de `main` une fois la précédente fusionnée.

| Étape                    | Contenu                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | État                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1. Police Lexend         | `src/app/fonts.ts` (Lexend 400/500/600, Fontsource, OFL), `--font-ui` et `--font-display` sur Lexend, aucune graisse au-dessus de 600 dans `globals.css`, `strong` et `b` à 600.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | Fait (PR #177)                                        |
| 2. Base neutre           | Remplacer le bleu nuit des fonds, bordures et textes par les neutres ci-dessus, en clair et en sombre. Boutons principaux à l'encre. Remesurer les contrastes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Fait (PR #191)                                        |
| 2 bis. Échelle de texte  | Une seule échelle de tailles (voir « Échelle typographique »), champs à la taille du texte, boutons à une seule taille, menu du profil resserré. Demandée par Alex le 6 décembre 2026.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | Fait (PR #199)                                        |
| 3. Couleur du club libre | Migration : colonne `organization.theme_accent` (code couleur strict), remplie depuis la palette actuelle de chaque club (`night` `#213c60`, `bordeaux` `#592b41`, `aubergine` `#40345e`, `brown` `#4d3828`) pour que personne ne change sans le vouloir. Le serveur calcule l'encre posée dessus, la version sombre (dégradé) et la version pâle (fonds), et les pose dès le premier affichage. Réglages : sélecteur de couleur, couleurs prêtes à l'emploi, aperçu en direct. Pages publiques (inscription, cagnotte) : la couleur du club qui les publie. La fédération a aussi sa couleur ; le fond teinté (`theme_tint`) est gardé ; une couleur peu lisible est ajustée, jamais refusée. | Fait (PR #214)                                        |
| 4. Tableau de bord       | `src/components/home.tsx`, `home-focus.tsx` selon la maquette : bloc du prochain match en dégradé avec les réponses en carrés, « À faire » avec icônes et pastilles, rangée de chiffres, « À venir », forme V / N / D. Chaque profil garde ses blocs.                                                                                                                                                                                                                                                                                                                                                                                                                                          | **En cours** (branche `claude/project-thread-tdk8kb`) |
| 5. Nettoyage             | Retirer les 4 palettes fixes (`[data-palette]`, `club-palette.tsx`), mettre à jour la page de démonstration du design (`design-gallery.tsx`), `theme-color`, les polices du rapport PowerPoint (`src/domains/report/pptx.ts`) et de l'e-mail récapitulatif (`src/domains/digest/build.ts`), les tests de design.                                                                                                                                                                                                                                                                                                                                                                               | À faire                                               |

## Échelle typographique (étape 2 bis, 6 décembre 2026)

Alex a trouvé les tailles incohérentes et le menu déroulant du profil « imposant ». Relevé avant correction (pages Accueil, Joueurs, Calendrier, Finances, Réglages, Équipes) : sept tailles de texte, mais des champs écrits à 13 px demi-gras (ils héritaient de leur étiquette), d'autres à 13 px normal, le choix du profil à 14 px gras, des boutons à 12 px dans les listes et à 13 px ailleurs, et des lignes de menu de 48 px qui se cassaient (« Langue » sous son icône, « Taille du text » coupé, case « Contraste renforcé » au-dessus de son texte).

L'échelle, la seule autorisée (`--text-*` dans `globals.css`, vérifiée par `tests/wave13-design.test.ts`) :

| Jeton         | Taille | Usage                                                                                                         |
| ------------- | ------ | ------------------------------------------------------------------------------------------------------------- |
| `--text-xs`   | 12 px  | Petites étiquettes : groupes du menu, en-têtes de tableau, pastilles, surtitre, petits boutons (`.button.sm`) |
| `--text-sm`   | 13 px  | Texte secondaire, aides, étiquettes de champ (500), boutons (600), onglets                                    |
| `--text-base` | 14 px  | Texte courant, liens du menu, **contenu des champs (400)**, cellules de tableau                               |
| `--text-md`   | 16 px  | Titres de carte (`h3`)                                                                                        |
| `--text-lg`   | 18 px  | Titres de section (`h2`)                                                                                      |
| `--text-xl`   | 20 px  | Grands titres de bloc (était 22 px)                                                                           |
| `--text-2xl`  | 26 px  | Titre de page (`h1`) et grands chiffres (était 30 px)                                                         |

Ce qui ne change pas, exprès : la taille du texte courant (14 px, Lexend est large et se lit bien à cette taille), le réglage « Taille du texte » (Normal, Grand, Très grand) qui agrandit toute l'échelle, et **les cibles de 44 px** (`--control-height`) des boutons et des champs : beaucoup de joueurs et de parents pilotent avec une main peu précise. Le menu du profil passe à des lignes de 40 px sans espace entre elles.

## Décisions complémentaires (Alex, 6 décembre 2026)

- **Couleur peu lisible** : quand ni le noir ni le blanc n'atteignent 4,5:1 sur la couleur choisie, l'appli **ajuste légèrement la couleur** (plus sombre ou plus claire) jusqu'à 4,5:1, et le dit dans l'aperçu des réglages. Elle ne refuse pas la couleur.
- **Fédération** : la fédération **choisit aussi sa couleur**, comme un club. Un club garde la sienne quand on le voit depuis la fédération.
- **Fond teinté** (`theme_tint` : neutre, léger, fort) : **gardé**, appliqué à la couleur du club ou de la fédération.

## Couleur du club (étape 3, 9 décembre 2026)

- **Stockage** : `organization.theme_accent`, un code `#rrggbb` en minuscules ou rien (contrainte `CHECK` en base, même motif dans le schéma Zod). Les clubs existants reprennent la couleur de leur ancienne palette (migration `0163`). `theme_palette` reste en base jusqu'à l'étape 5, mais n'est plus appliquée.
- **Calcul** (`src/lib/accent.ts`, sans dépendance) : depuis la couleur choisie, `--club` (couleur), `--club-deep` (bas du dégradé, 80 %), `--on-club` (blanc ou encre, le plus lisible), `--club-soft` (fond pâle, clair et sombre) et `--club-ink` (la couleur comme texte sur le fond de la page, clair et sombre). Si ni le blanc ni l'encre n'atteignent 4,5:1 sur les deux bouts du dégradé, la couleur est foncée (texte blanc) ou éclaircie (texte encre) par petits pas, le plus petit écart gagne. L'orange `#e8631a` devient ainsi `#bd5115`.
- **Affichage** : le serveur pose `data-club` sur `<html>` et un bloc `<style nonce>` construit uniquement à partir de ces codes recalculés, avant le premier rendu ; la barre du navigateur (`theme-color`) prend la couleur. Les pages publiques (inscription, cagnotte) prennent la couleur du club qui les publie. Sans couleur choisie, `--club` retombe sur l'encre neutre.
- **Où elle apparaît aujourd'hui** : l'entrée active du menu latéral (dégradé), l'onglet actif de la barre du bas sur téléphone (fond pâle, texte `--club-ink`), le monogramme du club quand il n'a pas de logo. Le bloc du prochain match la prendra à l'étape 4. Les boutons restent à l'encre.
- **Réglages > Club > Apparence** : dix couleurs prêtes à l'emploi, « Aucune », « Autre couleur » (sélecteur du navigateur), aperçu en direct (monogramme, menu, bloc de match) et message quand la couleur a été ajustée. Ouvert au président du club et à qui gère les mandats ; dans une fédération, à l'administrateur de la fédération.

## Tableau de bord (étape 4, 9 décembre 2026)

- **Prochain match** en tête, dans la couleur du club (dégradé `--club` → `--club-deep`, texte `--on-club`) : type et compétition, date, les deux équipes (à domicile d'abord), un carré par personne invitée (plein quand elle a répondu, jusqu'à 24 carrés), « x sur y ont répondu · n présents », domicile ou extérieur, lieu. Le match est cherché parmi les événements de l'agenda, qui appliquent déjà les règles de lecture du calendrier : personne ne voit un match qu'il ne pourrait pas ouvrir. Données : `nextMatch` du tableau de bord (`src/domains/dashboard/service.ts`, `matchBlock`).
- **À faire** à côté du match (lignes avec icône et pastille de couleur), sous lui sur téléphone ; sans match, « À faire » garde toute la largeur.
- **Chiffres clés** sur toute la largeur, quatre par rangée.
- **Prochains événements** à gauche ; à droite la **forme** de l'équipe (8 derniers matchs joués, du plus ancien au plus récent, V / N / D sur fond vert, gris, rouge, avec une phrase lue par les lecteurs d'écran pour chacun) puis la situation financière. L'équipe est celle du prochain match, sinon celle choisie en haut de page. Données : `form`.
- Fédération : rien ne change (ni `nextMatch` ni `form`).

## Points encore ouverts

- **Sécurité** : réglé à l'étape 3 (bloc `<style nonce>` construit par `accentCss` depuis un code vérifié à l'enregistrement, en base et à la lecture ; `tests/xss-safety.test.ts`).
- **Néerlandais** : Lexend est plus large que DM Sans ; les mots longs peuvent passer sur deux lignes. À vérifier écran par écran.

## Règles pour la suite

- Aucune graisse au-dessus de 600 ; aucun `font-weight: bold`. Le test `tests/wave13-design.test.ts` le vérifie.
- Pas de nouvelle taille de texte en dur : les sept jetons `--text-*` (seules exceptions existantes : le titre de la page d’accueil publique en `clamp()` et le code en `em`) ; un champ écrit à `--text-base` en 400, une étiquette à `--text-sm` en 500 ; un bouton ne descend sous 13 px que s'il est `.button.sm`.
- La couleur du club ne porte jamais de texte sans l'encre calculée pour elle, et ne remplace jamais une couleur de statut.
- Couleurs uniquement par les variables de `globals.css` (règle de `CONTRIBUTING.md`).
- Polices servies par le site, jamais par Google.
- Une étape terminée : mettre à jour la colonne « État » ci-dessus, et ajouter l'entrée de `docs/evolutions/` et de `content/changelog/`.
