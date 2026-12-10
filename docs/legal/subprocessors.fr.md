# Sous-traitants ultérieurs

> Brouillon à faire relire par un juriste. Ce texte n'est pas un avis juridique.

Version : 2026-12-10

## Région d'hébergement

Les données et les fichiers sont hébergés dans l'Union européenne.

| Service | Role | Region |
| --- | --- | --- |
| Hébergement de l'application | Serveurs qui font tourner le service | UE |
| Base de données PostgreSQL | Stockage des données et des fichiers, chiffrés | UE |
| Envoi des emails (SMTP) | Acheminement des notifications par email | UE |
| Paiement des abonnements (Mollie) | Paiement des factures de la plateforme par les organisations, sans donnée de leurs membres | UE |
| Suivi des signalements (GitHub) | Remarques envoyées par « Signaler », dans un dépôt privé : le texte, la page, le rôle et, si la personne l'accepte, son nom, son e-mail et une capture dont les zones sensibles sont masquées | États-Unis (clauses contractuelles types) |
| Assistant de la console (Anthropic, API Claude) | Seulement si l'exploitant l'active et pour ses propres opérateurs : chiffres de la console, noms des organisations et de leurs responsables, tickets de support. Adresses e-mail, téléphones, IBAN, numéros nationaux et cartes masqués ; messages des demandes RGPD jamais envoyés ; aucune donnée de santé ni de joueur | États-Unis (clauses contractuelles types) |
| Notifications du navigateur (Web Push) | Service de notification du navigateur de l'utilisateur, sans contenu lisible | Selon le navigateur |
