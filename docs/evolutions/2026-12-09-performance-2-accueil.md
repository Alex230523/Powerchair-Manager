# Vitesse de navigation, étape 2 : l'accueil et les compteurs du menu

Deuxième étape de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran ; l'accueil et le menu demandent moins à la base.

- **Compteurs du menu** : `/api/dashboard?only=todos` (mode `light` de `computeFor`, `src/domains/dashboard/service.ts`) calcule les mêmes à-faire que l'accueil sans ses chiffres, son agenda, ses échéances ni ses cartes. Sur l'accueil, le menu reprend la lecture que la page vient de faire (`peekShared`, `src/lib/shared-fetch.ts`).
- **Agenda de l'accueil** : les présents et les registres des événements affichés se lisent en deux requêtes, plus deux par événement.
- **Profils de la personne** (`ownProfiles`, `src/domains/calendar/access.ts`) : ses fiches et les enfants représentés, lus directement au lieu de tout l'annuaire ; `canRead` reçoit cet ensemble quand il parcourt plusieurs événements (accueil, semaine).

Mesure (démo) : compteurs du menu 79 → 26 requêtes (président), 44 → 20 (coach), 68 → 24 (parent) ; accueil 79 → 71, 44 → 36, 68 → 46 ; chargement complet de l'accueil 627 → 594 ms (président), 590 → 546 ms (parent).

Tests : `tests/performance-step2.test.ts` ; intégration `dashboard` (les à-faire légers égalent ceux de l'accueil).
