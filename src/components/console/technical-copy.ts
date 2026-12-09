import type { Locale } from "@/lib/locale";

/** Hub, step 7 (09/12/2026): the words of « Journal », « Erreurs et mails », « Interrupteurs » and the backups. */
type Copy = {
  journal: {
    filters: string;
    person: string;
    action: string;
    organization: string;
    from: string;
    to: string;
    source: string;
    sources: Record<"all" | "hub" | "security", string>;
    apply: string;
    reset: string;
    export: string;
    exportHelp: string;
    columns: { at: string; source: string; person: string; action: string; organization: string; reason: string };
    none: string;
    more: string;
  };
  errors: {
    title: string;
    intro: string;
    none: string;
    columns: { place: string; error: string; count: string; first: string; last: string; state: string };
    open: string;
    resolved: string;
    resolve: string;
    resolvedDone: string;
  };
  mails: {
    title: string;
    week: string;
    failed: string;
    failedNone: string;
    columns: { at: string; kind: string; organization: string; error: string; attempts: string };
    retry: string;
    retried: string;
    uncertain: string;
    states: Record<string, string>;
    preview: string;
    previewIntro: string;
    kind: string;
    language: string;
    show: string;
    subject: string;
  };
  switches: {
    intro: string;
    all: string;
    allNone: string;
    organizations: string;
    organizationsNone: string;
    cut: string;
    restore: string;
    module: string;
    scope: string;
    everyone: string;
    organization: string;
    reason: string;
    save: string;
    saved: string;
    restored: string;
    readOnly: string;
    by: string;
    federationNote: string;
  };
  backups: {
    title: string;
    backup: string;
    restore: string;
    never: string;
    ok: string;
    failed: string;
    late: string;
    howTo: string;
  };
};


const fr: Copy = {
  journal: {
    filters: "Filtrer le journal",
    person: "Personne",
    action: "Action",
    organization: "Organisation",
    from: "Du",
    to: "Au",
    source: "Source",
    sources: { all: "Tout", hub: "Actions des gestionnaires", security: "Événements sensibles" },
    apply: "Filtrer",
    reset: "Tout afficher",
    export: "Exporter (CSV)",
    exportHelp: "Le fichier reprend les lignes filtrées (5 000 au plus). L'export est écrit au journal.",
    columns: { at: "Quand", source: "Source", person: "Personne", action: "Action", organization: "Organisation", reason: "Raison" },
    none: "Aucune ligne pour ces filtres.",
    more: "Seules les 300 lignes les plus récentes sont affichées : affinez les filtres ou exportez.",
  },
  errors: {
    title: "Erreurs récentes",
    intro: "Les erreurs de l'application, regroupées. Le message est nettoyé : jamais d'adresse, de nom ni de valeur.",
    none: "Aucune erreur enregistrée.",
    columns: { place: "Où", error: "Erreur", count: "Fois", first: "Première fois", last: "Dernière fois", state: "État" },
    open: "À regarder",
    resolved: "Réglée",
    resolve: "Marquer réglée",
    resolvedDone: "Erreur marquée réglée. Elle revient si elle se reproduit.",
  },
  mails: {
    title: "Mails",
    week: "Sur 7 jours",
    failed: "Mails en échec (30 jours)",
    failedNone: "Aucun mail en échec.",
    columns: { at: "Créé", kind: "Modèle", organization: "Organisation", error: "Erreur", attempts: "Essais" },
    retry: "Renvoyer",
    retried: "Le mail repart dans la file.",
    uncertain: "Peut-être parti : jamais renvoyé d'office.",
    states: { pending: "En attente", processing: "En cours", local: "Local", sent: "Envoyés", failed: "En échec", cancelled: "Annulés", uncertain: "Incertains" },
    preview: "Aperçu des modèles",
    previewIntro: "Chaque modèle tel que la personne le lit, avec des valeurs d'exemple.",
    kind: "Modèle",
    language: "Langue",
    show: "Afficher",
    subject: "Objet",
  },
  switches: {
    intro: "Couper un module pour une organisation, pour les clubs d'une fédération ou pour tous. Le club voit « coupé par la plateforme » et ne peut pas le rallumer. Rien n'est effacé : rallumer rend tout.",
    all: "Coupé pour tous",
    allNone: "Aucun module coupé pour tous.",
    organizations: "Coupé pour une organisation",
    organizationsNone: "Aucun module coupé pour une organisation.",
    cut: "Couper",
    restore: "Rallumer",
    module: "Module",
    scope: "Pour",
    everyone: "Toutes les organisations",
    organization: "Organisation",
    reason: "Raison (gardée au journal)",
    save: "Couper le module",
    saved: "Module coupé.",
    restored: "Module rallumé.",
    readOnly: "Vous pouvez lire les interrupteurs, pas les changer.",
    by: "par {name}",
    federationNote: "Une fédération : tous ses clubs.",
  },
  backups: {
    title: "Sauvegardes",
    backup: "Dernière sauvegarde",
    restore: "Dernier test de restauration",
    never: "Jamais enregistrée",
    ok: "Réussie",
    failed: "Échouée",
    late: "En retard",
    howTo: "Une sauvegarde par jour et un test de restauration par mois. Les scripts scripts/backup.sh et scripts/restore-check.sh l'écrivent ici quand RECORD_URL est donnée.",
  },
};

