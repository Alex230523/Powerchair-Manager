# Plusieurs handisports, étape 3 : matchs, tournois et statistiques suivent le sport

Troisième étape de `docs/MULTI-SPORT.md` (ticket #189). Rien ne change pour un club de powerchair football : mêmes règles de départ, mêmes événements, mêmes chiffres.

- **Tournois.** Un nouveau tournoi part des règles du sport de l'organisateur (`rulesFor` dans `src/domains/tournaments/schema.ts`) : nombre et durée des périodes, points victoire/nul/défaite, tirs au but en élimination directe. L'organisateur les change comme avant ; les tournois déjà créés gardent leurs règles enregistrées. Pour le powerchair, `rulesFor` rend exactement les anciennes valeurs (2 × 20 min, 3/1/0, tirs au but).
- **Suivi en direct.** Les événements (but, passe, carton, corner…) ne sont plus une liste figée : migration `0157_live_events_any_sport.sql` (forme d'un code seulement), et le serveur n'accepte que les événements du sport du club (`liveEvents` du catalogue). Un événement d'un autre sport est refusé (`INVALID_INPUT`).
- **Accueil du président.** La bulle « joueurs par classification » de la tuile des joueurs de la saison liste les classes du sport du club (PF1, PF2 au powerchair) puis « autres ». `seasonKeyFigures` compte les joueurs par valeur de classification (`by_class`) au lieu de deux colonnes PF1 et PF2.
- **Statistiques › Effectif par classification.** Les colonnes viennent du sport du club (`classOrder` dans la réponse) ; l'écran garde ses libellés et affiche la valeur brute d'une classe qu'il ne connaît pas.
- La feuille de match affichait déjà la valeur brute d'une classe inconnue : rien à changer.

Reste pour plus tard : les boutons du suivi en direct et le calcul du score restent ceux du powerchair (un but = un point) jusqu'à l'ouverture d'un sport qui compte autrement ; le hockey (étape 8) ajoutera le but de T-stick à 2 points.

Tests : `tests/sports-catalogue.test.ts` (règles de tournoi et événements du powerchair inchangés), `tests/a5-journey.test.ts` (forme d'un événement), en intégration le refus d'un événement d'un autre sport (`a5-match-journey`) et la répartition PF1/PF2 de l'accueil (`wave16-home`).
