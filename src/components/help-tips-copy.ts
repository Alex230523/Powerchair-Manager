import type { Locale } from "@/lib/locale";

/**
 * 05/12/2026: the texts of the « (i) » bubbles (InfoTip), in one place so that
 * the same word is explained the same way everywhere. Each text: one or two
 * sentences, everyday words, « vous ». `label` is what a screen reader says
 * for the button (« Qu'est-ce que … ? »).
 */
export type HelpTipId =
  | "roleClubPresident"
  | "roleCoach"
  | "rolePlayer"
  | "roleGuardian"
  | "roleReferee"
  | "roleFederationPresident"
  | "roleFederationWorker"
  | "structuredReference"
  | "autoReminders"
  | "mutualAttestation"
  | "reservedFunds"
  | "forecast"
  | "bankReconciliation"
  | "annualAccounts"
  | "taxReceipt"
  | "rightsLegend"
  | "rightSensitive"
  | "rightExport"
  | "roleScope"
  | "docSensitive"
  | "docExpiry"
  | "licenseStatus"
  | "classificationStatus"
  | "attendanceStatuses"
  | "attendanceAnswer"
  | "lineup"
  | "refereeDesk"
  | "registrationDecisions"
  | "teamPlaces"
  | "classificationPending"
  | "clubChair"
  | "transferMarket";
type Tip = { label: string; text: string };

