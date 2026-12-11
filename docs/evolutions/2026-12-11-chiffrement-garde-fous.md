# Garde-fous permanents du chiffrement (étape 6)

Cette page dit ce que la dernière étape du chiffrement des données de santé a mis en place pour que la règle tienne dans le temps.

11/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 5, étape 6.

## Ce qui change

- **La CI vérifie qu'aucune donnée de santé ne reste en clair** : après la démo, écrite par
  les vrais chemins de l'application, `npm run key:check -- --strict` échoue s'il reste une
  valeur en clair ou à l'ancien format dans une colonne chiffrée.
- **Une requête ne peut plus filtrer ni trier une colonne chiffrée** :
  `tests/sealed-columns-sql.test.ts` lit les requêtes du code et refuse un `WHERE`, `ON`,
  `ORDER BY`, `GROUP BY` ou `DISTINCT ON` sur une colonne chiffrée (« vide ou pas » reste
  permis). Une telle requête ne trouverait jamais rien, sans erreur.
- **L'ancien format, qui dépendait du secret des sessions, n'est plus lu par
  l'application**. Seul `key:rekey`, lancé à chaque build, sait encore le convertir, au
  cas où une vieille base de production en contiendrait. Les tests unitaires sans clé
  chiffrent avec une clé jetable.

## Ce qui reste

Quand la production sera en service et que `key:check` n'y comptera plus aucune valeur
`legacy`, la fonction `legacyKey` pourra être retirée dans une petite PR.

## Vérification

`npm run check`, `tests/sealed-columns-sql.test.ts`, `tests/data-key.test.ts`, test
d'intégration `data-key-rekey`, et `key:check -- --strict` sur une base neuve après
`demo:seed` (62 valeurs chiffrées, aucune en clair).
