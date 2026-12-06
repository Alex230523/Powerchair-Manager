# Moins de conflits, suite : sommaire des docs et empreintes des migrations

Outillage interne, rien ne change pour les clubs. Suite de `2026-12-06-conflits-de-fusion.md`.

- **Sommaire des docs.** `docs/README.md` ne liste plus chaque document ni chaque évolution : chaque PR y ajoutait sa ligne au même endroit, et la suivante à fusionner était en conflit. Il garde ce qui ne bouge pas (documents de départ, lots) et renvoie aux dossiers. Chaque document commence par « # Titre » (`tests/docs-index.test.ts`), et `npm run docs:list` affiche la liste avec les titres.
- **Empreintes des migrations.** `db/migrations.lock.json` devient un fichier par migration, `db/checksums/<migration>.sql.sha256`. La commande ne change pas : `npx tsx scripts/migrations-lock.ts`. Deux PR qui ajoutent chacune une migration n'écrivent plus le même fichier.
- **Pour une PR ouverte avant ce changement** : à la mise à jour sur main, garder la version de main de `docs/README.md` (le document reste dans son dossier), supprimer `db/migrations.lock.json` puis relancer `npx tsx scripts/migrations-lock.ts`.