const nl: Copy = {
  journal: {
    filters: "Logboek filteren",
    person: "Persoon",
    action: "Actie",
    organization: "Organisatie",
    from: "Van",
    to: "Tot",
    source: "Bron",
    sources: { all: "Alles", hub: "Acties van beheerders", security: "Gevoelige gebeurtenissen" },
    apply: "Filteren",
    reset: "Alles tonen",
    export: "Exporteren (CSV)",
    exportHelp: "Het bestand bevat de gefilterde regels (hoogstens 5 000). De export wordt in het logboek geschreven.",
    columns: { at: "Wanneer", source: "Bron", person: "Persoon", action: "Actie", organization: "Organisatie", reason: "Reden" },
    none: "Geen regels voor deze filters.",
    more: "Alleen de 300 recentste regels worden getoond: verfijn de filters of exporteer.",
  },
  errors: {
    title: "Recente fouten",
    intro: "De fouten van de toepassing, gegroepeerd. Het bericht wordt opgeschoond: nooit een adres, naam of waarde.",
    none: "Geen fout geregistreerd.",
    columns: { place: "Waar", error: "Fout", count: "Keer", first: "Eerste keer", last: "Laatste keer", state: "Staat" },
    open: "Te bekijken",
    resolved: "Opgelost",
    resolve: "Als opgelost markeren",
    resolvedDone: "Fout als opgelost gemarkeerd. Ze komt terug als ze opnieuw optreedt.",
  },
  mails: {
    title: "Mails",
    week: "Over 7 dagen",
    failed: "Mislukte mails (30 dagen)",
    failedNone: "Geen mislukte mail.",
    columns: { at: "Aangemaakt", kind: "Sjabloon", organization: "Organisatie", error: "Fout", attempts: "Pogingen" },
    retry: "Opnieuw versturen",
    retried: "De mail staat opnieuw in de wachtrij.",
    uncertain: "Misschien vertrokken: nooit automatisch opnieuw verstuurd.",
    states: { pending: "Wachtend", processing: "Bezig", local: "Lokaal", sent: "Verstuurd", failed: "Mislukt", cancelled: "Geannuleerd", uncertain: "Onzeker" },
    preview: "Voorbeeld van de sjablonen",
    previewIntro: "Elk sjabloon zoals de persoon het leest, met voorbeeldwaarden.",
    kind: "Sjabloon",
    language: "Taal",
    show: "Tonen",
    subject: "Onderwerp",
  },
  switches: {
    intro: "Een module uitschakelen voor een organisatie, voor de clubs van een federatie of voor iedereen. De club ziet « uitgeschakeld door het platform » en kan ze niet opnieuw inschakelen. Niets wordt gewist.",
    all: "Uitgeschakeld voor iedereen",
    allNone: "Geen module uitgeschakeld voor iedereen.",
    organizations: "Uitgeschakeld voor een organisatie",
    organizationsNone: "Geen module uitgeschakeld voor een organisatie.",
    cut: "Uitschakelen",
    restore: "Opnieuw inschakelen",
    module: "Module",
    scope: "Voor",
    everyone: "Alle organisaties",
    organization: "Organisatie",
    reason: "Reden (bewaard in het logboek)",
    save: "Module uitschakelen",
    saved: "Module uitgeschakeld.",
    restored: "Module opnieuw ingeschakeld.",
    readOnly: "U kunt de schakelaars lezen, niet wijzigen.",
    by: "door {name}",
    federationNote: "Een federatie: al haar clubs.",
  },
  backups: {
    title: "Back-ups",
    backup: "Laatste back-up",
    restore: "Laatste hersteltest",
    never: "Nooit geregistreerd",
    ok: "Gelukt",
    failed: "Mislukt",
    late: "Te laat",
    howTo: "Eén back-up per dag en één hersteltest per maand. De scripts scripts/backup.sh en scripts/restore-check.sh schrijven het hier wanneer RECORD_URL gegeven is.",
  },
};

