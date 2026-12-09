# Rechiffrer l'existant et exiger la clé des données (chiffrement, étape 2)

Cette page dit ce que l'étape 2 du chiffrement des données de santé a changé et ce qu'Alex doit faire avant de la fusionner.

06/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md`.

## Ce qui change

- **`npm run key:rekey`** relit chaque valeur chiffrée (santé, inscriptions, consignes de
  soin, incidents, documents, donateurs, emails et notifications en file, secrets de
  webhook, liens d'inscription) et la réécrit avec `PFM_DATA_KEY` si elle a été écrite
  avec l'ancienne clé ou avec `PFM_DATA_KEY_PREVIOUS`. Par lots de 200, une transaction
  par lot, sans bloquer les lignes en cours d'usage. On peut l'arrêter et le relancer :
  ce qui est déjà à jour n'est pas touché. Une valeur illisible est comptée, jamais
  effacée.
- Le build des aperçus Vercel lance `key:check` puis `key:rekey` après les migrations.
- L'empreinte du registre national des donateurs (qui sert à repérer un donateur en
  double) dépend maintenant de la clé des données, plus de `BETTER_AUTH_SECRET`.
  `key:rekey` la recalcule.
- **Sans `PFM_DATA_KEY`, le serveur refuse de démarrer** et le build des aperçus
  s'arrête, avec un message qui dit quoi faire. Plus rien ne s'écrit dans l'ancien
  format (sauf dans les tests unitaires).
- Changer `BETTER_AUTH_SECRET` ne touche plus aux données une fois `key:check` sans
  valeur `legacy` : il ne sert plus qu'aux sessions.

## À faire par Alex, avant la fusion

Poser `PFM_DATA_KEY` dans l'environnement _Preview_ de Vercel (`npm run key:new`), et
garder la clé et son empreinte dans son gestionnaire de mots de passe. Sans elle, les
aperçus ne se construisent plus.

## Vérification

`npm run check`, tests d'intégration (dont `data-key-rekey` : ancienne clé, clé
précédente, clé courante, clé inconnue, relance sans effet).