export const helpTips: Record<Locale, Record<HelpTipId, Tip>> = {
  fr: {
    roleClubPresident: {
      label: "Que peut faire un président de club ?",
      text: "Vous gérez tout le club : membres, équipes, argent et réglages. Vous pouvez confier une partie du travail à d'autres.",
    },
    roleCoach: {
      label: "Que peut faire un coach ?",
      text: "Vous préparez les entraînements et les matchs de vos équipes, faites l'appel et suivez vos joueurs.",
    },
    rolePlayer: {
      label: "Que peut faire un joueur ?",
      text: "Vous voyez votre agenda, dites si vous venez, déposez vos documents et payez votre cotisation.",
    },
    roleGuardian: {
      label: "Que peut faire un parent ?",
      text: "Vous faites tout cela pour votre enfant : répondre aux invitations, déposer ses documents, payer.",
    },
    roleReferee: {
      label: "Que peut faire un arbitre ?",
      text: "Vous recevez les matchs qu'on vous confie, les acceptez ou les refusez, et donnez vos disponibilités.",
    },
    roleFederationPresident: {
      label: "Que peut faire un président de fédération ?",
      text: "Vous gérez la fédération : clubs, licences, compétitions et arbitres. Vous pouvez confier une partie du travail.",
    },
    roleFederationWorker: {
      label: "Que peut faire un collaborateur de fédération ?",
      text: "Vous travaillez pour la fédération, sur les parties que sa présidence vous a confiées.",
    },
    structuredReference: {
      label: "À quoi sert la communication structurée ?",
      text: "Recopiez-la telle quelle dans votre virement. Le club reconnaît ainsi votre paiement tout seul.",
    },
    autoReminders: {
      label: "Que font les rappels automatiques ?",
      text: "Un e-mail part seul vers les familles qui n'ont pas encore payé, aux jours choisis ici. Vous n'avez plus à relancer à la main.",
    },
    mutualAttestation: {
      label: "Qu'est-ce que l'attestation pour la mutuelle ?",
      text: "Un document qui prouve que la cotisation est payée. Beaucoup de mutualités en remboursent une partie : la famille le leur envoie.",
    },
    reservedFunds: {
      label: "Que sont les fonds affectés ?",
      text: "De l'argent mis de côté pour un but précis, par exemple un don pour un fauteuil. Il reste sur le compte mais ne sert à rien d'autre.",
    },
    forecast: {
      label: "Comment se lit la prévision ?",
      text: "Elle part de l'argent du club aujourd'hui et ajoute ce qui est prévu : cotisations attendues, dépenses annoncées. Ce n'est pas encore de l'argent reçu.",
    },
    bankReconciliation: {
      label: "Que veut dire rapprocher la banque ?",
      text: "Relier chaque ligne de l'extrait de compte à une recette ou une dépense du club. Les comptes disent alors la même chose que la banque.",
    },
    annualAccounts: {
      label: "Que faire des comptes annuels ?",
      text: "L'assemblée générale les approuve chaque année. Une petite ASBL les dépose ensuite au greffe du tribunal de l'entreprise.",
    },
    taxReceipt: {
      label: "À quoi sert l'attestation 281.71 ?",
      text: "Elle permet au donateur de récupérer une partie de son don dans sa déclaration d'impôts. Le club doit être agréé pour la délivrer.",
    },
    rightsLegend: {
      label: "Que sont les droits ?",
      text: "Chaque case ouvre une partie du club à cette personne. Donnez seulement ce dont elle a besoin : vous pourrez en ajouter plus tard.",
    },
    rightSensitive: {
      label: "Pourquoi ce droit est-il à part ?",
      text: "Il montre des données de santé et de handicap. Donnez-le seulement à qui en a vraiment besoin, par exemple pour les soins.",
    },
    rightExport: {
      label: "Que permet l'export du répertoire ?",
      text: "Télécharger la liste des membres avec leurs coordonnées. Le fichier quitte alors l'application : donnez ce droit avec prudence.",
    },
    roleScope: {
      label: "Que change la portée ?",
      text: "« Ses équipes seulement » limite la personne aux équipes qu'elle entraîne. « Toutes les équipes » lui ouvre tout le club.",
    },
    docSensitive: {
      label: "Qu'est-ce qu'un document sensible ?",
      text: "Un document qui touche à la santé, comme un certificat médical. Seules les personnes qui ont ce droit à part peuvent l'ouvrir.",
    },
    docExpiry: {
      label: "À quoi sert la date d'expiration ?",
      text: "Le jour venu, le document repasse « À fournir » et la personne reçoit un rappel pour en déposer un nouveau.",
    },
    licenseStatus: {
      label: "Que veulent dire les états d'une licence ?",
      text: "« Demandée » : la fédération doit encore répondre. « Active » : le joueur peut jouer en compétition. « Suspendue » ou « Refusée » : il ne peut pas jouer.",
    },
    classificationStatus: {
      label: "Qu'est-ce que la classification ?",
      text: "La classe du joueur selon son besoin d'aide (PF1 ou PF2 au powerchair, des points au hockey), fixée par un classificateur. Elle compte pour former une équipe en match.",
    },
    attendanceStatuses: {
      label: "Comment lire l'appel ?",
      text: "La réponse vient du joueur, le pointage du coach. « Excusé » : absent mais prévenu à temps, ce n'est pas compté comme une absence.",
    },
    attendanceAnswer: {
      label: "À quoi sert ma réponse ?",
      text: "Votre réponse aide le coach à préparer la séance. « Incertain » si vous ne savez pas encore : vous pouvez changer jusqu'au début.",
    },
    lineup: {
      label: "Qu'est-ce que la composition ?",
      text: "Les joueurs qui commencent le match sur le terrain. Les autres sont remplaçants et peuvent entrer pendant le match.",
    },
    refereeDesk: {
      label: "Comment fonctionne une désignation ?",
      text: "Vous proposez un arbitre pour un match. Il accepte ou refuse dans l'application ; un refus remet le match dans la liste à couvrir.",
    },
    registrationDecisions: {
      label: "Que se passe-t-il quand je décide ?",
      text: "Accepter crée la fiche du joueur et prévient la famille par e-mail. « Liste d'attente » garde la demande pour plus tard, sans refus.",
    },
    teamPlaces: {
      label: "À quoi servent les places ?",
      text: "Le nombre de joueurs que l'équipe peut accueillir. Quand elle est pleine, les nouvelles demandes vont en liste d'attente. Laissez vide pour ne pas limiter.",
    },
    classificationPending: {
      label: "Et si je ne connais pas ma classification ?",
      text: "Choisissez « En attente ». Le club ou la fédération la complétera après le passage chez un classificateur.",
    },
    clubChair: {
      label: "Pourquoi parler du fauteuil ?",
      text: "Le club sait ainsi s'il doit vous prêter un fauteuil de sport pour les séances et les matchs.",
    },
    transferMarket: {
      label: "Qu'est-ce que la bourse aux transferts ?",
      text: "Une liste que voient les autres clubs de la fédération, pour trouver des joueurs. Vous n'y êtes que si vous cochez la case.",
    },
  },
  nl: {
    roleClubPresident: {
      label: "Wat kan een clubvoorzitter doen?",
      text: "U beheert de hele club: leden, teams, geld en instellingen. U kunt een deel van het werk aan anderen toevertrouwen.",
    },
    roleCoach: {
      label: "Wat kan een coach doen?",
      text: "U bereidt de trainingen en wedstrijden van uw teams voor, neemt de aanwezigheden op en volgt uw spelers.",
    },
    rolePlayer: {
      label: "Wat kan een speler doen?",
      text: "U ziet uw agenda, laat weten of u komt, laadt uw documenten op en betaalt uw lidgeld.",
    },
    roleGuardian: {
      label: "Wat kan een ouder doen?",
      text: "U doet dat allemaal voor uw kind: op uitnodigingen antwoorden, documenten opladen, betalen.",
    },
    roleReferee: {
      label: "Wat kan een scheidsrechter doen?",
      text: "U krijgt de wedstrijden die u worden toevertrouwd, aanvaardt of weigert ze, en geeft uw beschikbaarheden op.",
    },
    roleFederationPresident: {
      label: "Wat kan een federatievoorzitter doen?",
      text: "U beheert de federatie: clubs, licenties, competities en scheidsrechters. U kunt een deel van het werk toevertrouwen.",
    },
    roleFederationWorker: {
      label: "Wat kan een medewerker van de federatie doen?",
      text: "U werkt voor de federatie, aan de delen die het voorzitterschap u heeft toevertrouwd.",
    },
    structuredReference: {
      label: "Waarvoor dient de gestructureerde mededeling?",
      text: "Neem ze precies over in uw overschrijving. Zo herkent de club uw betaling vanzelf.",
    },
    autoReminders: {
      label: "Wat doen de automatische herinneringen?",
      text: "Er vertrekt vanzelf een e-mail naar de gezinnen die nog niet betaald hebben, op de dagen die u hier kiest. U hoeft niet meer zelf te herinneren.",
    },
    mutualAttestation: {
      label: "Wat is het attest voor het ziekenfonds?",
      text: "Een document dat bewijst dat het lidgeld betaald is. Veel ziekenfondsen betalen een deel terug: het gezin stuurt het naar hen.",
    },
    reservedFunds: {
      label: "Wat zijn bestemde fondsen?",
      text: "Geld dat opzijgezet is voor een vast doel, bijvoorbeeld een gift voor een rolstoel. Het blijft op de rekening maar dient voor niets anders.",
    },
    forecast: {
      label: "Hoe leest u de prognose?",
      text: "Ze vertrekt van het geld van de club vandaag en telt erbij wat gepland is: verwacht lidgeld, aangekondigde uitgaven. Dat is nog geen ontvangen geld.",
    },
    bankReconciliation: {
      label: "Wat betekent de bank afstemmen?",
      text: "Elke lijn van het rekeninguittreksel koppelen aan een ontvangst of uitgave van de club. Dan zeggen de rekeningen hetzelfde als de bank.",
    },
    annualAccounts: {
      label: "Wat doet u met de jaarrekening?",
      text: "De algemene vergadering keurt ze elk jaar goed. Een kleine vzw legt ze daarna neer bij de griffie van de ondernemingsrechtbank.",
    },
    taxReceipt: {
      label: "Waarvoor dient het attest 281.71?",
      text: "Hiermee krijgt de schenker een deel van zijn gift terug via zijn belastingaangifte. De club moet erkend zijn om het af te leveren.",
    },
    rightsLegend: {
      label: "Wat zijn rechten?",
      text: "Elk vakje opent een deel van de club voor deze persoon. Geef alleen wat nodig is: u kunt later meer toevoegen.",
    },
    rightSensitive: {
      label: "Waarom staat dit recht apart?",
      text: "Het toont gezondheids- en beperkingsgegevens. Geef het alleen aan wie het echt nodig heeft, bijvoorbeeld voor de zorg.",
    },
    rightExport: {
      label: "Wat laat de export van het register toe?",
      text: "De ledenlijst met contactgegevens downloaden. Het bestand verlaat dan de toepassing: geef dit recht voorzichtig.",
    },
    roleScope: {
      label: "Wat verandert het bereik?",
      text: "« Alleen eigen teams » beperkt de persoon tot de teams die ze traint. « Alle teams » opent de hele club.",
    },
    docSensitive: {
      label: "Wat is een gevoelig document?",
      text: "Een document over de gezondheid, zoals een medisch attest. Alleen wie daar apart het recht voor heeft, kan het openen.",
    },
    docExpiry: {
      label: "Waarvoor dient de vervaldatum?",
      text: "Op die dag staat het document weer op « Aan te leveren » en krijgt de persoon een herinnering om een nieuw te bezorgen.",
    },
    licenseStatus: {
      label: "Wat betekenen de statussen van een licentie?",
      text: "« Aangevraagd »: de federatie moet nog antwoorden. « Actief »: de speler mag in competitie spelen. « Geschorst » of « Geweigerd »: hij mag niet spelen.",
    },
    classificationStatus: {
      label: "Wat is de classificatie?",
      text: "De klasse van de speler volgens zijn ondersteuningsnood (PF1 of PF2 in powerchair football, punten in hockey), bepaald door een classificeerder. Ze telt mee om een wedstrijdteam samen te stellen.",
    },
    attendanceStatuses: {
      label: "Hoe leest u de aanwezigheidslijst?",
      text: "Het antwoord komt van de speler, de registratie van de coach. « Verontschuldigd »: afwezig maar op tijd verwittigd, dat telt niet als afwezigheid.",
    },
    attendanceAnswer: {
      label: "Waarvoor dient mijn antwoord?",
      text: "Uw antwoord helpt de coach de sessie voor te bereiden. « Onzeker » als u het nog niet weet: u kunt het wijzigen tot de start.",
    },
    lineup: {
      label: "Wat is de opstelling?",
      text: "De spelers die de wedstrijd op het veld beginnen. De anderen zijn wissels en kunnen tijdens de wedstrijd invallen.",
    },
    refereeDesk: {
      label: "Hoe werkt een aanduiding?",
      text: "U stelt een scheidsrechter voor een wedstrijd voor. Hij aanvaardt of weigert in de toepassing; een weigering zet de wedstrijd terug op de lijst.",
    },
    registrationDecisions: {
      label: "Wat gebeurt er als ik beslis?",
      text: "Aanvaarden maakt de spelersfiche aan en verwittigt het gezin per e-mail. « Wachtlijst » bewaart de aanvraag voor later, zonder weigering.",
    },
    teamPlaces: {
      label: "Waarvoor dienen de plaatsen?",
      text: "Het aantal spelers dat het team kan opnemen. Is het vol, dan gaan nieuwe aanvragen naar de wachtlijst. Laat leeg om niet te beperken.",
    },
    classificationPending: {
      label: "En als ik mijn classificatie niet ken?",
      text: "Kies « In afwachting ». De club of federatie vult ze aan na het bezoek bij een classificeerder.",
    },
    clubChair: {
      label: "Waarom de rolstoel vermelden?",
      text: "Zo weet de club of hij u een sportrolstoel moet uitlenen voor trainingen en wedstrijden.",
    },
    transferMarket: {
      label: "Wat is de transferbeurs?",
      text: "Een lijst die de andere clubs van de federatie zien, om spelers te vinden. U staat er alleen op als u het vakje aanvinkt.",
    },
  },
  en: {
    roleClubPresident: {
      label: "What can a club president do?",
      text: "You run the whole club: members, teams, money and settings. You can hand part of the work to others.",
    },
    roleCoach: {
      label: "What can a coach do?",
      text: "You prepare your teams' training sessions and matches, take attendance and follow your players.",
    },
    rolePlayer: {
      label: "What can a player do?",
      text: "You see your calendar, say whether you come, upload your documents and pay your dues.",
    },
    roleGuardian: {
      label: "What can a parent do?",
      text: "You do all this for your child: answer invitations, upload documents, pay.",
    },
    roleReferee: {
      label: "What can a referee do?",
      text: "You receive the matches given to you, accept or decline them, and give your availability.",
    },
    roleFederationPresident: {
      label: "What can a federation president do?",
      text: "You run the federation: clubs, licences, competitions and referees. You can hand part of the work to others.",
    },
    roleFederationWorker: {
      label: "What can a federation worker do?",
      text: "You work for the federation, on the parts its presidency has given you.",
    },
    structuredReference: {
      label: "What is the structured reference for?",
      text: "Copy it exactly into your bank transfer. The club then recognises your payment on its own.",
    },
    autoReminders: {
      label: "What do automatic reminders do?",
      text: "An email goes out on its own to families who have not paid yet, on the days chosen here. You no longer have to chase by hand.",
    },
    mutualAttestation: {
      label: "What is the mutual insurance attestation?",
      text: "A document proving the fee is paid. Many mutual insurers refund part of it: the family sends it to them.",
    },
    reservedFunds: {
      label: "What are earmarked funds?",
      text: "Money set aside for one purpose, for example a gift for a wheelchair. It stays in the account but is used for nothing else.",
    },
    forecast: {
      label: "How do I read the forecast?",
      text: "It starts from the club's money today and adds what is planned: expected fees, announced expenses. It is not money received yet.",
    },
    bankReconciliation: {
      label: "What does reconciling the bank mean?",
      text: "Linking each line of the bank statement to an income or expense of the club. The accounts then say the same as the bank.",
    },
    annualAccounts: {
      label: "What happens to the annual accounts?",
      text: "The general meeting approves them each year. A small non-profit then files them with the registry of the enterprise court.",
    },
    taxReceipt: {
      label: "What is the 281.71 receipt for?",
      text: "It lets the donor get part of the gift back through their tax return. The club must be approved to issue it.",
    },
    rightsLegend: {
      label: "What are rights?",
      text: "Each box opens part of the club to this person. Give only what they need: you can add more later.",
    },
    rightSensitive: {
      label: "Why is this right apart?",
      text: "It shows health and disability information. Give it only to someone who really needs it, for example for care.",
    },
    rightExport: {
      label: "What does exporting the directory allow?",
      text: "Downloading the member list with contact details. The file then leaves the app: give this right with care.",
    },
    roleScope: {
      label: "What does the scope change?",
      text: "« Own teams only » limits the person to the teams they coach. « All teams » opens the whole club.",
    },
    docSensitive: {
      label: "What is a sensitive document?",
      text: "A document about health, such as a medical certificate. Only people with that separate right can open it.",
    },
    docExpiry: {
      label: "What is the expiry date for?",
      text: "On that day the document is back to « To provide » and the person gets a reminder to upload a new one.",
    },
    licenseStatus: {
      label: "What do the licence statuses mean?",
      text: "« Requested »: the federation has yet to answer. « Active »: the player may play in competition. « Suspended » or « Refused »: they may not play.",
    },
    classificationStatus: {
      label: "What is the classification?",
      text: "The player's class according to how much support they need (PF1 or PF2 in powerchair football, points in hockey), set by a classifier. It counts when forming a match team.",
    },
    attendanceStatuses: {
      label: "How do I read the roll call?",
      text: "The answer comes from the player, the check from the coach. « Excused »: absent but warned in time, it does not count as an absence.",
    },
    attendanceAnswer: {
      label: "What is my answer for?",
      text: "Your answer helps the coach prepare the session. « Uncertain » if you do not know yet: you can change it until it starts.",
    },
    lineup: {
      label: "What is the line-up?",
      text: "The players who start the match on the pitch. The others are substitutes and can come on during the match.",
    },
    refereeDesk: {
      label: "How does an appointment work?",
      text: "You propose a referee for a match. They accept or refuse in the app; a refusal puts the match back on the list to cover.",
    },
    registrationDecisions: {
      label: "What happens when I decide?",
      text: "Accepting creates the player's record and tells the family by email. « Waiting list » keeps the request for later, without refusing.",
    },
    teamPlaces: {
      label: "What are places for?",
      text: "How many players the team can take. When it is full, new requests go to the waiting list. Leave empty for no limit.",
    },
    classificationPending: {
      label: "What if I don't know my classification?",
      text: "Choose « Pending ». The club or federation will fill it in after the visit to a classifier.",
    },
    clubChair: {
      label: "Why mention the wheelchair?",
      text: "The club then knows whether to lend you a sports wheelchair for sessions and matches.",
    },
    transferMarket: {
      label: "What is the transfer market?",
      text: "A list the federation's other clubs can see, to find players. You are only on it if you tick the box.",
    },
  },
};

/** The bubble that explains a role, by its name in the database. */
export const roleTip: Record<string, HelpTipId> = {
  club_president: "roleClubPresident",
  coach: "roleCoach",
  player: "rolePlayer",
  guardian: "roleGuardian",
  referee: "roleReferee",
  federation_president: "roleFederationPresident",
  federation_worker: "roleFederationWorker",
};
