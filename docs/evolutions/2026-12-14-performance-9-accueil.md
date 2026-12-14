# Vitesse de navigation, étape 9 : l'accueil lu une fois

Étape 9 de `docs/PERFORMANCE.md` (ticket #230). Rien ne change à l'écran.

- **Accueil, statistiques, équipes** : au chargement complet d'une page, ces écrans lisaient leurs données deux fois. La première lecture partait sans saison, la seconde avec la saison dès que le menu arrivait, alors que c'était la même. La saison n'est plus nommée dans l'adresse que si elle diffère de la saison par défaut. Accueil en chargement complet : 3,1 s → 2,65 s pour le président, environ 0,45 s de moins pour un coach ou un parent, sur le banc qui imite une base distante.
- **Reste** : l'accueil fait 74 lectures en série. Les paralléliser ou les regrouper se décidera avec les temps réels de la carte « Vitesse » du hub.

Test : `home.spec.ts` (une seule lecture de l'accueil au chargement).
