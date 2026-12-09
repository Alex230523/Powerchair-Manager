import type { Locale } from "@/lib/locale";

/** « Ma demande » (aide intégrée, étape 4): the steps of an application and what comes next, per status. */
export type ApplicationStatus =
  | "draft"
  | "incomplete"
  | "submitted"
  | "review"
  | "accepted"
  | "waiting"
  | "refused"
  | "withdrawn";
type Copy = {
  title: string;
  steps: [string, string, string, string];
  states: Record<"done" | "current" | "todo", string>;
  next: Record<ApplicationStatus, string>;
};

export const applicationStepsCopy: Record<Locale, Copy> = {
  fr: {
    title: "Où en est ma demande ?",
    steps: [
      "Remplir le formulaire",
      "Envoyée au club",
      "Lue par le club",
      "Réponse du club",
    ],
    states: { done: "fait", current: "étape en cours", todo: "à venir" },
    next: {
      draft: "Complétez le formulaire, puis touchez « Soumettre au club ».",
      incomplete:
        "Le club demande un complément : lisez son message dans l’historique, complétez, puis soumettez à nouveau.",
      submitted:
        "Votre demande est bien arrivée. Vous recevez un email à chaque changement.",
      review:
        "Le club lit votre demande. Vous recevez un email dès qu’il répond.",
      accepted:
        "Demande acceptée. Si vous n’avez pas encore d’accès à ce club, un email d’invitation suit : son lien est valable 7 jours.",
      waiting:
        "Le club n’a pas de place pour l’instant : vous êtes sur sa liste d’attente. Il vous prévient si une place se libère.",
      refused:
        "Le club n’a pas pu accepter cette demande. Son message est dans l’historique.",
      withdrawn: "Vous avez retiré cette demande.",
    },
  },
  nl: {
    title: "Hoe ver staat mijn aanvraag?",
    steps: [
      "Het formulier invullen",
      "Verstuurd naar de club",
      "Gelezen door de club",
      "Antwoord van de club",
    ],
    states: { done: "klaar", current: "huidige stap", todo: "nog te komen" },
    next: {
      draft: "Vul het formulier aan en tik daarna op « Indienen bij de club ».",
      incomplete:
        "De club vraagt een aanvulling: lees het bericht in de geschiedenis, vul aan en dien opnieuw in.",
      submitted:
        "Uw aanvraag is goed aangekomen. U krijgt een e-mail bij elke wijziging.",
      review:
        "De club leest uw aanvraag. U krijgt een e-mail zodra hij antwoordt.",
      accepted:
        "Aanvraag aanvaard. Hebt u nog geen toegang tot deze club, dan volgt een uitnodigingsmail: de link is 7 dagen geldig.",
      waiting:
        "De club heeft nu geen plaats: u staat op de wachtlijst. De club verwittigt u als er een plaats vrijkomt.",
      refused:
        "De club kon deze aanvraag niet aanvaarden. Het bericht staat in de geschiedenis.",
      withdrawn: "U hebt deze aanvraag ingetrokken.",
    },
  },
  en: {
    title: "Where does my application stand?",
    steps: [
      "Fill in the form",
      "Sent to the club",
      "Read by the club",
      "The club's answer",
    ],
    states: { done: "done", current: "current step", todo: "to come" },
    next: {
      draft: "Complete the form, then tap « Submit to club ».",
      incomplete:
        "The club asks for more: read its message in the history, complete, then submit again.",
      submitted: "Your application arrived. You get an email at each change.",
      review:
        "The club is reading your application. You get an email as soon as it answers.",
      accepted:
        "Application accepted. If you have no access to this club yet, an invitation email follows: its link is valid for 7 days.",
      waiting:
        "The club has no place for now: you are on its waiting list. It tells you if a place opens.",
      refused:
        "The club could not accept this application. Its message is in the history.",
      withdrawn: "You withdrew this application.",
    },
  },
};
