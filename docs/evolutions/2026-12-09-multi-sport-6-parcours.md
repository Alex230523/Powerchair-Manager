# Plusieurs handisports, étape 6 : choisir son sport, et les options en cas de doute

Sixième étape de `docs/MULTI-SPORT.md` (ticket #189, §5.1, §5.1 bis, §7 bis). Seul le powerchair football est ouvert : pour un club de powerchair, la seule différence visible est l'étape « Votre sport », déjà cochée, en tête de « Bien démarrer » (1 sur 10 au lieu de 0 sur 9).

- **Le sport à la création.** « Ouvrir mon club sans fédération » demande « Quel sport pratiquez-vous ? » en premier, parmi les sports ouverts dans le pays choisi ; tant qu'un seul sport est ouvert, la question ne s'affiche pas. La demande garde le sport (`club_request.sport`) et le club est créé avec lui. Le hub (« Créer une organisation ») fait de même ; un club mis dans une fédération joue le sport de la fédération (refus `SPORT_MISMATCH` sinon).
- **Une fédération, un sport.** Un club ne voit et ne demande que les fédérations de son sport.
- **Réglages › Club › « Votre sport »** (`src/domains/sports/club.ts`, `/api/club/sport`, `club-sport.tsx`) : le président d'un club sans fédération change de sport lui-même tant qu'aucun match, aucun tournoi et aucune classification n'existe ; ensuite il écrit à l'équipe de la plateforme (le changement par le hub, avec raison, vient à l'étape 7). Un accès de support ne change jamais le sport. Les options de l'ancien sport sont retirées.
- **Règle du doute.** Le catalogue liste, par sport, les fonctions du powerchair non confirmées par un règlement (`doubtOptions`, vide pour le powerchair). Elles sont décochées par défaut, avec le texte du §7 bis et un bouton « Demander une adaptation » par option et en bas. Le club les active dans « Votre sport » (`organization.sport_options`).
- **« Demander une adaptation »** ouvre le formulaire du support déjà rempli : catégorie « Adaptation à un sport » (nouvelle, aussi dans le support du hub), sujet avec le sport et la fonction, et l'aide « Expliquez comment cela se passe chez vous ». Le support n'ayant pas de pièce jointe, le règlement se donne par un lien.
- **« Mes espaces »** nomme le sport de chaque espace quand la personne a des espaces de plusieurs sports.

Migration `0160_sport_choice.sql` : `club_request.sport`, `organization.sport_options`, catégorie `sport` du support.

Reporté à l'ouverture du deuxième sport (étape 8), parce que rien ne peut s'y voir avant : Guide et Lexique selon le sport, textes de classification par classe et listes de choix, visites guidées et textes d'accueil par sport, entrées de menu masquées selon le sport. L'écran « Votre sport » ne s'affiche que s'il y a quelque chose à y faire (un autre sport ouvert, ou des options) : aujourd'hui, nulle part.

Tests : `tests/sports-catalogue.test.ts` ; `tests/club-independant.test.ts` (sport par défaut, sport fermé refusé) ; en intégration, `multi-sport-6` (verrou après un tournoi, refus, fédérations du même sport), `hub-create` (sport ouvert, sport de la fédération), `club-independant` (club créé avec son sport), `wave15-setup` (« Votre sport » cochée d'office) ; `tests/e2e/setup.spec.ts` passe à 1 sur 10.
