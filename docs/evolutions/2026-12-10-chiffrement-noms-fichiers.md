# Chiffrer les noms des fichiers médicaux (chiffrement, étape 3b)

Cette page dit ce que l'étape 3b du chiffrement des données de santé a changé pour les documents sensibles.

10/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 3.2, décision d'Alex n° 2.

## Ce qui change

- Le nom du fichier déposé pour un **document sensible** (certificat, document médical)
  est chiffré en base avec `PFM_DATA_KEY`, lié à sa version. « certificat_epilepsie.pdf »
  ne se lit plus dans une sauvegarde.
- Le **titre du document** reste lisible : c'est son type (« Certificat d'aptitude »),
  comme Alex l'a décidé. Les listes, le tri et la recherche ne changent pas.
- Téléchargement, export du club et signature retrouvent le vrai nom du fichier. Le
  relevé des plus gros fichiers (statistiques du président) affiche le titre du document
  à la place, sans rien déchiffrer.
- Une règle qui devient sensible chiffre aussitôt les noms des fichiers déjà déposés.
  `npm run key:rekey` chiffre les noms déposés avant cette étape, et seulement ceux des
  documents sensibles.

## Vérification

`npm run check`, tests d'intégration : `documents` (nom chiffré en base, lu au
téléchargement, document ordinaire en clair) et `health-text-sealed` (rechiffrement des
noms d'avant, seulement pour les documents sensibles).
