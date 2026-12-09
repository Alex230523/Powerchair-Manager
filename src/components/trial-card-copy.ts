import type { Locale } from "@/lib/locale";

/** « Votre essai » (aide intégrée, étape 4): the free trial of a club without a federation, on its home. */
export const trialCardCopy: Record<
  Locale,
  {
    title: string;
    titleOne: string;
    lastDay: string;
    text: string;
    link: string;
  }
> = {
  fr: {
    title: "Votre essai gratuit : encore {n} jours",
    titleOne: "Votre essai gratuit : encore 1 jour",
    lastDay: "Votre essai gratuit se termine aujourd’hui",
    text: "L’essai se termine le {day}. Ensuite, l’abonnement continue sans démarche de votre part : {price}.",
    link: "Voir mon abonnement",
  },
  nl: {
    title: "Uw gratis proef: nog {n} dagen",
    titleOne: "Uw gratis proef: nog 1 dag",
    lastDay: "Uw gratis proef eindigt vandaag",
    text: "De proef eindigt op {day}. Daarna loopt het abonnement door zonder dat u iets moet doen: {price}.",
    link: "Mijn abonnement bekijken",
  },
  en: {
    title: "Your free trial: {n} days left",
    titleOne: "Your free trial: 1 day left",
    lastDay: "Your free trial ends today",
    text: "The trial ends on {day}. Then the subscription goes on with nothing to do on your side: {price}.",
    link: "See my subscription",
  },
};
