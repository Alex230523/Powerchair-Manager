# Refonte du design, étape 2 bis : une seule échelle de tailles de texte

Demandée par Alex le 6 décembre 2026 : des tailles qui se répondent d'un écran à l'autre, et un menu déroulant du profil moins imposant. Décision et échelle complète : [DESIGN.md](../DESIGN.md#échelle-typographique-étape-2-bis-6-décembre-2026), suivi : ticket #176.

## Ce qui change

- **Champs** : tout ce qu'on tape ou choisit s'écrit en 14 px normal. Avant, un champ héritait de son étiquette (13 px demi-gras) et un menu déroulant restait à 13 px normal : deux champs voisins n'avaient pas la même écriture.
- **Étiquettes de champ** : 13 px en 500 au lieu de 600, plus légères au-dessus du champ.
- **Boutons** : une seule taille, 13 px. Ceux des listes (joueurs, lignes de tableau) descendaient à 12 px. Seuls les petits boutons voulus (`.button.sm`) restent à 12 px.
- **Titres** : titre de page 26 px au lieu de 30, grands titres de bloc 20 px au lieu de 22. Le reste de l'échelle (12, 13, 14, 16, 18) ne bouge pas.
- **Menu du profil** : lignes de 40 px collées, « Langue », « Thème » et « Taille du texte » à la même taille que les autres liens et sur une ligne, la case « Contraste renforcé » à côté de son texte, le choix du profil en 13 px sans déborder sur sa flèche.

## Ce qui ne change pas

Le texte courant (14 px), le réglage « Taille du texte » qui agrandit toute l'échelle, et les cibles de 44 px des boutons et des champs, gardées pour les personnes qui visent difficilement.

## Fichiers

- `src/app/globals.css` : jetons `--text-xl` et `--text-2xl`, règles des champs, des étiquettes, des boutons de liste et du menu du profil.
- `tests/wave13-design.test.ts` : l'échelle exacte, les champs à 14 px normal, aucun bouton de liste sous 13 px.
- `docs/DESIGN.md` : section « Échelle typographique ».
