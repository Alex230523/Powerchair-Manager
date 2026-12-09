import type { Locale } from "@/lib/locale";

/** Finances aux normes ASBL, étape 2 : les textes des notes de frais (volontaire et trésorerie). */
type Copy = {
  mineTitle: string;
  mineIntro: string;
  newClaim: string;
  newHelp: string;
  spentOn: string;
  label: string;
  labelHint: string;
  category: string;
  amount: string;
  payeeName: string;
  payeeIban: string;
  ibanHelp: string;
  file: string;
  fileHelp: string;
  submit: string;
  submitted: string;
  withdraw: string;
  withdrawn: string;
  mineEmpty: string;
  mineEmptyText: string;
  seeFile: string;
  statuses: Record<string, string>;
  decidedBy: string;
  paidEntry: string;
  colDate: string;
  colWhat: string;
  colWho: string;
  colAmount: string;
  colStatus: string;
  colActions: string;
  tableMine: string;
  tableClub: string;
  title: string;
  intro: string;
  toDecide: string;
  toDecideEmpty: string;
  approve: string;
  approved: string;
  reject: string;
  rejected: string;
  rejectReason: string;
  note: string;
  blockers: Record<string, string>;
  toPay: string;
  toPayEmpty: string;
  toPayHelp: string;
  select: string;
  fromAccount: string;
  noAccount: string;
  executionDate: string;
  createBatch: string;
  batchCreated: string;
  batches: string;
  batchesHelp: string;
  batchLine: string;
  download: string;
  paidOn: string;
  markPaid: string;
  markedPaid: string;
  cancelBatch: string;
  batchCancelled: string;
  batchPaid: string;
  history: string;
  threshold: string;
  thresholdHelp: string;
  thresholdSave: string;
  thresholdSaved: string;
  thresholdState: string;
  fourEyes: string;
  openMine: string;
};

