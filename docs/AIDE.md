# Aide intégrée : visites guidées, infobulles et parcours

Ce document dit **comment l'application explique elle-même son fonctionnement**, et les décisions prises pour que cela reste simple pour les personnes peu à l'aise avec le numérique. Il est tenu à jour à chaque étape du chantier (ticket de suivi sur GitHub, plan d'origine du 05/12/2026).

## Les quatre briques

| Brique | Où | Pour quoi |
| --- | --- | --- |
| **Visite d'accueil** | `src/components/first-steps.tsx`, textes dans `tutorial-copy.ts` | La première connexion, une fois par compte et par rôle. Président, coach, joueur, parent, arbitre et fédération ont chacun la leur. |
| **Visite d'une page** | même composant, visites dans `page-tours.ts` | La première fois qu'une personne ouvre une page importante, 2 à 5 étapes, une fois par compte. |
| **Infobulle « (i) »** | `src/components/info-tip.tsx`, textes dans `help-tips-copy.ts` | Le sens d'un mot ou d'un bouton, là où on le lit. |
| **Fiche d'aide** | `src/domains/guide/help.ts`, lien « ? » en haut de page | Les étapes d'un geste, avec une capture d'écran. |

## Décisions

1. **Une seule visite à la fois.** La visite d'accueil passe d'abord. Juste après elle, la visite de la page en cours attend la visite suivante : on n'enchaîne pas deux fenêtres.
2. **Jamais un piège.** La fenêtre d'une visite n'est pas modale (`aria-modal="false"`) : Tab en sort, Échap la ferme, « Passer » est le premier bouton, et le focus revient là où était la personne. Elle ne couvre pas la page (coin en bas à droite).
3. **Une visite pointe un attribut, jamais une place.** Les éléments visés portent `data-tour="…"`. Les entrées du menu portent `nav-<adresse>` (`/federation/clubs` → `nav-federation-clubs`), posé par `app-shell`. `PageHeader` porte `page-header`, ses boutons `page-actions`, `Tabs` porte `page-tabs`, le lien d'aide `help`, la carte « Bien démarrer » `setup-card`. Le menu peut être réorganisé sans casser une visite. Un test refuse une étape qui viserait le menu par sa structure.
4. **Un élément absent n'empêche rien.** Si l'élément d'une étape n'est pas à l'écran (menu replié sur téléphone, carte masquée), l'étape s'affiche quand même, sans contour. La visite d'une page attend au plus 3 secondes que son premier élément apparaisse.
5. **La personne décide.** Réglages › Mon compte › Premiers pas : « Revoir la visite guidée » et « Ne plus me proposer de visite guidée ». Ce second choix arrête toutes les visites qui s'ouvrent seules ; le bouton « Visite guidée de cette page » (panneau, en haut) les montre toujours à la demande.
6. **Ce qui est retenu.** `user_tutorial` (visite d'accueil, par rôle), `user_page_tour` (visites des pages, par compte), `user_help_preference` (le choix « plus de visite »). Rien sur le club : ces tables ne disent que ce qu'une personne a déjà vu.
7. **Une infobulle s'ouvre au doigt, au clavier et à la souris.** Le bouton « (i) » fait 24 px (WCAG 2.5.8). Survol et focus l'ouvrent ; un toucher l'ouvre et la garde ; Échap, un second toucher ou un toucher ailleurs la ferment ; la bulle reste ouverte quand la souris passe dessus (WCAG 1.4.13). Le texte est la description du bouton (`aria-describedby`) : un lecteur d'écran le lit avec lui. Sur écran tactile, il s'ouvre dans la page.
8. **Pas d'infobulle native.** Un `title=` ne s'affiche ni au doigt ni au clavier. Aux endroits importants, il est remplacé par « (i) ».
9. **Les textes.** Une ou deux phrases, mots courants, vouvoiement, en français, néerlandais et anglais. Pas de tiret long. Une étape de visite fait au plus 160 caractères, une infobulle 200 ; le libellé lu par un lecteur d'écran est une question (« Que peut faire un parent ? »). Un même mot s'explique au même endroit (`help-tips-copy.ts`), pour être expliqué partout de la même façon.
10. **Les tests ne voient pas les visites.** Un compte créé par `tests/support/session.ts` a déjà vu toutes les visites ; seul `tests/e2e/coaches.spec.ts` les montre, et les passe à axe.

## Ajouter une visite à une page

1. Poser `data-tour="…"` sur les éléments à montrer (en plus de ceux que `PageHeader` et `Tabs` portent déjà).
2. Ajouter la visite dans `page-tours.ts` : `id` (lettres, chiffres, tirets), `route` sans la langue, rôles, étapes en trois langues.
3. `tests/aide-visites.test.ts` vérifie le reste.

## Ajouter une infobulle

1. Ajouter le texte dans `help-tips-copy.ts`, dans les trois langues.
2. Poser `<HelpTip id="…" locale={locale} />` juste après le mot à expliquer.
3. Si le mot est un titre, un libellé de champ ou une case, ne mettez pas le bouton **dedans** : un titre garderait le texte du bouton dans son nom, et un bouton n'a pas sa place dans un `<label>`. Utilisez `PageHeader tip={…}`, `Field tip={…}`, ou une enveloppe `<span className="with-tip">` / `<div className="with-tip">` autour du titre ou de la case. Dans un `<legend>` ou une cellule d'en-tête, le bouton peut aller dedans.
4. `tests/aide-visites.test.ts` refuse une infobulle écrite mais posée nulle part.

## Où sont les infobulles (étape 2, 09/12/2026)

| Endroit | Infobulles |
| --- | --- |
| Paiement par virement (QR) | communication structurée |
| Cotisations, réglages des cotisations | attestation pour la mutuelle, rappels automatiques |
| Finances | fonds affectés, prévision, rapprochement bancaire, comptes annuels, attestation fiscale 281.71 |
| Inviter quelqu'un, rôles | les droits, les droits sensibles (santé, documents), l'export du répertoire, la portée d'un rôle |
| Documents | document sensible, date d'expiration |
| Licences du club | états d'une licence, classification |
| Présences | statuts de l'appel (coach), pourquoi répondre (joueur) |
| Bord de terrain, arbitrage | composition, désignation d'un arbitre |
| Inscriptions | ce que fait chaque décision |
| Équipes | places par équipe |
| Création du compte (invitation) | classification « En attente », fauteuil du club, bourse aux transferts |

Les boutons à icône seule ont tous un nom : `tests/icon-buttons.test.ts` lit chaque composant et refuse un `<button>` dont le seul contenu est une icône sans `aria-label`. Les « Modules » et la « Saison » des réglages, et la feuille de match, attendent la fin des PR ouvertes sur ces écrans (navigation, sport, design) pour ne pas les mettre en conflit.

## Les visites des pages (étape 3, 09/12/2026)

16 pages ont leur visite, chacune pour les rôles qui l'utilisent : Documents (tous), Calendrier (tous), Présences, Matchs, Joueurs, Communication et Matériel (président, coach), Cotisations (président, joueur, parent), Finances, Inscriptions (président), Réglages (président, fédération), Ma famille (parent), Mon espace arbitre (arbitre), Clubs de la fédération, Licences et Arbitres de la fédération (fédération). La liste fait foi dans `src/components/page-tours.ts`.

Les étapes visent les repères posés partout (`page-header`, `page-tabs`, `page-actions`, `help`) : aucun attribut ajouté dans les écrans, pour ne pas toucher aux pages que d'autres chantiers modifient. Une visite plus fine (un bouton précis) ajoutera son `data-tour` quand l'écran sera stable.

## Les parcours de A à Z (étape 4, 09/12/2026)

Chaque profil a son chemin d'arrivée écrit dans `docs/PARCOURS.md`, et l'application le dit aux personnes à trois endroits :

- **« Rejoindre la plateforme »** (`/join`) : sous chaque carte, le chemin en deux ou trois étapes numérotées, un lien vers « Mes candidatures » et un lien vers le mode d'emploi.
- **« Où en est ma demande ? »**, en tête d'une demande d'inscription dans « Mes candidatures » : quatre étapes (remplir, envoyée, lue par le club, réponse) et une phrase sur la suite, selon le statut. Le demandeur seul la voit. L'étape en cours porte `aria-current="step"`.
- **« Votre essai »**, sur l'accueil du président d'un club sans fédération tant que l'essai gratuit court : jours restants, date de fin, prix ensuite. Mêmes chiffres que Réglages › Abonnement à la plateforme, lus par la même route (`/api/club/billing`).

Cinq fiches d'aide nouvelles : « Inviter un joueur ou un parent », « Suivre ma demande d'inscription », « Gérer plusieurs enfants », « Refuser une désignation », « Ouvrir mon club sans fédération ». Leur capture d'écran se prend avec `npm run audit:help`.

La carte « Bien démarrer » disait déjà pourquoi chaque étape compte : rien n'y a changé.

## Créer une fédération (étape 5, 09/12/2026)

Rien à coder : le hub de la plateforme (étape 2, 06/12/2026) a déjà ajouté « Créer une organisation » dans la console, pour un club ou une fédération, avec une vraie invitation du premier président. `docs/PARCOURS.md` décrit ce chemin ; le parcours de chaque profil est donc complet.
