# Production : un interrupteur et un build sans démo

Ticket #271. Alex : « Vercel n'arrive pas à déployer ».

## Ce qui a été trouvé (12/12/2026)

- Aucun build ne casse : `main` est vert (CI complète) et tous les aperçus récents se déploient.
- Chaque fusion sur `main` finit « Canceled by Ignored Build Step » : la production était volontairement sautée par `vercel.json`.
- L'adresse de production sert un ancien déploiement sans base : pages de données en 503, `/api/health` = `unavailable`. C'est ce qui donne l'impression d'un déploiement cassé.
- `scripts/vercel-build.mjs` refusait tout environnement autre qu'un aperçu : retirer `ignoreCommand` n'aurait donné qu'un build en échec.

## Ce qui change

- `vercel.json` ne saute plus la production quand la variable Production `PFM_PRODUCTION_READY` vaut `oui`. Rien ne change tant qu'elle n'est pas posée.
- `scripts/vercel-build.mjs` sait construire la production : variables obligatoires nommées toutes d'un coup (`DATABASE_URL`, `BETTER_AUTH_URL` en `https://`, `BETTER_AUTH_SECRET`, `PFM_DATA_KEY`, `CRON_SECRET` de 32 caractères au moins), variables de démo refusées, arrêt si la base contient une organisation de démo (base d'aperçu reliée par erreur), puis migrations, `key:check`, `key:rekey` et `next build`. Jamais le club de démo.
- Le second verrou dans le script couvre un *Redeploy* lancé à la main depuis Vercel sans l'interrupteur.
- `docs/PRODUCTION.md` § 2 (étape 4) et `docs/APERCUS-VERCEL.md` décrivent l'interrupteur.

## Vérifié

- Build de production complet sur une base neuve (184 migrations, clé, `next build`) : réussi, aucune organisation créée.
- Même build sur une base qui contient une organisation de démo : arrêté avec le message.
- Sans l'interrupteur, sans variable, ou avec `PFM_DEMO_PASSWORD` : arrêté avec le bon message.

## Reste à faire par Alex

Créer la base Neon de production, poser les variables Production, créer le premier président, puis poser `PFM_PRODUCTION_READY=oui` et relancer le déploiement (`docs/PRODUCTION.md` § 2). Avant : trancher la question de l'usage commercial sur l'offre Hobby (§ 1).
