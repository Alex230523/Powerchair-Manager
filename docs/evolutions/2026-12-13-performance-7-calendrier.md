# Vitesse de navigation, étape 7 : le calendrier

Étape 7 de `docs/PERFORMANCE.md` (ticket #230, rouvert le 13/12 : le site en ligne reste lent). Rien ne change à l'écran.

- **Mesure** : avec une base à 20 ms par requête, comme en ligne, la durée d'un appel suit son nombre de requêtes SQL. Le calendrier en faisait 95 pour un mois de 7 événements (dix par événement), l'accueil 74, les tâches 54, les documents 45.
- **Calendrier** : les détails des événements (documents, participants, présences, programme, registre, salle, déplacement, historique) se lisent pour toute la période en une requête par sorte (`eventDetails`, `src/domains/calendar/service.ts`). Les droits restent vérifiés événement par événement. 95 → 37 requêtes ; écran 2,5 s → 1,3 s sur ce banc. Réponses identiques avant et après pour le président, un coach et un parent.

Tests : `calendar.integration.ts` (même nombre de requêtes avec 1 et 5 événements).
