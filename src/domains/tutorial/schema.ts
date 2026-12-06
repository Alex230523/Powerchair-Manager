import { z } from "zod";

/**
 * Wave 17 (O1): a short guided tour at the first connection, remembered per
 * account and audience. Since 05/12/2026 every role has its own (the club
 * president and the federation joined), and the important pages have their
 * own short tour too, seen once per account.
 */
export const tutorialAudiences = [
  "coach",
  "player",
  "parent",
  "referee",
  "president",
  "federation",
] as const;
export type TutorialAudience = (typeof tutorialAudiences)[number];
const byRole: Record<string, TutorialAudience> = {
  coach: "coach",
  player: "player",
  guardian: "parent",
  referee: "referee",
  club_president: "president",
  federation_president: "federation",
  federation_worker: "federation",
};
export const tutorialAudience = (
  role: string | null | undefined,
): TutorialAudience | null => (role ? (byRole[role] ?? null) : null);

/** The id of a page's tour: the page and, when it differs by role, the audience (« documents-family »). */
export const pageTourId = z.string().regex(/^[a-z0-9-]{2,60}$/);

export const tutorialCommand = z.discriminatedUnion("action", [
  // The welcome tour: « Passer » or « Terminer » marks it seen; Réglages › Mon compte starts it again.
  z.object({ action: z.literal("seen") }),
  z.object({ action: z.literal("reset") }),
  // The tour of a page: seen once; « Visite de cette page » shows it again without forgetting it.
  z.object({ action: z.literal("pageSeen"), tour: pageTourId }),
  // « Ne plus me proposer de visite »: one switch for every tour.
  z.object({ action: z.literal("toursOff"), off: z.boolean() }),
]);
export type TutorialCommand = z.infer<typeof tutorialCommand>;
