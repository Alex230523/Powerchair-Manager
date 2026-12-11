import type { Locale } from "@/lib/locale";
import type {
  AccessLevel,
  HubPage,
  LimitedRole,
} from "@/domains/console/hub-access";

/** Hub, step 4 (07/12/2026): the door of the hub and « Droits et sécurité », in three languages. */
type Copy = {
  gate: {
    setupTitle: string;
    setupIntro: string;
    step1: string;
    step2: string;
    step3: string;
    showKey: string;
    keyLabel: string;
    qrLabel: string;
    restart: string;
    code: string;
    codeHint: string;
    confirm: string;
    codeTitle: string;
    codeIntro: string;
    backupHint: string;
    open: string;
    lockedUntil: string;
    savedTitle: string;
    savedIntro: string;
    print: string;
    saved: string;
    reasons: Record<"CODE_WRONG" | "CODE_USED" | "FACTOR_LOCKED", string>;
    backupLeft: string;
  };
  page: {
    mineTitle: string;
    mineIntro: string;
    backupLeft: string;
    newCodes: string;
    newCodesConfirm: string;
    operatorsTitle: string;
    operatorsIntro: string;
    name: string;
    role: string;
    state: string;
    enrolled: string;
    notEnrolled: string;
    reset: string;
    resetConfirm: string;
    resetDone: string;
    rightsTitle: string;
    rightsIntro: string;
    rightsReadonly: string;
    ownerNote: string;
    page: string;
    changeFor: string;
    saved: string;
  };
  levels: Record<AccessLevel, string>;
  roles: Record<LimitedRole, string>;
  pages: Record<HubPage, string>;
};

