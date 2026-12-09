# Vitesse de navigation, étape 5 : les index

Cinquième étape de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran ni dans les données.

- Migration `0174_navigation_indexes.sql` : sept index sur des colonnes lues à chaque demande (espace de travail, profils de la personne, équipes d'un joueur, responsables d'un enfant, invitations, journal d'une séance, tâches d'un événement), qu'aucun index existant ne couvrait.
- Sur la démo, aucun écart mesurable (tables minuscules) ; l'effet vient avec l'historique d'un vrai club.

Tests : `tests/performance-step5.test.ts` (la migration n'ajoute que des index), migrations appliquées sur une base locale.
