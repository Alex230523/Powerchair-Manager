# « Qui a consulté mon dossier » (chiffrement, étape 4b)

Cette page dit ce que l'étape 4b du chiffrement des données de santé a ajouté pour les joueurs et leurs représentants.

11/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 4.7 (droit d'accès RGPD, article 15).

## Ce qui change

- Réglages › Mes données montre une carte « Qui a consulté mon dossier » :
  - au **joueur majeur**, les lectures de sa santé ;
  - au **représentant légal**, les lectures du dossier de la personne qu'il représente,
    avec les mêmes règles que la fiche (un représentant vérifié tant que la personne est
    mineure, une aide déléguée jusqu'à sa date de fin).
- Chaque ligne dit qui a lu, quoi (fiche santé, besoins d'accompagnement, document
  médical, export…), quand et dans quel club. Une lecture par l'équipe de la plateforme
  est signalée comme telle (par exemple « santé masquée pendant un accès de support »).
- Les propres lectures de la personne n'y figurent pas. La donnée elle-même n'y est
  jamais.
- Un mineur ne voit pas la carte ; devenu majeur, il voit son propre historique, et son
  représentant ne le voit plus.
- Le fichier « Mes données » contient la même liste (`healthAccess`).
- Nouvelle adresse : `GET /api/privacy/mine/health`, pour la personne connectée seulement.

## Vérification

`npm run check`, test d'intégration `health-access-mine` (joueur majeur, représentant
légal, mineur, passage à la majorité, équipe de la plateforme, propres lectures exclues).
