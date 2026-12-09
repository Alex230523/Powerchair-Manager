import type { Locale } from "@/lib/locale";

/** Hub, step 5 (09/12/2026): the words of the support access, the accounts and the search. */
type Copy = {
  borrow: {
    card: string;
    title: string;
    open: string;
    intro: string;
    rules: string[];
    reason: string;
    minutes: string;
    write: string;
    writeHelp: string;
    writeReason: string;
    confirm: string;
    done: string;
    openUntil: string;
    readOnly: string;
    writing: string;
    go: string;
    end: string;
    ended: string;
    none: string;
    line: string;
    active: string;
    actions: string;
    codeTitle: string;
    codeHelp: string;
    code: string;
    codeConfirm: string;
  };
  banner: { text: string; read: string; write: string; end: string; ending: string };
  accounts: {
    intro: string;
    search: string;
    searchHelp: string;
    find: string;
    none: string;
    active: string;
    inactive: string;
    locked: string;
    lockedUntil: string;
    lastSession: string;
    never: string;
    created: string;
    sessions: string;
    organizations: string;
    noOrganization: string;
    formerMember: string;
    operator: string;
    history: string;
    historyNone: string;
    kinds: Record<string, string>;
    reset: string;
    resetHelp: string;
    resetDone: string;
    unlock: string;
    unlockDone: string;
    deactivate: string;
    deactivateHelp: string;
    deactivateDone: string;
    reactivate: string;
    reactivateHelp: string;
    reactivateDone: string;
    reason: string;
    cancel: string;
    back: string;
    readOnly: string;
  };
  search: { label: string; placeholder: string; go: string; tooShort: string; none: string; kinds: Record<"organization" | "account" | "contact" | "ticket", string> };
};