export const securityCopy: Record<Locale, Copy> = {
  fr: {
    gate: {
      setupTitle: "Protégez l'entrée du hub",
      setupIntro:
        "Le hub demande un code à six chiffres en plus du mot de passe. Il se met en place une seule fois, en deux minutes.",
      step1:
        "Installez une application d'authentification sur votre téléphone (par exemple Microsoft Authenticator, Google Authenticator ou 2FAS).",
      step2: "Dans l'application, ajoutez un compte et scannez ce code.",
      step3: "Tapez le code à six chiffres que l'application affiche.",
      showKey: "Je ne peux pas scanner : afficher la clé",
      keyLabel: "Clé à recopier dans l'application",
      qrLabel: "Code à scanner avec l'application d'authentification",
      restart: "Recommencer avec une nouvelle clé",
      code: "Code à six chiffres",
      codeHint: "Le code change toutes les 30 secondes.",
      confirm: "Activer",
      codeTitle: "Code de vérification",
      codeIntro:
        "Tapez le code de votre application d'authentification pour ouvrir le hub.",
      backupHint:
        "Téléphone perdu ? Tapez un de vos codes de secours à la place.",
      open: "Ouvrir le hub",
      lockedUntil: "Trop de codes faux. Le hub est fermé jusqu'à {time}.",
      savedTitle: "Gardez vos codes de secours",
      savedIntro:
        "Chaque code ouvre le hub une seule fois si vous perdez votre téléphone. Ils ne seront plus jamais affichés : imprimez-les ou rangez-les dans votre gestionnaire de mots de passe.",
      print: "Imprimer",
      saved: "C'est noté, ouvrir le hub",
      reasons: {
        CODE_WRONG:
          "Ce code ne correspond pas. Vérifiez l'heure de votre téléphone et réessayez.",
        CODE_USED: "Ce code a déjà servi. Attendez le suivant.",
        FACTOR_LOCKED: "Trop de codes faux. Réessayez dans 15 minutes.",
      },
      backupLeft: "Code de secours utilisé. Il vous en reste {n}.",
    },
    page: {
      mineTitle: "Ma double authentification",
      mineIntro: "Le hub demande votre code à chaque nouvelle connexion.",
      backupLeft: "Codes de secours restants : {n} sur 8.",
      newCodes: "Nouveaux codes de secours",
      newCodesConfirm: "Les anciens codes ne marcheront plus. Continuer ?",
      operatorsTitle: "Double authentification des gestionnaires",
      operatorsIntro:
        "Si un gestionnaire a perdu son téléphone et ses codes, retirez sa double authentification : il la remettra en place à sa prochaine visite.",
      name: "Gestionnaire",
      role: "Rôle",
      state: "Double authentification",
      enrolled: "En place",
      notEnrolled: "Pas encore en place",
      reset: "Retirer",
      resetConfirm:
        "Retirer la double authentification de {name} ? Il devra la remettre en place.",
      resetDone: "Double authentification retirée.",
      rightsTitle: "Droits par page",
      rightsIntro:
        "Ce que chaque rôle peut voir ou modifier. Le propriétaire a toujours tous les droits.",
      rightsReadonly: "Seul un propriétaire peut changer ces droits.",
      ownerNote:
        "Gérer les gestionnaires et leurs droits reste réservé aux propriétaires.",
      page: "Page",
      changeFor: "{role}, {page}",
      saved: "Droit enregistré.",
    },
    levels: { none: "Aucun", read: "Lecture", write: "Modification" },
    roles: {
      support: "Support",
      finance: "Finance",
      readonly: "Lecture seule",
    },
    pages: {
      home: "Accueil",
      organizations: "Clubs et fédérations",
      requests: "Demandes d'adhésion",
      countries: "Pays",
      contacts: "Carnet de contacts",
      partners: "Partenaires",
      accounts: "Comptes",
      support: "Demandes de support",
      billing: "Abonnements et factures",
      supervision: "Santé de la plateforme",
      journal: "Journal",
      errors: "Erreurs et mails",
      switches: "Interrupteurs",
      communication: "Communication",
      operators: "Gestionnaires",
      security: "Droits et sécurité",
      assistant: "Assistant",
    },
  },
  nl: {
    gate: {
      setupTitle: "Beveilig de toegang tot de hub",
      setupIntro:
        "De hub vraagt naast het wachtwoord een code van zes cijfers. U stelt dit één keer in, in twee minuten.",
      step1:
        "Installeer een authenticatie-app op uw telefoon (bijvoorbeeld Microsoft Authenticator, Google Authenticator of 2FAS).",
      step2: "Voeg in de app een account toe en scan deze code.",
      step3: "Typ de code van zes cijfers die de app toont.",
      showKey: "Ik kan niet scannen: toon de sleutel",
      keyLabel: "Sleutel om in de app over te nemen",
      qrLabel: "Code om te scannen met de authenticatie-app",
      restart: "Opnieuw beginnen met een nieuwe sleutel",
      code: "Code van zes cijfers",
      codeHint: "De code verandert elke 30 seconden.",
      confirm: "Activeren",
      codeTitle: "Verificatiecode",
      codeIntro: "Typ de code van uw authenticatie-app om de hub te openen.",
      backupHint: "Telefoon kwijt? Typ in de plaats een van uw reservecodes.",
      open: "Hub openen",
      lockedUntil: "Te veel foute codes. De hub is gesloten tot {time}.",
      savedTitle: "Bewaar uw reservecodes",
      savedIntro:
        "Elke code opent de hub één keer als u uw telefoon kwijt bent. Ze worden nooit meer getoond: druk ze af of bewaar ze in uw wachtwoordbeheerder.",
      print: "Afdrukken",
      saved: "Genoteerd, hub openen",
      reasons: {
        CODE_WRONG:
          "Deze code klopt niet. Controleer de tijd van uw telefoon en probeer opnieuw.",
        CODE_USED: "Deze code is al gebruikt. Wacht op de volgende.",
        FACTOR_LOCKED: "Te veel foute codes. Probeer opnieuw over 15 minuten.",
      },
      backupLeft: "Reservecode gebruikt. U hebt er nog {n}.",
    },
    page: {
      mineTitle: "Mijn tweestapsverificatie",
      mineIntro: "De hub vraagt uw code bij elke nieuwe aanmelding.",
      backupLeft: "Resterende reservecodes: {n} van 8.",
      newCodes: "Nieuwe reservecodes",
      newCodesConfirm: "De oude codes werken niet meer. Doorgaan?",
      operatorsTitle: "Tweestapsverificatie van de beheerders",
      operatorsIntro:
        "Is een beheerder zijn telefoon en codes kwijt? Verwijder zijn tweestapsverificatie: hij stelt ze opnieuw in bij zijn volgende bezoek.",
      name: "Beheerder",
      role: "Rol",
      state: "Tweestapsverificatie",
      enrolled: "Ingesteld",
      notEnrolled: "Nog niet ingesteld",
      reset: "Verwijderen",
      resetConfirm:
        "De tweestapsverificatie van {name} verwijderen? Hij moet ze opnieuw instellen.",
      resetDone: "Tweestapsverificatie verwijderd.",
      rightsTitle: "Rechten per pagina",
      rightsIntro:
        "Wat elke rol mag zien of wijzigen. De eigenaar heeft altijd alle rechten.",
      rightsReadonly: "Alleen een eigenaar kan deze rechten wijzigen.",
      ownerNote:
        "De beheerders en hun rechten beheren blijft voorbehouden aan de eigenaars.",
      page: "Pagina",
      changeFor: "{role}, {page}",
      saved: "Recht opgeslagen.",
    },
    levels: { none: "Geen", read: "Lezen", write: "Wijzigen" },
    roles: {
      support: "Support",
      finance: "Financiën",
      readonly: "Alleen lezen",
    },
    pages: {
      home: "Start",
      organizations: "Clubs en federaties",
      requests: "Aansluitingsaanvragen",
      countries: "Landen",
      contacts: "Contactenboek",
      partners: "Partners",
      accounts: "Accounts",
      support: "Supportaanvragen",
      billing: "Abonnementen en facturen",
      supervision: "Gezondheid van het platform",
      journal: "Logboek",
      errors: "Fouten en mails",
      switches: "Schakelaars",
      communication: "Communicatie",
      operators: "Beheerders",
      security: "Rechten en beveiliging",
      assistant: "Assistent",
    },
  },
  en: {
    gate: {
      setupTitle: "Protect the entrance of the hub",
      setupIntro:
        "The hub asks for a six-digit code on top of the password. You set it up once, in two minutes.",
      step1:
        "Install an authenticator app on your phone (for example Microsoft Authenticator, Google Authenticator or 2FAS).",
      step2: "In the app, add an account and scan this code.",
      step3: "Type the six-digit code the app shows.",
      showKey: "I cannot scan: show the key",
      keyLabel: "Key to copy into the app",
      qrLabel: "Code to scan with the authenticator app",
      restart: "Start again with a new key",
      code: "Six-digit code",
      codeHint: "The code changes every 30 seconds.",
      confirm: "Turn on",
      codeTitle: "Verification code",
      codeIntro: "Type the code from your authenticator app to open the hub.",
      backupHint: "Lost your phone? Type one of your backup codes instead.",
      open: "Open the hub",
      lockedUntil: "Too many wrong codes. The hub is closed until {time}.",
      savedTitle: "Keep your backup codes",
      savedIntro:
        "Each code opens the hub once if you lose your phone. They will never be shown again: print them or store them in your password manager.",
      print: "Print",
      saved: "Done, open the hub",
      reasons: {
        CODE_WRONG:
          "This code does not match. Check your phone's time and try again.",
        CODE_USED: "This code was already used. Wait for the next one.",
        FACTOR_LOCKED: "Too many wrong codes. Try again in 15 minutes.",
      },
      backupLeft: "Backup code used. You have {n} left.",
    },
    page: {
      mineTitle: "My two-step verification",
      mineIntro: "The hub asks for your code at each new sign-in.",
      backupLeft: "Backup codes left: {n} of 8.",
      newCodes: "New backup codes",
      newCodesConfirm: "The old codes will stop working. Continue?",
      operatorsTitle: "Two-step verification of the managers",
      operatorsIntro:
        "If a manager lost their phone and codes, remove their two-step verification: they set it up again at their next visit.",
      name: "Manager",
      role: "Role",
      state: "Two-step verification",
      enrolled: "Set up",
      notEnrolled: "Not set up yet",
      reset: "Remove",
      resetConfirm:
        "Remove the two-step verification of {name}? They will have to set it up again.",
      resetDone: "Two-step verification removed.",
      rightsTitle: "Rights per page",
      rightsIntro:
        "What each role may see or change. The owner always has every right.",
      rightsReadonly: "Only an owner can change these rights.",
      ownerNote:
        "Managing the managers and their rights stays with the owners.",
      page: "Page",
      changeFor: "{role}, {page}",
      saved: "Right saved.",
    },
    levels: { none: "None", read: "Read", write: "Change" },
    roles: { support: "Support", finance: "Finance", readonly: "Read only" },
    pages: {
      home: "Home",
      organizations: "Clubs and federations",
      requests: "Membership requests",
      countries: "Countries",
      contacts: "Contact book",
      partners: "Partners",
      accounts: "Accounts",
      support: "Support requests",
      billing: "Subscriptions and invoices",
      supervision: "Platform health",
      journal: "Journal",
      errors: "Errors and mails",
      switches: "Switches",
      communication: "Communication",
      operators: "Managers",
      security: "Rights and security",
      assistant: "Assistant",
    },
  },
};
