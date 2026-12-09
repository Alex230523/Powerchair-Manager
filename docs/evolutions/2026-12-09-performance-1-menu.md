# Vitesse de navigation, étape 1 : le menu s'efface devant l'écran

Première étape de `docs/PERFORMANCE.md` (ticket #230 ; constat, mesures et décisions). Rien ne disparaît ; le passage d'un écran à l'autre attend moins.

- **Le menu garde ses données 5 minutes** entre deux écrans (`shellAge`, `src/components/app-shell.tsx`) au lieu de 30 s (espace de travail) et 1 min (compteurs, cloche, badges, tâches). Il les relit toujours après une modification, un changement de profil et au retour sur l'onglet. Avant, un écran ouvert après une minute partageait le serveur avec ~170 requêtes SQL lues pour le menu.
- **Ses lectures passent après celles de l'écran** : `sharedFetch(url, maxAge, true)` envoie la demande en priorité basse (`src/lib/shared-fetch.ts`).
- **L'entrée cliquée montre tout de suite que l'écran arrive** : un trait animé sous l'entrée du menu, des onglets de section et de la barre du bas (`src/components/link-pending.tsx`, `useLinkStatus`), immobile si l'animation est réduite.
- **Essayé et refusé** : un `loading.tsx` pour toutes les pages. Mesuré plus lent (médiane 451 ms contre 359 ms) : React retient le nouvel écran ~300 ms après l'attente.

Mesure (build local, latences ajoutées, 28 écrans du président) : médiane 359 → 248 ms, moyenne 376 → 297 ms.

Tests : `tests/performance-step1.test.ts`.
