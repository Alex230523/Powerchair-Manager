import type { Locale } from "@/lib/locale";

/** Hub, step 10 (11/12/2026): the words of the archive card on a club's page. */
type Copy = {
  title: string;
  intro: string;
  ownersOnly: string;
  notClub: string;
  demo: string;
  exportNone: string;
  exportPending: string;
  exportReady: string;
  exportFailed: string;
  exportOld: string;
  prepare: string;
  prepared: string;
  archive: string;
  archiveConfirm: string;
  reason: string;
  reasonHelp: string;
  typeName: string;
  archived: string;
  running: string;
  due: string;
  cancel: string;
  cancelReason: string;
  cancelled: string;
  cancelledLine: string;
  erase: string;
  eraseConfirm: string;
  erased: string;
  erasedLine: string;
  close: string;
};

export const archiveCopy: Record<Locale, Copy> = {
  fr: {
    title: "Archiver le club",
    intro: "Le club passe en lecture seule pendant 90 jours. La présidence est prévenue, avec la raison et un lien vers l'export complet de ses données. L'archivage s'annule pendant ces 90 jours.",
    ownersOnly: "Seul un propriétaire du hub peut archiver un club.",
    notClub: "Seul un club peut être archivé ici.",
    demo: "La démonstration ne s'archive pas.",
    exportNone: "1. Préparez d'abord l'export complet du club.",
    exportPending: "Export en préparation : il sera prêt dans quelques minutes.",
    exportReady: "Export prêt le {date} ({size}).",
    exportFailed: "L'export a échoué : préparez-le à nouveau.",
    exportOld: "Cet export a plus de 7 jours : préparez-en un nouveau.",
    prepare: "Préparer l'export",
    prepared: "Export demandé.",
    archive: "Archiver le club",
    archiveConfirm: "Le club ne pourra plus rien modifier pendant 90 jours. Ses membres gardent la lecture.",
    reason: "Raison",
    reasonHelp: "La présidence la lit dans son bandeau et dans le mail.",
    typeName: "Tapez le nom du club pour confirmer : {name}",
    archived: "Club archivé.",
    running: "Archivé le {date} par {name}, lecture seule jusqu'au {until}. Raison : {reason}",
    due: "Les 90 jours sont finis : effacez le club ou annulez l'archivage.",
    cancel: "Annuler l'archivage",
    cancelReason: "Pourquoi annuler ?",
    cancelled: "Archivage annulé.",
    cancelledLine: "Dernier archivage annulé le {date} : {reason}",
    erase: "Effacer le club",
    eraseConfirm: "Tout s'efface sauf la comptabilité que la loi garde ; les personnes qu'elle nomme sont anonymisées. On ne revient pas en arrière.",
    erased: "Club effacé.",
    erasedLine: "Club effacé le {date}.",
    close: "Fermer",
  },
  nl: {
    title: "De club archiveren",
    intro: "De club wordt 90 dagen alleen-lezen. Het voorzitterschap wordt verwittigd, met de reden en een link naar de volledige export van zijn gegevens. De archivering kan binnen die 90 dagen geannuleerd worden.",
    ownersOnly: "Alleen een eigenaar van de hub kan een club archiveren.",
    notClub: "Alleen een club kan hier gearchiveerd worden.",
    demo: "De demo wordt niet gearchiveerd.",
    exportNone: "1. Bereid eerst de volledige export van de club voor.",
    exportPending: "Export in voorbereiding: binnen enkele minuten klaar.",
    exportReady: "Export klaar op {date} ({size}).",
    exportFailed: "De export is mislukt: bereid hem opnieuw voor.",
    exportOld: "Deze export is ouder dan 7 dagen: bereid een nieuwe voor.",
    prepare: "Export voorbereiden",
    prepared: "Export gevraagd.",
    archive: "De club archiveren",
    archiveConfirm: "De club kan 90 dagen niets meer wijzigen. Zijn leden blijven lezen.",
    reason: "Reden",
    reasonHelp: "Het voorzitterschap leest ze in zijn banner en in de mail.",
    typeName: "Typ de naam van de club om te bevestigen: {name}",
    archived: "Club gearchiveerd.",
    running: "Gearchiveerd op {date} door {name}, alleen-lezen tot {until}. Reden: {reason}",
    due: "De 90 dagen zijn voorbij: wis de club of annuleer de archivering.",
    cancel: "Archivering annuleren",
    cancelReason: "Waarom annuleren?",
    cancelled: "Archivering geannuleerd.",
    cancelledLine: "Laatste archivering geannuleerd op {date}: {reason}",
    erase: "De club wissen",
    eraseConfirm: "Alles wordt gewist behalve de boekhouding die de wet bewaart; de personen die erin staan worden geanonimiseerd. Dit is onomkeerbaar.",
    erased: "Club gewist.",
    erasedLine: "Club gewist op {date}.",
    close: "Sluiten",
  },
  en: {
    title: "Archive the club",
    intro: "The club turns read only for 90 days. The presidency is told, with the reason and a link to the full export of its data. The archive can be cancelled during those 90 days.",
    ownersOnly: "Only an owner of the hub can archive a club.",
    notClub: "Only a club can be archived here.",
    demo: "The demo is never archived.",
    exportNone: "1. First prepare the club's full export.",
    exportPending: "Export being prepared: ready in a few minutes.",
    exportReady: "Export ready on {date} ({size}).",
    exportFailed: "The export failed: prepare it again.",
    exportOld: "This export is older than 7 days: prepare a new one.",
    prepare: "Prepare the export",
    prepared: "Export asked for.",
    archive: "Archive the club",
    archiveConfirm: "The club will not be able to change anything for 90 days. Its members keep reading.",
    reason: "Reason",
    reasonHelp: "The presidency reads it in its banner and in the mail.",
    typeName: "Type the club's name to confirm: {name}",
    archived: "Club archived.",
    running: "Archived on {date} by {name}, read only until {until}. Reason: {reason}",
    due: "The 90 days are over: erase the club or cancel the archive.",
    cancel: "Cancel the archive",
    cancelReason: "Why cancel?",
    cancelled: "Archive cancelled.",
    cancelledLine: "Last archive cancelled on {date}: {reason}",
    erase: "Erase the club",
    eraseConfirm: "Everything is erased but the accounting the law keeps; the people it names are anonymised. There is no way back.",
    erased: "Club erased.",
    erasedLine: "Club erased on {date}.",
    close: "Close",
  },
};
