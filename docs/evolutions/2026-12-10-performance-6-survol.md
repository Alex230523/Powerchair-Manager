# Vitesse de navigation, étape 6 : l'écran se lit dès le survol

Étape 6 de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran, sauf qu'il arrive plus tôt.

- **Menu, onglets de section et barre du bas** : quand la souris reste 60 ms sur une entrée, qu'un doigt la touche ou que le clavier l'atteint, la page est préchargée et les lectures de données de l'écran partent tout de suite (`IntentLink`, `src/components/intent-link.tsx`).
- **Ce que l'écran lit** est appris à sa visite précédente dans l'onglet (adresses seulement, `warmScreen` dans `src/lib/shared-fetch.ts`). Une réponse anticipée sert une fois, dans les 4 secondes ; toute modification et tout changement de profil les effacent ; la déconnexion oublie ce qui a été appris.

Mesure (démo, président, 27 écrans du menu) : médiane 150 ms sans survol, 43 ms avec un survol de 100 ms, 21 ms avec 250 ms. Pas de gain à la première visite d'un écran, ni sur téléphone, ni sur Présences.

Tests : `tests/performance-step6.test.ts`.
