import { z } from "zod";

/** Console, step 1 (05/11/2026): pure parts, shared with the screens. */
export const operatorRoles = ["owner", "support", "finance", "readonly"] as const;
export type OperatorRole = (typeof operatorRoles)[number];
const president = {
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.email().max(254),
};
/** Hub, step 2 (06/12/2026): a federation or a club created from the screen, its first president invited. */
export const createOrganization = z
  .object({
    action: z.literal("createOrganization"),
    kind: z.enum(["club", "federation"]),
    /**
     * Multi-sport, step 6: the sport of the new organisation, among those
     * open in its country. A club put in a federation plays the federation's:
     * left out, it is taken from the federation; another one is refused.
     */
    sport: z.string().regex(/^[a-z][a-z_]{1,39}$/).nullable().default(null),
    name: z.string().trim().min(2).max(120),
    countryCode: z.string().regex(/^[A-Z]{2}$/),
    city: z.string().trim().max(80).default(""),
    contactEmail: z.union([z.literal(""), z.email().max(254)]).default(""),
    /** A club only: the federation receives an affiliation request, and decides. */
    federationId: z.uuid().nullable().default(null),
    president: z.object(president),
    /** Hub, step 3: the prospect's card that became this organisation (« Devenu client »). */
    contactId: z.uuid().nullable().default(null),
  })
  .refine((v) => v.kind === "club" || !v.federationId, { path: ["federationId"], message: "FEDERATION_FOR_CLUB_ONLY" });
export const consoleCommand = z.discriminatedUnion("action", [
  createOrganization,
  /** Hub, step 2: the first president of an organisation that has none; the earlier platform link stops. */
  z.object({ action: z.literal("invitePresident"), organizationId: z.uuid(), ...president }),
  z.object({ action: z.literal("resendInvitation"), id: z.uuid() }),
  z.object({ action: z.literal("cancelInvitation"), id: z.uuid() }),
  z.object({ action: z.literal("note"), organizationId: z.uuid(), text: z.string().trim().min(1).max(2000) }),
  z.object({ action: z.literal("addOperator"), email: z.email().max(200), role: z.enum(operatorRoles) }),
  z.object({ action: z.literal("revokeOperator"), userId: z.string().min(1).max(100) }),
  /** Step 3: the organisation becomes read only for its members, with the reason they read. */
  z.object({ action: z.literal("suspend"), organizationId: z.uuid(), reason: z.string().trim().min(5).max(500) }),
  z.object({ action: z.literal("reinstate"), organizationId: z.uuid() }),
  /** Step 3b: open the organisation as its president for a while, with a reason the presidency reads. */
  /** Hub, step 5: read only unless « write » is ticked, with a second reason. */
  z.object({
    action: z.literal("borrow"),
    organizationId: z.uuid(),
    reason: z.string().trim().min(5).max(500),
    minutes: z.number().int().min(5).max(120).default(30),
    write: z.boolean().default(false),
    writeReason: z.string().trim().max(500).default(""),
  }),
  z.object({ action: z.literal("borrowEnd"), id: z.uuid() }),
  /** Series D: the presidency is told of the probable duplicates of identity in its club (never merged by the platform). */
  z.object({ action: z.literal("duplicatesNotify"), organizationId: z.uuid() }),
]);
/** Series D: the console asks a session younger than this (hours); PFM_OPERATOR_SESSION_HOURS. */
export const operatorSessionHours = (env: Record<string, string | undefined> = process.env) => {
  const h = Number(env.PFM_OPERATOR_SESSION_HOURS ?? "12");
  return Number.isFinite(h) && h >= 1 && h <= 168 ? h : 12;
};
/** Series D: a key to review: never used after 30 days, unused for 60 days, or older than 180 days. */
export const keyReview = (k: { created_at: string | Date; last_used_at: string | Date | null }, now = new Date()): "unused" | "idle" | "old" | null => {
  const age = (now.getTime() - new Date(k.created_at).getTime()) / 86400000;
  if (age > 180) return "old";
  if (!k.last_used_at) return age > 30 ? "unused" : null;
  return (now.getTime() - new Date(k.last_used_at).getTime()) / 86400000 > 60 ? "idle" : null;
};
/** Series D: the checklist of an organisation's first steps on the platform. */
export const onboardingSteps = { club: ["president", "dpa", "identity", "season", "team", "players", "match", "subscription", "paid"], federation: ["president", "identity", "clubs", "policy", "season", "competition", "subscription", "paid"] } as const;
export type OnboardingStep = (typeof onboardingSteps)[keyof typeof onboardingSteps][number];
export type ConsoleCommand = z.infer<typeof consoleCommand>;
/** Series E: a country added or renamed by the owner (ISO 3166-1 alpha-2, ISO 4217). */
export const countryCommand = z.object({
  action: z.literal("country"),
  code: z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/),
  name_fr: z.string().trim().min(2).max(80),
  name_nl: z.string().trim().min(2).max(80),
  name_en: z.string().trim().min(2).max(80),
  currency: z.string().trim().toUpperCase().regex(/^[A-Z]{3}$/).default("EUR"),
  sort: z.number().int().min(1).max(999).default(100),
});
export type CountryCommand = z.infer<typeof countryCommand>;
