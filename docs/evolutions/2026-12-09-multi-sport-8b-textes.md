# Plusieurs handisports, étape 8b : les textes suivent le sport

Deuxième partie de l'étape 8 de `docs/MULTI-SPORT.md` (ticket #189). Pour un club de powerchair football, les écrans restent les mêmes ; trois phrases d'aide deviennent neutres (lexique, intro des licences, bulle « Qu'est-ce que la classification ? »).

- **Classes affichées selon le sport** : le badge de classification apprend le sport du membre (`/api/classification/texts` renvoie `sport`). Une valeur en points s'écrit avec la virgule de la langue (« 2,5 ») et sa bulle dit l'échelle et le plafond (« de 0,5 à 4,5, au plus 12 sur le terrain »). Avant, une valeur de hockey s'affichait « Non définie ». Même correction dans la liste des joueurs vue par la fédération et dans le marché des transferts.
- **Listes de choix** : les décisions d'une journée de classification (PF1, PF2 ou les points), la classe déclarée à l'invitation d'un joueur, le filtre par classe du marché des transferts et le bouton « Demander la vérification » des licences suivent le sport. Les textes « PF1 et PF2 » de la fédération ne s'affichent que pour un sport qui a ces classes.
- **Guide et Lexique** : les chapitres proposés et le lexique proposé sont écrits pour le powerchair football (lois FIPFA). Ils ne sont proposés qu'à une fédération de powerchair (`src/domains/guide/by-sport.ts`) ; une fédération d'un autre sport écrit son guide elle-même, et le bouton « Ajouter les brouillons proposés » ne s'affiche pas.
- **Visites et menu** : relus, rien n'y dépend du sport (les entrées liées au fauteuil suivent déjà le matériel, étape 4).

Tests : `tests/sports-catalogue.test.ts` (virgule, échelle, guide proposé) ; en intégration, `multi-sport-8b` (fédération de hockey : rien de proposé, décisions en points, sport des badges ; fédération de powerchair : comme avant).
