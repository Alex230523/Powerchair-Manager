import type { Locale } from "@/lib/locale";
import type { TutorialAudience } from "@/domains/tutorial/schema";

/**
 * 05/12/2026: the short tour of an important page, opened the first time a
 * person comes to it, once per account. It never opens over the welcome
 * tour, and « Visite guidée de cette page » (top bar) shows it again.
 *
 * A step points at an element marked `data-tour` (PageHeader, Tabs and the
 * main buttons of a page carry one, see docs/AIDE.md), never at a class or a
 * place in the menu, so that moving a block does not break its tour. A step
 * whose element is missing still shows, without the outline.
 */
type T3 = Record<Locale, string>;
export type PageTourStep = { target: string; title: T3; text: T3 };
export type PageTour = {
  /** Kept in user_page_tour: letters, digits and dashes. */
  id: string;
  /** The page, without the language (« /documents »); a tour is for that page only, not its sub-pages. */
  route: string;
  audiences: readonly TutorialAudience[];
  steps: PageTourStep[];
};

const at = (name: string) => `[data-tour="${name}"]`;
const everyone = [
  "president",
  "coach",
  "player",
  "parent",
  "referee",
  "federation",
] as const;

const help: PageTourStep = {
  target: at("help"),
  title: {
    fr: "L'aide de la page",
    nl: "De hulp bij de pagina",
    en: "Help for this page",
  },
  text: {
    fr: "Le point d'interrogation, en haut, explique pas à pas ce qu'on fait ici. Le panneau, à côté, remontre cette visite.",
    nl: "Het vraagteken bovenaan legt stap voor stap uit wat u hier doet. Het wegwijzertje ernaast toont deze rondleiding opnieuw.",
    en: "The question mark, at the top, explains step by step what you do here. The signpost next to it shows this tour again.",
  },
};

export const pageTours: PageTour[] = [
  {
    id: "documents",
    route: "/documents",
    audiences: everyone,
    steps: [
      {
        target: at("page-header"),
        title: {
          fr: "Les documents",
          nl: "De documenten",
          en: "The documents",
        },
        text: {
          fr: "Tous les documents du club au même endroit. Ce que le club vous demande est marqué « À fournir ».",
          nl: "Alle documenten van de club op één plaats. Wat de club u vraagt, staat als « Te bezorgen ».",
          en: "All the club's documents in one place. What the club asks you for is marked « To provide ».",
        },
      },
      {
        target: at("page-tabs"),
        title: {
          fr: "Dossiers ou liste",
          nl: "Mappen of lijst",
          en: "Folders or list",
        },
        text: {
          fr: "« Dossiers » range les documents comme sur un ordinateur. « Liste détaillée » permet de chercher par nom.",
          nl: "« Mappen » ordent de documenten zoals op een computer. Met « Gedetailleerde lijst » zoekt u op naam.",
          en: "« Folders » sorts the documents as on a computer. « Detailed list » lets you search by name.",
        },
      },
      help,
    ],
  },
];

/** The tour of this page for this audience, if there is one. */
export function pageTourFor(
  path: string,
  audience: TutorialAudience | null,
): PageTour | null {
  if (!audience) return null;
  const route = path.replace(/^\/(fr|nl|en)(?=\/|$)/, "") || "/";
  return (
    pageTours.find(
      (t) => t.route === route && t.audiences.includes(audience),
    ) ?? null
  );
}
