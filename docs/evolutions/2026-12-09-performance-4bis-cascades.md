# Vitesse de navigation, étape 4 bis : les écrans en cascade

Étape 4 bis de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran.

- **Statistiques** : le menu et l'accueil mènent directement à `/statistics/club` au lieu de `/statistics`, qui ne faisait que rediriger (`landing`, `src/components/menu.ts`). Un aller-retour de moins avant que les graphiques se lisent. L'entrée reste surlignée sur tous les onglets ; l'ancienne adresse redirige toujours.
- **Réglages** : quand le menu sait déjà que le profil est celui d'un club, l'espace de travail, les personnes et la gouvernance se lisent ensemble au lieu de l'un après l'autre (`readSettings`, `src/components/settings.tsx`). L'espace de travail complet décide toujours.

Mesure (démo, président, médiane de 3 passages) : Statistiques 569 → 211 ms, Réglages 384 → 153 ms ; médiane des 28 écrans du menu 248 ms (après l'étape 1) → 159 ms (après les étapes 2 à 5 et 4 bis).

Tests : `tests/performance-step4b.test.ts` ; bout en bout `statistics-club`, `settings`, `menu-settings`.
