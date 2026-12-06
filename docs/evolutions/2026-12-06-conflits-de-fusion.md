# Moins de conflits à la fusion des PR (06/12/2026)

Outillage interne, rien ne change pour les clubs.

- **Index des nouveautés hors de Git.** `src/domains/news/entries.ts` est recréé par `scripts/changelog-index.mjs` à l'installation et avant `dev`, `build`, `lint`, `typecheck`, `test` et `test:integration`. Chaque PR n'ajoute plus que son fichier `content/changelog/…json` : deux PR qui ajoutent chacune une nouveauté ne se mettent plus en conflit.
- **Une migration, un numéro.** `tests/migrations-frozen.test.ts` refuse deux migrations qui portent le même numéro (0151 avait été pris par deux branches). La seconde à fusionner prend le numéro libre suivant, puis `npx tsx scripts/migrations-lock.ts`. Le verrou `db/migrations.lock.json` peut encore entrer en conflit sur sa dernière ligne : garder les deux côtés, ou relancer cette commande.
