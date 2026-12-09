# Vitesse de navigation, étape 3 : la cloche

Troisième étape de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran ; la cloche demande moins à la base.

- **Droits relus une seule fois** : la cloche vérifie que chaque notification désigne encore quelque chose que la personne peut voir. Ces vérifications relisaient les mêmes droits pour chaque notification. `sameReadsOnce` (`src/lib/sql.ts`) rend, pendant cette vérification seulement, le résultat déjà obtenu pour une lecture identique. Les écritures passent toujours ; rien n'est gardé après l'appel.
- Appliqué dans `visible()` (`src/domains/notifications/service.ts`).

Mesure (démo) : `/api/notifications?brief=1` 67 → 23 requêtes (président), 30 → 19 (coach), 71 → 30 (parent).

Tests : `tests/performance-step3.test.ts` ; intégration `notifications`.
