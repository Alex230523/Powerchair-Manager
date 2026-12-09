# Vitesse de navigation, étape 4 : l'écran Présences

Quatrième étape de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran ; Présences demande moins à la base.

- **Toute la période d'un coup** : registres, invitations et journaux (100 dernières lignes par séance, comme avant) se lisent en trois requêtes pour toutes les séances affichées, au lieu de trois par séance (`attendanceView`, `src/domains/attendance/service.ts`).
- **Candidats groupés** : `audiences` (`src/domains/calendar/access.ts`) lit en une requête les joueurs concernés par toutes les séances que la personne gère ; même règle que `audience`, vérifié par un test d'intégration.
- **Droits relus une seule fois** : les contrôles répétés par séance et par joueur passent par `sameReadsOnce` (étape 3), le temps de cette lecture qui n'écrit rien.

Mesure (démo, président, une saison) : `/api/attendance` 104 → 34 requêtes, 354 → 210 ms.

Tests : intégration `attendance` (candidats groupés = candidats un par un, rien d'un autre club), `coach-attendance`, `wave17-attendance`, `calendar`.
