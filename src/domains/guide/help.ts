/**
 * G10, Mode d'emploi: one short sheet per key action and role, with a
 * capture of the screen taken by Playwright on the demo club (npm run
 * audit:help). The sheets describe the application itself, so they live
 * here rather than with the federation's chapters. The « Aide » link at the
 * top of a page opens the sheet of that page for the reader's role.
 */
type T3 = { fr: string; nl: string; en: string };
export type HelpRole = "president" | "coach" | "player" | "parent" | "federation" | "referee";
export type HelpSheet = { id: string; roles: HelpRole[]; route: string; title: T3; steps: T3[] };

export const helpSheets: HelpSheet[] = [
  {
    id: "answer-invitation",
    roles: ["player", "parent"],
    route: "/family",
    title: { fr: "Répondre à une invitation", nl: "Op een uitnodiging antwoorden", en: "Answer an invitation" },
    steps: [
      { fr: "Ouvrez Famille (ou l'accueil) : les invitations à venir sont en tête.", nl: "Open Gezin (of het onthaal): de komende uitnodigingen staan bovenaan.", en: "Open Family (or the home page): the coming invitations are at the top." },
      { fr: "Choisissez Présent, Absent ou Incertain pour chaque séance ou match.", nl: "Kies Aanwezig, Afwezig of Onzeker voor elke sessie of wedstrijd.", en: "Choose Present, Absent or Uncertain for each session or match." },
      { fr: "Pour plusieurs dates d'un coup, cochez-les puis répondez une seule fois.", nl: "Voor meerdere datums tegelijk: vink ze aan en antwoord één keer.", en: "For several dates at once, tick them then answer once." },
    ],
  },
  {
    id: "pay-qr",
    roles: ["parent", "player"],
    route: "/dues",
    title: { fr: "Payer par QR code", nl: "Betalen met QR-code", en: "Pay by QR code" },
    steps: [
      { fr: "Ouvrez Cotisations : chaque échéance montre son montant et sa date.", nl: "Open Lidgelden: elke vervaldag toont bedrag en datum.", en: "Open Dues: each instalment shows its amount and date." },
      { fr: "Touchez « Payer » : un QR code s'affiche avec la communication structurée.", nl: "Tik op « Betalen »: een QR-code verschijnt met de gestructureerde mededeling.", en: "Tap « Pay »: a QR code appears with the structured reference." },
      { fr: "Scannez-le avec l'application de votre banque et validez.", nl: "Scan hem met de app van uw bank en bevestig.", en: "Scan it with your bank's app and confirm." },
    ],
  },
  {
    id: "upload-document",
    roles: ["parent", "player", "coach"],
    route: "/documents",
    title: { fr: "Déposer un document", nl: "Een document opladen", en: "Upload a document" },
    steps: [
      { fr: "Ouvrez Documents : ce qui est demandé est marqué « À fournir ».", nl: "Open Documenten: wat gevraagd wordt, staat als « Te bezorgen ».", en: "Open Documents: what is asked is marked « To provide »." },
      { fr: "Touchez « Déposer », choisissez la photo ou le PDF.", nl: "Tik op « Opladen », kies de foto of de pdf.", en: "Tap « Upload », choose the photo or the PDF." },
      { fr: "Le club valide ; vous êtes prévenu s'il manque quelque chose.", nl: "De club keurt goed; u wordt verwittigd als er iets ontbreekt.", en: "The club approves; you are told if something is missing." },
    ],
  },
  {
    id: "report-breakdown",
    roles: ["coach", "president", "parent"],
    route: "/equipment",
    title: { fr: "Signaler une panne", nl: "Een defect melden", en: "Report a breakdown" },
    steps: [
      { fr: "Ouvrez Matériel, puis la fiche du fauteuil.", nl: "Open Materiaal en daarna de fiche van de rolstoel.", en: "Open Equipment, then the chair's file." },
      { fr: "Touchez « Signaler une panne », décrivez ce qui ne va pas.", nl: "Tik op « Defect melden », beschrijf wat er mis is.", en: "Tap « Report a breakdown », describe what is wrong." },
      { fr: "Le responsable du matériel est prévenu ; le fauteuil passe « En panne » si besoin.", nl: "De materiaalverantwoordelijke wordt verwittigd; de rolstoel gaat zo nodig op « Defect ».", en: "The equipment manager is told; the chair goes « Out of order » if needed." },
    ],
  },
  {
    id: "take-attendance",
    roles: ["coach", "president"],
    route: "/attendance",
    title: { fr: "Faire l'appel", nl: "Aanwezigheden opnemen", en: "Take attendance" },
    steps: [
      { fr: "Ouvrez Présences et choisissez la séance du jour.", nl: "Open Aanwezigheden en kies de sessie van vandaag.", en: "Open Attendance and choose today's session." },
      { fr: "Touchez chaque joueur présent ; les réponses données d'avance sont déjà là.", nl: "Tik elke aanwezige speler aan; de vooraf gegeven antwoorden staan er al.", en: "Tap each player present; the answers given beforehand are already there." },
      { fr: "Clôturez le registre à la fin de la séance.", nl: "Sluit het register aan het einde van de sessie.", en: "Close the register at the end of the session." },
    ],
  },
  {
    id: "issue-dues",
    roles: ["president"],
    route: "/dues",
    title: { fr: "Émettre les cotisations", nl: "Lidgelden uitschrijven", en: "Issue the dues" },
    steps: [
      { fr: "Vérifiez les barèmes dans Réglages › Finances (montants, échéances, fratries).", nl: "Controleer de tarieven in Instellingen › Financiën (bedragen, vervaldagen, broers en zussen).", en: "Check the rates in Settings › Money (amounts, due dates, siblings)." },
      { fr: "Ouvrez Cotisations et touchez « Émettre » pour la saison.", nl: "Open Lidgelden en tik op « Uitschrijven » voor het seizoen.", en: "Open Dues and tap « Issue » for the season." },
      { fr: "Les familles reçoivent leur échéancier avec le QR code ; les relances suivent seules.", nl: "De gezinnen krijgen hun vervaldagen met QR-code; de herinneringen volgen vanzelf.", en: "Families receive their schedule with the QR code; reminders follow by themselves." },
    ],
  },
  {
    id: "appoint-referee",
    roles: ["federation"],
    route: "/federation/referees",
    title: { fr: "Désigner un arbitre", nl: "Een scheidsrechter aanduiden", en: "Appoint a referee" },
    steps: [
      { fr: "Ouvrez Arbitres : les matchs sans arbitre sont en tête.", nl: "Open Scheidsrechters: wedstrijden zonder scheidsrechter staan bovenaan.", en: "Open Referees: matches without a referee come first." },
      { fr: "Choisissez un arbitre ; ses disponibilités sont affichées.", nl: "Kies een scheidsrechter; zijn beschikbaarheden worden getoond.", en: "Choose a referee; his availability is shown." },
      { fr: "L'arbitre est prévenu et voit le match dans son espace.", nl: "De scheidsrechter wordt verwittigd en ziet de wedstrijd in zijn ruimte.", en: "The referee is told and sees the match in his space." },
    ],
  },
  // Aide intégrée, étape 4 (09/12/2026): the journeys from A to Z, one sheet per profile that had none.
  {
    id: "invite-member",
    roles: ["president", "coach"],
    route: "/players",
    title: { fr: "Inviter un joueur ou un parent", nl: "Een speler of ouder uitnodigen", en: "Invite a player or a parent" },
    steps: [
      { fr: "Ouvrez Joueurs et touchez « Ajouter un joueur » (ou importez une liste depuis « Plus d'actions »).", nl: "Open Spelers en tik op « Speler toevoegen » (of importeer een lijst via « Meer acties »).", en: "Open Players and tap « Add player » (or import a list from « More actions »)." },
      { fr: "Cochez « Envoyer une invitation par email ». Pour un joueur mineur, indiquez le nom et l'email du parent.", nl: "Vink « Een uitnodiging per e-mail sturen » aan. Voor een minderjarige: naam en e-mail van de ouder.", en: "Tick « Send an invitation by email ». For a minor player, enter the parent's name and email." },
      { fr: "La personne reçoit un lien valable 7 jours pour créer son compte, déjà relié à la fiche.", nl: "De persoon krijgt een link, 7 dagen geldig, om een account aan te maken dat al aan de fiche gekoppeld is.", en: "The person gets a link, valid for 7 days, to create their account, already linked to the file." },
      { fr: "Lien expiré ? Dans la liste « Invitations » de la page des accès, touchez « Renvoyer l’invitation ».", nl: "Link verlopen? Tik in de lijst « Uitnodigingen » van de toegangspagina op « Uitnodiging opnieuw sturen ».", en: "Link expired? In the « Invitations » list of the access page, tap « Send the invitation again »." },
    ],
  },
  {
    id: "follow-application",
    roles: ["player", "parent"],
    route: "/registrations/mine",
    title: { fr: "Suivre ma demande d'inscription", nl: "Mijn inschrijvingsaanvraag volgen", en: "Follow my application" },
    steps: [
      { fr: "Remplissez le formulaire reçu du club, puis touchez « Soumettre au club ».", nl: "Vul het formulier van de club in en tik op « Indienen bij de club ».", en: "Fill in the form the club sent you, then tap « Submit to club »." },
      { fr: "« Mes candidatures » montre où en est votre demande, étape par étape.", nl: "« Mijn aanvragen » toont stap voor stap hoe ver uw aanvraag staat.", en: "« My applications » shows step by step where your application stands." },
      { fr: "Si le club demande un complément, complétez la demande puis soumettez-la à nouveau.", nl: "Vraagt de club iets aan te vullen? Pas de aanvraag aan en stuur ze opnieuw.", en: "If the club asks for more, correct the application and send it again." },
      { fr: "Acceptée : un email d'invitation vous permet d'ouvrir votre accès au club.", nl: "Aanvaard: met een uitnodigingsmail opent u uw toegang tot de club.", en: "Accepted: an invitation email lets you open your access to the club." },
    ],
  },
  {
    id: "several-children",
    roles: ["parent"],
    route: "/family",
    title: { fr: "Gérer plusieurs enfants", nl: "Meerdere kinderen beheren", en: "Manage several children" },
    steps: [
      { fr: "Ouvrez Ma famille : chaque enfant relié par son club y apparaît, dans tous ses clubs.", nl: "Open Mijn gezin: elk kind dat de club aan u koppelde staat er, in al zijn clubs.", en: "Open My family: each child their club linked to you appears there, in all their clubs." },
      { fr: "Choisissez un enfant dans « Afficher », ou « Tous » pour tout voir.", nl: "Kies een kind bij « Tonen », of « Allen » om alles te zien.", en: "Choose a child in « Show », or « All » to see everything." },
      { fr: "Répondez pour chaque enfant ; un même lien d'agenda regroupe les activités de tous.", nl: "Antwoord voor elk kind; één agendalink bundelt de activiteiten van allemaal.", en: "Answer for each child; one calendar link gathers everyone's activities." },
    ],
  },
  {
    id: "decline-assignment",
    roles: ["referee"],
    route: "/referee",
    title: { fr: "Refuser une désignation", nl: "Een aanduiding weigeren", en: "Decline an assignment" },
    steps: [
      { fr: "Dans « À accepter », touchez « Refuser » pour un match que vous ne pouvez pas arbitrer.", nl: "Tik bij « Te aanvaarden » op « Weigeren » voor een wedstrijd die u niet kunt fluiten.", en: "In « To accept », tap « Decline » for a match you cannot referee." },
      { fr: "La fédération le voit tout de suite et désigne quelqu'un d'autre.", nl: "De federatie ziet het meteen en duidt iemand anders aan.", en: "The federation sees it at once and appoints someone else." },
      { fr: "Pour éviter les refus, tenez « Mes disponibilités » à jour.", nl: "Houd « Mijn beschikbaarheden » bij om weigeringen te vermijden.", en: "To avoid declining, keep « My availability » up to date." },
    ],
  },
  {
    id: "open-club",
    roles: ["president"],
    route: "/join/club",
    title: { fr: "Ouvrir mon club sans fédération", nl: "Mijn club openen zonder federatie", en: "Open my club without a federation" },
    steps: [
      { fr: "Remplissez « Demander l’ouverture de mon club » et confirmez votre adresse par le lien reçu (7 jours).", nl: "Vul « De opening van mijn club aanvragen » in en bevestig uw adres via de link (7 dagen).", en: "Fill in « Ask for my club to be opened » and confirm your address by the link you receive (7 days)." },
      { fr: "L'équipe de la plateforme vérifie la demande et vous répond par email.", nl: "Het team van het platform controleert de aanvraag en antwoordt per e-mail.", en: "The platform's team checks the request and answers by email." },
      { fr: "Acceptée : l'invitation ouvre votre compte de président. L'essai gratuit dure 30 jours.", nl: "Aanvaard: de uitnodiging opent uw voorzittersaccount. De gratis proef duurt 30 dagen.", en: "Accepted: the invitation opens your president account. The free trial lasts 30 days." },
      { fr: "L'accueil rappelle la fin de l'essai ; ensuite, 99 € par an (Réglages › Abonnement à la plateforme).", nl: "De startpagina herinnert aan het einde van de proef; daarna 99 € per jaar (Instellingen › Abonnement op het platform).", en: "The home page recalls the end of the trial; then 99 € a year (Settings › Platform subscription)." },
    ],
  },
];

/** The sheet of a page for a role (the « Aide » link), or none. */
export function helpFor(path: string, role: HelpRole | null) {
  const route = path.replace(/^\/(fr|nl|en)(?=\/|$)/, "") || "/";
  return helpSheets.find((s) => (!role || s.roles.includes(role)) && (route === s.route || route.startsWith(s.route + "/"))) ?? null;
}

/** The role a mandate reads the sheets as. */
export function helpRole(role: string | null | undefined): HelpRole | null {
  const map: Record<string, HelpRole> = { club_president: "president", coach: "coach", player: "player", guardian: "parent", federation_president: "federation", federation_worker: "federation", referee: "referee" };
  return role ? (map[role] ?? null) : null;
}

/**
 * The audit's report on the captures: a sheet whose capture is missing, or
 * whose screen changed beyond the tolerance, is flagged for review.
 */
export function staleCaptures(results: { id: string; status: "same" | "changed" | "missing" }[]) {
  return results.filter((r) => r.status !== "same").map((r) => ({ id: r.id, reason: r.status }));
}
