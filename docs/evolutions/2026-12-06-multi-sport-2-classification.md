# Plusieurs handisports, étape 2 : la classification suit le sport

Deuxième étape de `docs/MULTI-SPORT.md` (ticket #189). Rien ne change pour un club de powerchair football : PF1, PF2, « en attente », « non classifié » et la limite de PF2 des sélections donnent les mêmes réponses qu'avant.

- **La base ne fige plus PF1 et PF2.** Migration `0156_classification_any_sport.sql` : la fiche sportive, son historique, les décisions des journées et le registre fédéral n'acceptent plus une liste fixe, seulement la forme d'une valeur (`PF2`, `BC3`, `2.5`, `eligible`). Aucune donnée ne change.
- **Le serveur vérifie selon le sport de l'organisation** (catalogue, `classesOf`, `isClassOf`, `profileClassificationsOf`) : fiche du joueur, invitation acceptée, décision de la fédération sur une demande, décision d'une journée de classification, inscription à la main dans le registre. Une classe d'un autre sport est refusée (`INVALID_INPUT`).
- **Le registre fédéral a un sport par décision** (`classification_record.sport`, rempli avec le sport de la fédération qui classifie). La même personne peut être PF2 au powerchair et BC3 en boccia : la décision qui s'applique est la plus récente **dans le sport du club ou de la fédération**, pour la fiche du joueur, le registre, le dossier de transfert international et l'arrivée dans une autre fédération.
- **Sélections nationales** : la règle de composition vient du catalogue (`lineupCheck`). Au powerchair, c'est le nombre de PF2 et la limite de l'équipe ; pour un sport à points, ce sera le total. Le filtre « Classification » de l'écran liste les classes du sport de la fédération.
- **Journées de classification** : une classe sans phrase traduite (un autre sport) est annoncée par « classification X validée ».

Reste pour plus tard, volontairement : les textes de la fédération par classe et les listes de choix des écrans restent ceux du powerchair jusqu'à l'ouverture d'un sport à l'inscription (étape 6) ; les tuiles PF1/PF2 des statistiques passent avec les matchs (étape 3) ; la colonne « adapté à PF1/PF2 » des exercices avec le vocabulaire (étape 5).

Tests : `tests/sports-catalogue.test.ts` (classes, points, éligibilité, composition), contrôles de forme dans `wave4`, `wave17-classification` et `equipment-profile`, et en intégration le refus d'une classe étrangère (journée, registre) et un registre qui ignore une décision d'un autre sport (`international.integration.ts`).
