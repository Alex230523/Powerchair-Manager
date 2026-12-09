import { sportOf } from "../sports/catalogue";
import { drafts, type Draft } from "./drafts";
import { draftTerms, moreDrafts } from "./drafts-more";

/**
 * Multi-sport, step 8b (docs/MULTI-SPORT.md §6): the chapters and the lexicon
 * a federation may adopt are written for one sport. Those of powerchair
 * football (FIPFA laws) are never proposed to another sport: until its own
 * are written and checked, its federation writes its guide itself.
 */
export function proposedFor(sport: string | null | undefined): {
  chapters: Draft[];
  terms: typeof draftTerms;
} {
  return sportOf(sport).code === "powerchair_football"
    ? { chapters: [...drafts, ...moreDrafts], terms: draftTerms }
    : { chapters: [], terms: [] };
}
