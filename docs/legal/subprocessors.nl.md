# Subverwerkers

> Ontwerp, na te lezen door een jurist. Deze tekst is geen juridisch advies.

Version : 2026-12-10

## Hostingregio

De gegevens en bestanden worden gehost in de Europese Unie.

| Service | Role | Region |
| --- | --- | --- |
| Hosting van de toepassing | Servers waarop de dienst draait | UE |
| PostgreSQL-databank | Opslag van gegevens en bestanden, versleuteld | UE |
| Verzending van e-mails (SMTP) | Verzending van meldingen per e-mail | UE |
| Betaling van de abonnementen (Mollie) | Betaling van de facturen van het platform door de organisaties, zonder gegevens van hun leden | UE |
| Opvolging van meldingen (GitHub) | Opmerkingen verstuurd via « Melden », in een privé-repository: de tekst, de pagina, de rol en, als de persoon akkoord gaat, haar naam, e-mail en een schermafbeelding met gemaskeerde gevoelige zones | Verenigde Staten (modelcontractbepalingen) |
| Assistent van de console (Anthropic, Claude API) | Alleen als de uitbater ze activeert en voor zijn eigen operatoren: cijfers van de console, namen van de organisaties en hun verantwoordelijken, supporttickets. E-mailadressen, telefoonnummers, IBAN, rijksregister- en kaartnummers gemaskeerd; berichten van AVG-verzoeken nooit verstuurd; geen gezondheids- of spelersgegevens | Verenigde Staten (modelcontractbepalingen) |
| Browsermeldingen (Web Push) | Meldingsdienst van de browser van de gebruiker, zonder leesbare inhoud | Volgens de browser |
