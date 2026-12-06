# Visites guidées pour tous les rôles et infobulle « (i) » (étape 1)

Première étape du chantier « tutoriels, infobulles et parcours » demandé par Alex le 05/12/2026. Les règles sont dans [docs/AIDE.md](../AIDE.md).

## Ce qui change pour les utilisateurs

- **La visite d'accueil existe pour tous** : le président de club, le parent et la fédération ont maintenant la leur (5 étapes), comme le coach, le joueur et l'arbitre.
- **Les pages importantes ont leur visite**, la première fois qu'on les ouvre. La première est celle de **Documents** ; les autres pages suivent à l'étape 3.
- **Un bouton « Visite guidée de cette page »** (panneau, en haut à côté de « ? ») la remontre quand on veut.
- **Réglages › Mon compte › Premiers pas** : « Ne plus me proposer de visite guidée » arrête toutes les visites qui s'ouvrent seules.
- **« (i) »** : une petite bulle explique un mot là où on le lit. La première explique, sur la page « Créer mon compte », ce que permet le rôle proposé dans l'invitation.

## Technique

- Migration `0152_page_tours.sql` : `user_page_tour`, `user_help_preference`, et les audiences `president` et `federation` pour `user_tutorial`.
- `/api/tutorial` accepte `pageSeen` et `toursOff` en plus de `seen` et `reset`.
- Les visites visent des attributs `data-tour` (menu, `PageHeader`, `Tabs`, aide, carte « Bien démarrer ») au lieu de sélecteurs du menu.

## Limites

- Une seule page a sa visite pour l'instant (Documents).
- Les infobulles aux endroits importants arrivent à l'étape 2.
