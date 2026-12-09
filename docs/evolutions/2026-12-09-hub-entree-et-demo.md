# Hub de la plateforme : entrée depuis la connexion et visite de la démo

Demande d'Alex du 09/12/2026 : se connecter au hub depuis l'écran de connexion, puis visiter la démonstration depuis le hub.

## Se connecter au hub

- L'écran de connexion (`/fr/access`) a un lien **« Gestionnaire de la plateforme ? Se connecter au hub »**, sous « Pas encore de compte ? ». Il rouvre le même formulaire avec `?next=/fr/console` et la phrase « Vous vous connectez au hub de la plateforme. ».
- Une fois connecté, on arrive **directement dans le hub**. À la première visite, le hub demande de régler la double authentification (étape 4), ensuite un code par session.
- Si le compte n'est pas gestionnaire, le hub le dit (« réservé aux gestionnaires ») ; rien n'est ouvert de plus.
- Déjà connecté, l'écran « Mon espace » montre le bouton **« Ouvrir le hub de la plateforme »** aux gestionnaires seulement. « Mes espaces » reste l'autre chemin.
- Être gestionnaire : adresse dans `PFM_OPERATOR_EMAILS` (variables Vercel), ou ajout par un propriétaire dans Hub › Gestionnaires.

## Visiter la démo

- Sur l'accueil du hub, le bloc **« Visiter la démo »** liste les organisations marquées « démo » (`organization.is_demo`) et ouvre la choisie en **un clic**.
- C'est l'accès de support habituel (étape 5) : **lecture seule**, une heure, raison « Visite de la démonstration depuis le hub », bandeau rouge, journal, fin par « Terminer ». Le code de double authentification est redemandé s'il date de plus de 15 minutes.
- Visible pour les propriétaires et le support qui peuvent modifier les organisations (mêmes règles que l'accès de support).
- Sans organisation de démonstration (cas d'une plateforme réelle sans démo semée), le bloc le dit.

## Fichiers

`src/components/access.tsx`, `access-copy.ts`, `src/lib/english.ts`, `src/components/console/demo-visit.tsx`, `home.tsx`, `home-copy.ts`, `src/domains/console/home.ts`. Tests : `tests/hub-entry.test.ts`, `tests/e2e/hub-entry.spec.ts`.
