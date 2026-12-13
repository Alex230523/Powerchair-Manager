# Vitesse : le site mesure ses lectures en ligne

Ticket #230 (`docs/PERFORMANCE.md`, §« Mesurer en ligne »). L'aperçu est protégé et la base hors d'atteinte d'un poste : le site mesure donc lui-même ce que coûtent ses lectures, là où il tourne.

- **Chaque lecture de l'API** compte ses requêtes SQL et le temps passé à attendre la base, puis laisse une ligne dans `request_timing` (migration 0185) une fois la réponse partie : adresse sans identifiant, durées, nombre de requêtes, démarrage à froid, région. Rien de personnel ; 7 jours gardés.
- **Hub › Erreurs et mails › Vitesse** : « Mesurer maintenant » montre la région du serveur, la base (regroupeur de connexions ou non), le temps d'une requête et d'une nouvelle connexion, et les lectures des dernières 24 heures adresse par adresse.

Fichiers : `src/lib/request-timing.ts`, `src/lib/http.ts`, `src/lib/db.ts`, `src/domains/console/speed.ts`, `src/components/console/speed.tsx`. Tests : `tests/performance-online.test.ts`, `hub-technical.spec.ts`.
