# Plusieurs handisports, étape 7 : le sport dans le hub

Septième étape de `docs/MULTI-SPORT.md` (ticket #189, §5.3). Rien ne change pour les clubs ; dans le hub, le sport devient visible et se change avec une raison.

- **Pays › Sports** : le catalogue tel que le code l'écrit (organisme, classification et classes, joueurs sur le terrain, périodes, vitesse, pays où le sport s'ouvre, options en doute, ouvert ou en préparation) et le nombre de clubs et de fédérations de chaque sport. Un code en base que le catalogue ne connaît pas est signalé. Lecture avec le droit « Pays ».
- **Organisations** : colonne et filtre « Sport », affichés dès que la plateforme compte plus d'un sport.
- **Fiche d'une organisation** : bloc « Sport ». Avec le droit d'écriture sur Organisations, « Changer le sport » demande le nouveau sport et une raison (5 caractères au moins), gardée dans le journal du hub (`platform_action`, `organization.sport_changed`) et dans celui de chaque organisation. Une fédération change avec ses clubs : une fédération, un sport. Un club affilié ne change jamais seul. Les options de l'ancien sport sont retirées, et une demande d'affiliation entre deux sports différents est retirée. Les matchs et classifications déjà saisis restent.
- Fichiers à part (`src/domains/console/sports.ts`, `/api/console/sports`, `src/components/console/sports.tsx`, `sports-copy.ts`) pour ne pas croiser les étapes du hub en cours.

Reporté à l'étape 8 (deuxième sport) : indicateurs de l'accueil du hub filtrés par sport, club de démonstration par sport. Les pays ouverts par sport s'écrivent dans le catalogue (`countries`), pas encore depuis l'écran.

Tests : `tests/sports-catalogue.test.ts` (textes du hub) ; en intégration, `hub-sports` (catalogue et comptes, refus : lecture seule, club affilié, sport inconnu, raison courte ; une fédération passe à un autre sport avec son club, raison au journal, demande d'affiliation retirée, filtre par sport). Matrice des droits : `/api/console/sports`.