const en: Copy = {
  journal: {
    filters: "Filter the journal",
    person: "Person",
    action: "Action",
    organization: "Organisation",
    from: "From",
    to: "To",
    source: "Source",
    sources: { all: "All", hub: "Managers' actions", security: "Sensitive events" },
    apply: "Filter",
    reset: "Show all",
    export: "Export (CSV)",
    exportHelp: "The file holds the filtered lines (5,000 at most). The export is written to the journal.",
    columns: { at: "When", source: "Source", person: "Person", action: "Action", organization: "Organisation", reason: "Reason" },
    none: "No line for these filters.",
    more: "Only the 300 most recent lines are shown: narrow the filters or export.",
  },
  errors: {
    title: "Recent errors",
    intro: "The application's errors, grouped. The message is scrubbed: never an address, a name or a value.",
    none: "No error recorded.",
    columns: { place: "Where", error: "Error", count: "Times", first: "First time", last: "Last time", state: "State" },
    open: "To look at",
    resolved: "Fixed",
    resolve: "Mark fixed",
    resolvedDone: "Error marked fixed. It comes back if it happens again.",
  },
  mails: {
    title: "Mails",
    week: "Over 7 days",
    failed: "Failed mails (30 days)",
    failedNone: "No failed mail.",
    columns: { at: "Created", kind: "Template", organization: "Organisation", error: "Error", attempts: "Attempts" },
    retry: "Send again",
    retried: "The mail is back in the queue.",
    uncertain: "Maybe sent: never sent again automatically.",
    states: { pending: "Waiting", processing: "In progress", local: "Local", sent: "Sent", failed: "Failed", cancelled: "Cancelled", uncertain: "Uncertain" },
    preview: "Template preview",
    previewIntro: "Each template as the person reads it, with example values.",
    kind: "Template",
    language: "Language",
    show: "Show",
    subject: "Subject",
  },
  switches: {
    intro: "Cut a module for one organisation, for a federation's clubs or for everyone. The club sees « cut by the platform » and cannot switch it back on. Nothing is deleted.",
    all: "Cut for everyone",
    allNone: "No module cut for everyone.",
    organizations: "Cut for one organisation",
    organizationsNone: "No module cut for an organisation.",
    cut: "Cut",
    restore: "Switch back on",
    module: "Module",
    scope: "For",
    everyone: "Every organisation",
    organization: "Organisation",
    reason: "Reason (kept in the journal)",
    save: "Cut the module",
    saved: "Module cut.",
    restored: "Module switched back on.",
    readOnly: "You can read the switches, not change them.",
    by: "by {name}",
    federationNote: "A federation: all its clubs.",
  },
  backups: {
    title: "Backups",
    backup: "Last backup",
    restore: "Last restore check",
    never: "Never recorded",
    ok: "Succeeded",
    failed: "Failed",
    late: "Late",
    howTo: "One backup a day and one restore check a month. The scripts scripts/backup.sh and scripts/restore-check.sh write it here when RECORD_URL is given.",
  },
};

export const technicalCopy: Record<Locale, Copy> = { fr, nl, en };