export const expensesCopy: Record<Locale, Copy> = {
  fr: {
    mineTitle: "Mes notes de frais",
    mineIntro: "Vous avez payé quelque chose pour le club ? Déposez le ticket ici, le club vous rembourse par virement.",
    newClaim: "Nouvelle note de frais",
    newHelp: "Une note par ticket ou par facture. Photographiez-le avec votre téléphone, c'est suffisant.",
    spentOn: "Date de la dépense",
    label: "Ce que vous avez payé",
    labelHint: "Par exemple : carburant pour le tournoi de Namur",
    category: "Type de dépense",
    amount: "Montant (€)",
    payeeName: "Titulaire du compte",
    payeeIban: "Votre numéro de compte (IBAN)",
    ibanHelp: "Le compte sur lequel le club vous rembourse. Il est gardé pour la prochaine fois.",
    file: "Ticket ou facture",
    fileHelp: "Photo ou PDF, 5 Mo au plus. Obligatoire : sans pièce, le club ne peut pas rembourser.",
    submit: "Envoyer au trésorier",
    submitted: "Votre note est envoyée. Le trésorier vous répond ici.",
    withdraw: "Retirer",
    withdrawn: "Note retirée.",
    mineEmpty: "Aucune note de frais",
    mineEmptyText: "Vos notes déposées apparaîtront ici avec leur état.",
    seeFile: "Voir la pièce",
    statuses: {
      submitted: "En attente",
      withdrawn: "Retirée",
      approved: "Validée, à payer",
      rejected: "Refusée",
      batched: "Virement en préparation",
      paid: "Remboursée",
    },
    decidedBy: "Décision de {who}",
    paidEntry: "Écriture n° {n} au livre",
    colDate: "Date",
    colWhat: "Dépense",
    colWho: "Demandée par",
    colAmount: "Montant",
    colStatus: "État",
    colActions: "Actions",
    tableMine: "Mes notes de frais",
    tableClub: "Notes de frais du club",
    title: "Notes de frais",
    intro: "Les dépenses avancées par les volontaires : à valider, puis à rembourser en un seul virement groupé.",
    toDecide: "À décider",
    toDecideEmpty: "Aucune note en attente.",
    approve: "Valider",
    approved: "Note validée.",
    reject: "Refuser",
    rejected: "Note refusée.",
    rejectReason: "Pourquoi refuser ? (la personne le lira)",
    note: "Remarque (facultatif)",
    blockers: {
      OWN_CLAIM: "C'est votre propre note : une autre personne doit la valider.",
      CLAIM_THRESHOLD: "Au-dessus du seuil du club : la présidence décide.",
      FORBIDDEN: "Seuls les responsables de l'argent décident.",
    },
    toPay: "À rembourser",
    toPayEmpty: "Aucune note validée à rembourser.",
    toPayHelp: "Cochez les notes, choisissez le compte du club : vous obtenez un fichier à importer dans votre banque en ligne.",
    select: "Rembourser {what}",
    fromAccount: "Depuis le compte",
    noAccount: "Ajoutez d'abord le compte bancaire du club dans Finances › Relevés de compte.",
    executionDate: "Date du virement",
    createBatch: "Préparer le virement groupé",
    batchCreated: "Virement groupé prêt : téléchargez le fichier et importez-le dans votre banque.",
    batches: "Virements groupés",
    batchesHelp: "Une fois le virement passé à la banque, marquez-le payé : chaque note devient une dépense au livre, avec sa pièce.",
    batchLine: "{n} note(s) · {amount} · depuis {account} · le {date}",
    download: "Télécharger le fichier SEPA",
    paidOn: "Payé le",
    markPaid: "Marquer payé",
    markedPaid: "Virement payé : les dépenses sont au livre.",
    cancelBatch: "Annuler ce virement",
    batchCancelled: "Virement annulé : les notes reviennent à rembourser.",
    batchPaid: "Payé le {date}",
    history: "Historique",
    threshold: "Seuil de la présidence",
    thresholdHelp: "Au-dessus de ce montant, seule la présidence valide une note. Personne ne valide jamais sa propre note.",
    thresholdSave: "Enregistrer le seuil",
    thresholdSaved: "Seuil enregistré.",
    thresholdState: "Seuil actuel : {amount}",
    fourEyes: "Règle des quatre yeux : la personne qui valide n'est jamais celle qui a payé.",
    openMine: "Mes notes de frais",
  },
  nl: {
    mineTitle: "Mijn onkostennota's",
    mineIntro: "Iets betaald voor de club? Laad hier het bonnetje op, de club betaalt u terug via overschrijving.",
    newClaim: "Nieuwe onkostennota",
    newHelp: "Eén nota per bonnetje of factuur. Een foto met uw telefoon volstaat.",
    spentOn: "Datum van de uitgave",
    label: "Wat u betaald hebt",
    labelHint: "Bijvoorbeeld: brandstof voor het toernooi in Namen",
    category: "Soort uitgave",
    amount: "Bedrag (€)",
    payeeName: "Rekeninghouder",
    payeeIban: "Uw rekeningnummer (IBAN)",
    ibanHelp: "De rekening waarop de club u terugbetaalt. Ze wordt bewaard voor de volgende keer.",
    file: "Bonnetje of factuur",
    fileHelp: "Foto of pdf, maximaal 5 MB. Verplicht: zonder stuk kan de club niet terugbetalen.",
    submit: "Naar de penningmeester sturen",
    submitted: "Uw nota is verstuurd. De penningmeester antwoordt u hier.",
    withdraw: "Intrekken",
    withdrawn: "Nota ingetrokken.",
    mineEmpty: "Geen onkostennota's",
    mineEmptyText: "Uw ingediende nota's verschijnen hier met hun status.",
    seeFile: "Stuk bekijken",
    statuses: {
      submitted: "In afwachting",
      withdrawn: "Ingetrokken",
      approved: "Goedgekeurd, te betalen",
      rejected: "Geweigerd",
      batched: "Overschrijving in voorbereiding",
      paid: "Terugbetaald",
    },
    decidedBy: "Beslissing van {who}",
    paidEntry: "Boeking nr. {n} in het dagboek",
    colDate: "Datum",
    colWhat: "Uitgave",
    colWho: "Aangevraagd door",
    colAmount: "Bedrag",
    colStatus: "Status",
    colActions: "Acties",
    tableMine: "Mijn onkostennota's",
    tableClub: "Onkostennota's van de club",
    title: "Onkostennota's",
    intro: "Uitgaven voorgeschoten door vrijwilligers: goed te keuren en daarna in één groepsoverschrijving terug te betalen.",
    toDecide: "Te beslissen",
    toDecideEmpty: "Geen nota's in afwachting.",
    approve: "Goedkeuren",
    approved: "Nota goedgekeurd.",
    reject: "Weigeren",
    rejected: "Nota geweigerd.",
    rejectReason: "Waarom weigeren? (de persoon leest het)",
    note: "Opmerking (optioneel)",
    blockers: {
      OWN_CLAIM: "Dit is uw eigen nota: iemand anders moet ze goedkeuren.",
      CLAIM_THRESHOLD: "Boven de drempel van de club: het voorzitterschap beslist.",
      FORBIDDEN: "Alleen wie het geld beheert, beslist.",
    },
    toPay: "Terug te betalen",
    toPayEmpty: "Geen goedgekeurde nota's om terug te betalen.",
    toPayHelp: "Vink de nota's aan en kies de clubrekening: u krijgt een bestand om in uw online bank te importeren.",
    select: "{what} terugbetalen",
    fromAccount: "Vanaf de rekening",
    noAccount: "Voeg eerst de bankrekening van de club toe in Financiën › Rekeningafschriften.",
    executionDate: "Datum van de overschrijving",
    createBatch: "Groepsoverschrijving voorbereiden",
    batchCreated: "Groepsoverschrijving klaar: download het bestand en importeer het in uw bank.",
    batches: "Groepsoverschrijvingen",
    batchesHelp: "Zodra de bank de overschrijving heeft uitgevoerd, markeert u ze als betaald: elke nota wordt een uitgave in het dagboek, met haar stuk.",
    batchLine: "{n} nota('s) · {amount} · vanaf {account} · op {date}",
    download: "SEPA-bestand downloaden",
    paidOn: "Betaald op",
    markPaid: "Als betaald markeren",
    markedPaid: "Overschrijving betaald: de uitgaven staan in het dagboek.",
    cancelBatch: "Deze overschrijving annuleren",
    batchCancelled: "Overschrijving geannuleerd: de nota's zijn opnieuw terug te betalen.",
    batchPaid: "Betaald op {date}",
    history: "Geschiedenis",
    threshold: "Drempel van het voorzitterschap",
    thresholdHelp: "Boven dit bedrag keurt alleen het voorzitterschap een nota goed. Niemand keurt ooit zijn eigen nota goed.",
    thresholdSave: "Drempel opslaan",
    thresholdSaved: "Drempel opgeslagen.",
    thresholdState: "Huidige drempel: {amount}",
    fourEyes: "Vier-ogenprincipe: wie goedkeurt, is nooit wie betaald heeft.",
    openMine: "Mijn onkostennota's",
  },
  en: {
    mineTitle: "My expense claims",
    mineIntro: "Paid for something for the club? Upload the receipt here and the club pays you back by transfer.",
    newClaim: "New expense claim",
    newHelp: "One claim per receipt or invoice. A photo from your phone is enough.",
    spentOn: "Date of the expense",
    label: "What you paid for",
    labelHint: "For example: fuel for the Namur tournament",
    category: "Type of expense",
    amount: "Amount (€)",
    payeeName: "Account holder",
    payeeIban: "Your account number (IBAN)",
    ibanHelp: "The account the club pays you back on. It is kept for next time.",
    file: "Receipt or invoice",
    fileHelp: "Photo or PDF, 5 MB at most. Required: without a receipt the club cannot pay you back.",
    submit: "Send to the treasurer",
    submitted: "Your claim is sent. The treasurer will answer you here.",
    withdraw: "Withdraw",
    withdrawn: "Claim withdrawn.",
    mineEmpty: "No expense claims",
    mineEmptyText: "The claims you send will show here with their status.",
    seeFile: "See the receipt",
    statuses: {
      submitted: "Waiting",
      withdrawn: "Withdrawn",
      approved: "Approved, to pay",
      rejected: "Refused",
      batched: "Transfer being prepared",
      paid: "Paid back",
    },
    decidedBy: "Decided by {who}",
    paidEntry: "Entry no. {n} in the book",
    colDate: "Date",
    colWhat: "Expense",
    colWho: "Claimed by",
    colAmount: "Amount",
    colStatus: "Status",
    colActions: "Actions",
    tableMine: "My expense claims",
    tableClub: "The club's expense claims",
    title: "Expense claims",
    intro: "Expenses advanced by volunteers: approve them, then pay them back in one grouped transfer.",
    toDecide: "To decide",
    toDecideEmpty: "No claim waiting.",
    approve: "Approve",
    approved: "Claim approved.",
    reject: "Refuse",
    rejected: "Claim refused.",
    rejectReason: "Why refuse? (the person will read it)",
    note: "Note (optional)",
    blockers: {
      OWN_CLAIM: "This is your own claim: someone else must approve it.",
      CLAIM_THRESHOLD: "Above the club's threshold: the presidency decides.",
      FORBIDDEN: "Only the people in charge of the money decide.",
    },
    toPay: "To pay back",
    toPayEmpty: "No approved claim to pay back.",
    toPayHelp: "Tick the claims and choose the club's account: you get a file to import in your online bank.",
    select: "Pay back {what}",
    fromAccount: "From the account",
    noAccount: "First add the club's bank account in Finances › Bank statements.",
    executionDate: "Transfer date",
    createBatch: "Prepare the grouped transfer",
    batchCreated: "Grouped transfer ready: download the file and import it in your bank.",
    batches: "Grouped transfers",
    batchesHelp: "Once the bank has made the transfer, mark it paid: each claim becomes an expense in the book, with its receipt.",
    batchLine: "{n} claim(s) · {amount} · from {account} · on {date}",
    download: "Download the SEPA file",
    paidOn: "Paid on",
    markPaid: "Mark paid",
    markedPaid: "Transfer paid: the expenses are in the book.",
    cancelBatch: "Cancel this transfer",
    batchCancelled: "Transfer cancelled: the claims are back to pay.",
    batchPaid: "Paid on {date}",
    history: "History",
    threshold: "Presidency threshold",
    thresholdHelp: "Above this amount only the presidency approves a claim. Nobody ever approves their own claim.",
    thresholdSave: "Save the threshold",
    thresholdSaved: "Threshold saved.",
    thresholdState: "Current threshold: {amount}",
    fourEyes: "Four-eyes rule: the person who approves is never the one who paid.",
    openMine: "My expense claims",
  },
};
