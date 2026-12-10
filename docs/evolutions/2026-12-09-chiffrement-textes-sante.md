# Chiffrer les textes de santé encore en clair (chiffrement, étape 3a)

Cette page dit quels textes de santé sont maintenant chiffrés en base et ce qui reste à faire à l'étape 3b.

09/12/2026 — ticket #187, proposition `docs/CHIFFREMENT-SANTE.md` § 3.2.

## Ce qui change

- S'écrivent chiffrés avec `PFM_DATA_KEY`, chacun lié à sa ligne et à son champ :
  - les **besoins d'accompagnement** et les **consignes de sécurité** du profil
    d'accompagnement ;
  - la **note cochée en déplacement** à côté d'une consigne de soin ;
  - la **note de classification** du profil sportif, la **note d'une décision** du
    registre, et le **commentaire du classificateur** pendant une journée de
    classification.
- Rien ne change à l'écran : les personnes qui y avaient droit lisent les mêmes textes.
- Les textes écrits avant restent lisibles. `npm run key:rekey`, lancé à chaque build des
  aperçus, les chiffre, et `npm run key:check` affiche ceux qui restent sous `clear`.
- Migration 0176 : la borne de longueur en base est élargie, parce qu'un texte chiffré
  est plus long. La limite de saisie ne change pas.

## Ce qui reste en clair, exprès

La personne à contacter (décision d'Alex), la classe PF1 / PF2, le motif d'absence et les
notes de jeu (`docs/CHIFFREMENT-SANTE.md` § 3.3).

## Suite

Étape 3b : les noms des fichiers des documents médicaux, avec le type de document qui
reste visible.

## Vérification

`npm run check`, tests d'intégration, dont `health-text-sealed` (écriture chiffrée,
lecture, texte d'avant, rechiffrement, refus d'un texte copié dans une autre ligne) et
la journée de classification (`wave17-classification`).
