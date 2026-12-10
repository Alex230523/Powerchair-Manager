# Sub-processors

> Draft to be reviewed by a lawyer. This text is not legal advice.

Version : 2026-12-10

## Hosting region

Data and files are hosted in the European Union.

| Service | Role | Region |
| --- | --- | --- |
| Application hosting | Servers running the service | UE |
| PostgreSQL database | Storage of data and files, encrypted | UE |
| Email sending (SMTP) | Delivery of email notifications | UE |
| Subscription payments (Mollie) | Payment of the platform's invoices by the organisations, with no data about their members | UE |
| Report tracking (GitHub) | Remarks sent with « Report », in a private repository: the text, the page, the role and, if the person agrees, their name, e-mail and a capture with sensitive areas masked | United States (standard contractual clauses) |
| Console assistant (Anthropic, Claude API) | Only if the operator turns it on, and for its own operators: the console's figures, names of the organisations and of their officers, support tickets. E-mail addresses, phone numbers, IBANs, national and card numbers masked; messages of GDPR requests never sent; no health or player data | United States (standard contractual clauses) |
| Browser notifications (Web Push) | The user's browser notification service, with no readable content | Depends on the browser |