export const supportCopy: Record<Locale, Copy> = {
  fr: {
    borrow: {
      card: "Accès de support",
      title: "Ouvrir comme président (support)",
      open: "Ouvrir comme président (support)",
      intro: "Vous entrez dans l'organisation avec un mandat de président limité dans le temps, pour regarder et aider.",
      rules: [
        "Lecture seule, sauf si vous cochez « Modifier » avec une seconde raison.",
        "Les données de santé et les documents médicaux restent masqués.",
        "La présidence est prévenue maintenant, puis à la fin avec ce qui a été fait.",
        "Un bandeau rouge reste affiché tant que l'accès est ouvert.",
      ],
      reason: "Raison, lue par la présidence",
      minutes: "Durée (minutes)",
      write: "Modifier des données",
      writeHelp: "Cochez seulement si vous devez corriger quelque chose.",
      writeReason: "Ce que vous devez modifier, et pourquoi",
      confirm: "Ouvrir l'accès",
      done: "Accès de support ouvert.",
      openUntil: "Accès de support ouvert jusqu'à {time}",
      readOnly: "Lecture seule",
      writing: "Modification permise",
      go: "Passer dans l'organisation",
      end: "Terminer l'accès",
      ended: "Accès de support terminé.",
      none: "Aucun accès de support.",
      line: "{operator} · {start} · {reason}",
      active: "En cours",
      actions: "{n} action(s)",
      codeTitle: "Code de double authentification",
      codeHelp: "Votre dernier code date de plus de 15 minutes. Tapez le code de votre application.",
      code: "Code à six chiffres",
      codeConfirm: "Valider et ouvrir",
    },
    banner: {
      text: "Vous êtes dans {organization} en tant que support, jusqu'à {time}.",
      read: "Lecture seule.",
      write: "Modification permise.",
      end: "Terminer",
      ending: "Fin de l'accès…",
    },
    accounts: {
      intro: "Cherchez une personne par adresse e-mail ou par nom. Vous ne voyez jamais son mot de passe.",
      search: "Adresse e-mail ou nom",
      searchHelp: "Trois caractères au moins.",
      find: "Chercher",
      none: "Aucun compte trouvé.",
      active: "Actif",
      inactive: "Désactivé",
      locked: "Bloqué",
      lockedUntil: "Bloqué après trop de mots de passe faux, jusqu'à {time}",
      lastSession: "Dernière connexion",
      never: "jamais",
      created: "Compte créé le",
      sessions: "Sessions ouvertes",
      organizations: "Organisations",
      noOrganization: "Aucune organisation.",
      formerMember: "ancien membre",
      operator: "Ce compte est celui d'un gestionnaire de la plateforme : il se gère dans « Gestionnaires ».",
      history: "Ce que la plateforme a fait sur ce compte",
      historyNone: "Rien pour l'instant.",
      kinds: { "account.reset": "Lien de mot de passe envoyé", "account.unlock": "Débloqué", "account.deactivate": "Désactivé", "account.reactivate": "Réactivé" },
      reset: "Envoyer un lien de nouveau mot de passe",
      resetHelp: "La personne reçoit un lien valable une heure, dans sa propre boîte mail.",
      resetDone: "Lien envoyé à la personne.",
      unlock: "Débloquer",
      unlockDone: "Compte débloqué.",
      deactivate: "Désactiver",
      deactivateHelp: "La personne ne peut plus se connecter et ses sessions sont fermées. Elle est prévenue par e-mail, avec la raison.",
      deactivateDone: "Compte désactivé. La personne est prévenue.",
      reactivate: "Réactiver",
      reactivateHelp: "La personne peut de nouveau se connecter. Elle est prévenue par e-mail.",
      reactivateDone: "Compte réactivé. La personne est prévenue.",
      reason: "Raison, lue par la personne",
      cancel: "Annuler",
      back: "Retour à la recherche",
      readOnly: "Vous pouvez consulter les comptes, pas les modifier.",
    },
    search: {
      label: "Rechercher dans le hub",
      placeholder: "Un club, une personne, un contact…",
      go: "Rechercher",
      tooShort: "Tapez deux caractères au moins.",
      none: "Rien trouvé.",
      kinds: { organization: "Clubs et fédérations", account: "Comptes", contact: "Contacts et prospects", ticket: "Demandes de support" },
    },
  },
  nl: {
    borrow: {
      card: "Supporttoegang",
      title: "Openen als voorzitter (support)",
      open: "Openen als voorzitter (support)",
      intro: "U opent de organisatie met een tijdelijk voorzittersmandaat, om te kijken en te helpen.",
      rules: [
        "Alleen lezen, tenzij u « Wijzigen » aanvinkt met een tweede reden.",
        "Gezondheidsgegevens en medische documenten blijven verborgen.",
        "De voorzitter wordt nu verwittigd, en op het einde met wat er gedaan werd.",
        "Een rode banner blijft zichtbaar zolang de toegang open is.",
      ],
      reason: "Reden, gelezen door de voorzitter",
      minutes: "Duur (minuten)",
      write: "Gegevens wijzigen",
      writeHelp: "Vink enkel aan als u iets moet corrigeren.",
      writeReason: "Wat u moet wijzigen, en waarom",
      confirm: "Toegang openen",
      done: "Supporttoegang geopend.",
      openUntil: "Supporttoegang open tot {time}",
      readOnly: "Alleen lezen",
      writing: "Wijzigen toegestaan",
      go: "Naar de organisatie",
      end: "Toegang beëindigen",
      ended: "Supporttoegang beëindigd.",
      none: "Geen supporttoegang.",
      line: "{operator} · {start} · {reason}",
      active: "Bezig",
      actions: "{n} actie(s)",
      codeTitle: "Code van tweestapsverificatie",
      codeHelp: "Uw laatste code is ouder dan 15 minuten. Typ de code uit uw app.",
      code: "Code van zes cijfers",
      codeConfirm: "Bevestigen en openen",
    },
    banner: {
      text: "U bent in {organization} als support, tot {time}.",
      read: "Alleen lezen.",
      write: "Wijzigen toegestaan.",
      end: "Beëindigen",
      ending: "Toegang wordt beëindigd…",
    },
    accounts: {
      intro: "Zoek een persoon op e-mailadres of naam. U ziet nooit het wachtwoord.",
      search: "E-mailadres of naam",
      searchHelp: "Minstens drie tekens.",
      find: "Zoeken",
      none: "Geen account gevonden.",
      active: "Actief",
      inactive: "Gedeactiveerd",
      locked: "Geblokkeerd",
      lockedUntil: "Geblokkeerd na te veel foute wachtwoorden, tot {time}",
      lastSession: "Laatste aanmelding",
      never: "nooit",
      created: "Account aangemaakt op",
      sessions: "Open sessies",
      organizations: "Organisaties",
      noOrganization: "Geen organisatie.",
      formerMember: "voormalig lid",
      operator: "Dit is het account van een platformbeheerder: het wordt beheerd in « Beheerders ».",
      history: "Wat het platform met dit account deed",
      historyNone: "Nog niets.",
      kinds: { "account.reset": "Wachtwoordlink verstuurd", "account.unlock": "Gedeblokkeerd", "account.deactivate": "Gedeactiveerd", "account.reactivate": "Opnieuw geactiveerd" },
      reset: "Link voor een nieuw wachtwoord sturen",
      resetHelp: "De persoon krijgt een link, één uur geldig, in de eigen mailbox.",
      resetDone: "Link verstuurd naar de persoon.",
      unlock: "Deblokkeren",
      unlockDone: "Account gedeblokkeerd.",
      deactivate: "Deactiveren",
      deactivateHelp: "De persoon kan zich niet meer aanmelden en de sessies worden gesloten. De persoon krijgt een e-mail met de reden.",
      deactivateDone: "Account gedeactiveerd. De persoon is verwittigd.",
      reactivate: "Opnieuw activeren",
      reactivateHelp: "De persoon kan zich opnieuw aanmelden en krijgt een e-mail.",
      reactivateDone: "Account opnieuw geactiveerd. De persoon is verwittigd.",
      reason: "Reden, gelezen door de persoon",
      cancel: "Annuleren",
      back: "Terug naar de zoekopdracht",
      readOnly: "U kunt de accounts bekijken, niet wijzigen.",
    },
    search: {
      label: "Zoeken in de hub",
      placeholder: "Een club, een persoon, een contact…",
      go: "Zoeken",
      tooShort: "Typ minstens twee tekens.",
      none: "Niets gevonden.",
      kinds: { organization: "Clubs en federaties", account: "Accounts", contact: "Contacten en prospecten", ticket: "Supportvragen" },
    },
  },
  en: {
    borrow: {
      card: "Support access",
      title: "Open as president (support)",
      open: "Open as president (support)",
      intro: "You enter the organisation with a president's mandate limited in time, to look and to help.",
      rules: [
        "Read only, unless you tick « Change » with a second reason.",
        "Health data and medical documents stay masked.",
        "The presidency is told now, then at the end with what was done.",
        "A red banner stays shown while the access is open.",
      ],
      reason: "Reason, read by the presidency",
      minutes: "Duration (minutes)",
      write: "Change data",
      writeHelp: "Tick only if you must correct something.",
      writeReason: "What you must change, and why",
      confirm: "Open the access",
      done: "Support access opened.",
      openUntil: "Support access open until {time}",
      readOnly: "Read only",
      writing: "Changes allowed",
      go: "Go to the organisation",
      end: "End the access",
      ended: "Support access ended.",
      none: "No support access.",
      line: "{operator} · {start} · {reason}",
      active: "Open",
      actions: "{n} action(s)",
      codeTitle: "Two-step verification code",
      codeHelp: "Your last code is older than 15 minutes. Type the code from your app.",
      code: "Six-digit code",
      codeConfirm: "Confirm and open",
    },
    banner: {
      text: "You are in {organization} as support, until {time}.",
      read: "Read only.",
      write: "Changes allowed.",
      end: "End",
      ending: "Ending the access…",
    },
    accounts: {
      intro: "Find a person by e-mail address or by name. You never see their password.",
      search: "E-mail address or name",
      searchHelp: "Three characters at least.",
      find: "Search",
      none: "No account found.",
      active: "Active",
      inactive: "Deactivated",
      locked: "Locked",
      lockedUntil: "Locked after too many wrong passwords, until {time}",
      lastSession: "Last sign-in",
      never: "never",
      created: "Account created on",
      sessions: "Open sessions",
      organizations: "Organisations",
      noOrganization: "No organisation.",
      formerMember: "former member",
      operator: "This is a platform manager's account: it is managed in « Managers ».",
      history: "What the platform did on this account",
      historyNone: "Nothing yet.",
      kinds: { "account.reset": "Password link sent", "account.unlock": "Unlocked", "account.deactivate": "Deactivated", "account.reactivate": "Reactivated" },
      reset: "Send a new password link",
      resetHelp: "The person receives a link valid for one hour, in their own mailbox.",
      resetDone: "Link sent to the person.",
      unlock: "Unlock",
      unlockDone: "Account unlocked.",
      deactivate: "Deactivate",
      deactivateHelp: "The person can no longer sign in and their sessions are closed. They are told by e-mail, with the reason.",
      deactivateDone: "Account deactivated. The person is told.",
      reactivate: "Reactivate",
      reactivateHelp: "The person can sign in again. They are told by e-mail.",
      reactivateDone: "Account reactivated. The person is told.",
      reason: "Reason, read by the person",
      cancel: "Cancel",
      back: "Back to the search",
      readOnly: "You can look at the accounts, not change them.",
    },
    search: {
      label: "Search the hub",
      placeholder: "A club, a person, a contact…",
      go: "Search",
      tooShort: "Type two characters at least.",
      none: "Nothing found.",
      kinds: { organization: "Clubs and federations", account: "Accounts", contact: "Contacts and prospects", ticket: "Support requests" },
    },
  },
};
