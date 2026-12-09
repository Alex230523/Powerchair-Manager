# Refonte du design, étape 4 : le tableau de bord

Quatrième étape du plan de [DESIGN.md](../DESIGN.md#tableau-de-bord-étape-4-9-décembre-2026) (ticket #176), d'après la maquette retenue par Alex (planche « Direction retenue », version finale orange).

## Ce qui change

- **Prochain match** en tête de l'accueil, dans la couleur du club : type de match, date, les deux équipes, un carré par personne invitée (plein si elle a répondu), le nombre de réponses et de présents, domicile ou extérieur, lieu. Un clic ouvre l'événement.
- **À faire** à côté du match (sous lui sur téléphone).
- **Chiffres clés** sur une rangée de quatre, sur toute la largeur.
- **Forme** de l'équipe à côté des prochains événements : les 8 derniers matchs joués en carrés V / N / D (W / G / V en néerlandais, W / D / L en anglais) et le dernier score.
- Les blocs propres à chaque profil (parent, coach, fédération) ne changent pas.

## Fichiers

- `src/domains/dashboard/service.ts`, `summary.ts` : `nextMatch` et `form` (club seulement ; le match vient de l'agenda, donc des règles de lecture du calendrier).
- `src/components/home-match.tsx`, `home-match-copy.ts` : le bloc du match et la carte « Forme », en FR, NL et EN.
- `src/components/home.tsx` : nouvel ordre de l'accueil.
- `src/app/pages.css` : styles du bloc du match, de la rangée de chiffres et de la forme.
- Tests : `tests/integration/design-home.integration.ts`, `tests/design-home.test.ts`, `tests/e2e/palettes.spec.ts` (le bloc du match vérifié par axe dans quatre couleurs, clair et sombre).

## Reste à faire

Étape 5 : retirer les palettes fixes et la colonne `theme_palette`, mettre à jour la page de démonstration du design et les polices du PowerPoint et de l'e-mail récapitulatif.
