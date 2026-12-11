# Santé masquée pendant un accès de support (chiffrement, étape 4a)

Cette page dit ce que l'étape 4a du chiffrement des données de santé a changé pour les accès de support du hub et le journal des accès santé.

11/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 4.7, garde-fou n° 5 de `docs/HUB-PLATEFORME.md`.

## Ce qui change

- Pendant un accès de support (« connexion en tant que » depuis le hub), aucune donnée de
  santé ne se lit ni ne s'écrit : besoins d'accompagnement, consignes de sécurité,
  données confidentielles et soins sur la fiche du joueur ; soins et besoins des
  voyageurs d'un déplacement ; notes de classification (club, fédération, registre) ;
  santé dans l'export RGPD. Le refus est fait par le serveur, pas seulement à l'écran.
- Le contact d'urgence reste visible : il n'est pas chiffré (décision d'Alex n° 1).
- Le journal des accès santé gagne trois sortes de lignes :
  - « Besoins d'accompagnement lus par le staff » (`player_support`) ;
  - « Export de données de santé » (`health_export`) ;
  - « Santé masquée pendant un accès de support » (`support_masked`), au nom du
    gestionnaire du hub.

## Ce qui reste

L'étape 4b : « qui a consulté mon dossier » pour le joueur majeur et son représentant
légal.

## Vérification

`npm run check`, test d'intégration `health-support-masked` (lecture et export par le
staff journalisés ; fiche et export masqués pendant un accès de support, tentative
journalisée).
