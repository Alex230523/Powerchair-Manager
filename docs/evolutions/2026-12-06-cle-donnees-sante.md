# Une clé à part pour les données de santé (chiffrement, étape 1)

06/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md`.

## Ce qui change

- Les données sensibles (santé, documents, emails en file, secrets) se chiffrent avec
  **`PFM_DATA_KEY`**, une clé à elles, et non plus avec une clé tirée de
  `BETTER_AUTH_SECRET`, le secret des sessions.
- Chaque valeur porte l'**empreinte** de la clé qui l'a écrite :
  `pfm2.<empreinte>.<iv>.<signature>.<données>`. C'est ce qui permettra de changer de
  clé sans rien perdre (`PFM_DATA_KEY_PREVIOUS` est déjà lue).
- `npm run key:new` donne une clé et son empreinte ; `npm run key:check` dit si la clé
  posée lit la base et compte les valeurs par clé. Le build des aperçus Vercel lance ce
  contrôle après les migrations et **s'arrête** si la base contient des valeurs écrites
  avec une clé absente (sauvegarde restaurée, variable effacée).
- `PRODUCTION.md` : nouvelles variables, copie de secours chez le président seul,
  paragraphe « Fuite suspectée » corrigé.

## Ce qui ne change pas encore

- L'ancien format reste lu, et reste **écrit** tant que `PFM_DATA_KEY` n'est pas posée :
  un aperçu sans la variable continue de marcher. Le refus de démarrer sans clé arrive
  avec l'étape 2, une fois l'existant rechiffré.
- Aucune donnée existante n'est rechiffrée ici (étape 2).
- Le hachage du registre national des donateurs (`tax/service.ts`, pour retrouver un
  donateur) dépend toujours de `BETTER_AUTH_SECRET` : ce n'est pas du chiffrement, il est
  traité à l'étape 2 avec le reste.

## À faire par Alex

Poser `PFM_DATA_KEY` dans l'environnement _Preview_ de Vercel (une clé de démonstration,
`npm run key:new`), puis noter son empreinte.

## Vérification

`npm run check` (1 023 tests), tests d'intégration avec la clé posée, et sur une base de
démonstration : contrôle vert avec la bonne clé, en échec avec une autre, vert pendant
une rotation (nouvelle clé + ancienne).
