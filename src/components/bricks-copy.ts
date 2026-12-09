import type { Locale } from "@/lib/locale";

/**
 * Navigation, step 2 (06/12/2026): the words of the shared tidying bricks
 * (« Plus d'actions », « Filtrer », the folding block), the same on every screen.
 */
export const bricksCopy: Record<Locale, { more: string; filter: string; filters: string; active: (n: number) => string; clear: string }> = {
  fr: {
    more: "Plus d'actions",
    filter: "Filtrer",
    filters: "Filtres",
    active: (n) => (n === 1 ? "1 filtre actif" : `${n} filtres actifs`),
    clear: "Effacer les filtres",
  },
  nl: {
    more: "Meer acties",
    filter: "Filteren",
    filters: "Filters",
    active: (n) => (n === 1 ? "1 actieve filter" : `${n} actieve filters`),
    clear: "Filters wissen",
  },
  en: {
    more: "More actions",
    filter: "Filter",
    filters: "Filters",
    active: (n) => (n === 1 ? "1 active filter" : `${n} active filters`),
    clear: "Clear filters",
  },
};
