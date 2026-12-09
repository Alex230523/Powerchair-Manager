# Finances aux normes ASBL, étape 6 : l'aide solidaire discrète (9 décembre 2026)

Référence légale, plan et décisions : [docs/finances/CONFORMITE-ASBL.md](../finances/CONFORMITE-ASBL.md). Ticket de suivi : #181.

Migration `0173_solidarity_request.sql` (ajout seul) : table `solidarity_request` (cotisation, auteur, message chiffré `message_sealed`, statut `open`/`granted`/`declined`/`withdrawn`, aide accordée, réponse). Une seule demande ouverte par cotisation ; le message est obligatoirement vide une fois la demande close.

## Ce qui change

- **Cotisations, côté famille** (parent ou joueur adulte) : « Besoin d'un coup de main pour la cotisation ? ». On choisit la cotisation, on laisse un mot si on veut, sans justificatif. La demande et sa réponse restent visibles dans « Vos demandes d'aide » ; une demande en cours se retire.
- **Cotisations, côté présidence** : « Demandes d'aide », lues par la seule présidence. Pour chacune : la cotisation, le reste à payer, le message ; « Accorder » (un montant, au plus le reste à payer) ou « Ne pas accorder », avec une réponse facultative. Le bilan des aides accordées s'affiche en bas.
- Une aide accordée réduit la cotisation (échéancier recalculé) avec un motif neutre ; le trésorier et l'entraîneur ne voient qu'une réduction.
- Route `GET/POST /api/dues/solidarity`, ajoutée à la matrice des droits ; colonne chiffrée ajoutée à `SEALED_COLUMNS` (rotation et contrôle de la clé).

Ce n'est pas le « tarif solidaire » de la plateforme (remise sur l'abonnement d'un club, hub étape 8).

## Tests

`tests/integration/asbl-solidarity.integration.ts` (seulement pour sa propre cotisation, une à la fois, message chiffré, lue par la seule présidence, plafond, motif neutre, réponse, retrait, refus), `tests/e2e/solidarity.spec.ts` (demande, lecture, octroi, réponse, axe).
