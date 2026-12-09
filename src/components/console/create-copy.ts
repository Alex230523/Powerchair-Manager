import type { Locale } from "@/lib/locale";

/**
 * Hub, step 2 (06/12/2026): the words of « Créer une organisation » and of
 * the presidency card. Kept apart from console-copy.ts, which is already
 * long; no dash in a sentence (tests/hub-shell.test.ts).
 */
const fr = {
  create: "Créer une organisation",
  intro:
    "Le président reçoit un lien par e-mail. Il crée son compte et prend la main sur l'organisation.",
  kind: "Type",
  club: "Club",
  federation: "Fédération",
  name: "Nom",
  country: "Pays",
  sport: "Sport",
  sportHelp: "Un club dans une fédération joue le sport de la fédération.",
  city: "Ville",
  contactEmail: "E-mail de contact (facultatif)",
  affiliation: "Fédération",
  noFederation: "Aucune (club indépendant)",
  affiliationHelp:
    "La fédération reçoit une demande d'affiliation. Elle accepte ou refuse dans son écran Clubs.",
  president: "Premier président",
  firstName: "Prénom",
  lastName: "Nom",
  email: "E-mail",
  submit: "Créer et inviter le président",
  cancel: "Annuler",
  readonly: "Votre rôle permet de lire le hub, pas de créer une organisation.",
  created: "Organisation créée. L'invitation est partie.",
  presidency: "Présidence",
  invitations: "Invitations",
  invitationLine: "{email} · envoyée le {day}",
  invitationNoEmail: "Envoyée le {day}",
  states: {
    pending: "En attente",
    expired: "Expirée",
    revoked: "Annulée",
    accepted: "Acceptée",
  },
  byFederation: "par la fédération",
  resend: "Renvoyer",
  resent: "Nouveau lien envoyé. L'ancien ne marche plus.",
  cancelInvitation: "Annuler l'invitation",
  cancelled: "Invitation annulée.",
  invite: "Inviter un président",
  inviteIntro:
    "Pour une organisation sans président. Un lien déjà envoyé par le hub cesse de marcher.",
  invited: "Invitation envoyée.",
  noPresident: "Aucun président pour l'instant.",
};
type CreateCopy = typeof fr;

const nl: CreateCopy = {
  create: "Organisatie aanmaken",
  intro:
    "De voorzitter krijgt een link per e-mail. Hij maakt zijn account aan en neemt de organisatie over.",
  kind: "Type",
  club: "Club",
  federation: "Federatie",
  name: "Naam",
  country: "Land",
  sport: "Sport",
  sportHelp: "Een club in een federatie speelt de sport van de federatie.",
  city: "Stad",
  contactEmail: "Contact e-mail (optioneel)",
  affiliation: "Federatie",
  noFederation: "Geen (onafhankelijke club)",
  affiliationHelp:
    "De federatie krijgt een aansluitingsaanvraag. Ze aanvaardt of weigert in haar scherm Clubs.",
  president: "Eerste voorzitter",
  firstName: "Voornaam",
  lastName: "Naam",
  email: "E-mail",
  submit: "Aanmaken en voorzitter uitnodigen",
  cancel: "Annuleren",
  readonly:
    "Uw rol laat toe de hub te lezen, niet een organisatie aan te maken.",
  created: "Organisatie aangemaakt. De uitnodiging is vertrokken.",
  presidency: "Voorzitterschap",
  invitations: "Uitnodigingen",
  invitationLine: "{email} · verstuurd op {day}",
  invitationNoEmail: "Verstuurd op {day}",
  states: {
    pending: "In afwachting",
    expired: "Verlopen",
    revoked: "Geannuleerd",
    accepted: "Aanvaard",
  },
  byFederation: "door de federatie",
  resend: "Opnieuw versturen",
  resent: "Nieuwe link verstuurd. De oude werkt niet meer.",
  cancelInvitation: "Uitnodiging annuleren",
  cancelled: "Uitnodiging geannuleerd.",
  invite: "Een voorzitter uitnodigen",
  inviteIntro:
    "Voor een organisatie zonder voorzitter. Een link die de hub al stuurde, werkt dan niet meer.",
  invited: "Uitnodiging verstuurd.",
  noPresident: "Nog geen voorzitter.",
};

const en: CreateCopy = {
  create: "Create an organisation",
  intro:
    "The president receives a link by e-mail. They create their account and take over the organisation.",
  kind: "Kind",
  club: "Club",
  federation: "Federation",
  name: "Name",
  country: "Country",
  sport: "Sport",
  sportHelp: "A club in a federation plays the federation's sport.",
  city: "City",
  contactEmail: "Contact e-mail (optional)",
  affiliation: "Federation",
  noFederation: "None (independent club)",
  affiliationHelp:
    "The federation receives an affiliation request. It accepts or refuses in its Clubs screen.",
  president: "First president",
  firstName: "First name",
  lastName: "Last name",
  email: "E-mail",
  submit: "Create and invite the president",
  cancel: "Cancel",
  readonly: "Your role lets you read the hub, not create an organisation.",
  created: "Organisation created. The invitation is on its way.",
  presidency: "Presidency",
  invitations: "Invitations",
  invitationLine: "{email} · sent on {day}",
  invitationNoEmail: "Sent on {day}",
  states: {
    pending: "Pending",
    expired: "Expired",
    revoked: "Cancelled",
    accepted: "Accepted",
  },
  byFederation: "by the federation",
  resend: "Resend",
  resent: "New link sent. The old one no longer works.",
  cancelInvitation: "Cancel the invitation",
  cancelled: "Invitation cancelled.",
  invite: "Invite a president",
  inviteIntro:
    "For an organisation without a president. A link the hub already sent stops working.",
  invited: "Invitation sent.",
  noPresident: "No president yet.",
};

export const createCopy: Record<Locale, CreateCopy> = { fr, nl, en };
