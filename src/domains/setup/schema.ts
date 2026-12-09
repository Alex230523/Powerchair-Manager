import { z } from "zod";

/**
 * Getting started of a new club (wave 15, C3). Each step is computed from the
 * club's data, never ticked by hand; "Commencer" opens the form that does it.
 * The club's palette (prompt 2.9) is the ninth step. Multi-sport, step 6:
 * « Votre sport » comes first, already done (the sport is chosen when the
 * club is created); it shows what the sport sets.
 */
export const setupSteps = ["sport", "identity", "season", "team", "coach", "players", "dues", "modules", "presence", "palette"] as const;
export type SetupStep = (typeof setupSteps)[number];
export const setupLinks: Record<SetupStep, string> = {
  sport: "/settings/club#club-identity-title",
  identity: "/settings/club#club-identity-title",
  season: "/settings/seasons",
  team: "/teams",
  coach: "/access#access-invite",
  players: "/players?import=1",
  dues: "/settings/money#settings-dues-title",
  modules: "/settings/organisation#settings-modules",
  presence: "/settings/activities#settings-presence",
  palette: "/settings/club#settings-appearance",
};
export const setupIcons = {
  sport: "wheelchair",
  identity: "club",
  season: "calendar",
  team: "team",
  coach: "whistle",
  players: "players",
  dues: "dues",
  modules: "settings",
  presence: "attendance",
  palette: "settings",
} as const satisfies Record<SetupStep, string>;
export type SetupState = { steps: { id: SetupStep; done: boolean }[]; hidden: boolean };
export const setupDone = (s: SetupState) => s.steps.filter((x) => x.done).length;
/** The card shows until every step is done, unless the president hid it. */
export const setupShown = (s: SetupState) => !s.hidden && setupDone(s) < s.steps.length;
export const setupCommand = z.object({ action: z.literal("setupHidden"), hidden: z.boolean() });
