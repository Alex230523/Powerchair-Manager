/**
 * Hub, step 4 (07/12/2026): what each role of the operators may do, page by
 * page: nothing, read, or change. Pure, shared with the screens.
 *
 * The owner has everything and cannot be limited. The three other roles start
 * from the defaults below, which repeat exactly what the console allowed before
 * this step, so nothing moves until an owner changes a box. Some boxes are
 * capped: managing the operators and their rights stays with the owners, and
 * the home page and « Droits et sécurité » stay readable by every operator, who
 * must be able to reach their own double authentication.
 */
import type { OperatorRole } from "./schema";

export const hubPages = [
  "home",
  "organizations",
  "requests",
  "countries",
  "contacts",
  "partners",
  "support",
  "accounts",
  "billing",
  "supervision",
  "journal",
  "errors",
  "switches",
  "communication",
  "operators",
  "security",
  "assistant",
] as const;
export type HubPage = (typeof hubPages)[number];
export const accessLevels = ["none", "read", "write"] as const;
export type AccessLevel = (typeof accessLevels)[number];
export const limitedRoles = ["support", "finance", "readonly"] as const;
export type LimitedRole = (typeof limitedRoles)[number];
export type HubAccess = Record<HubPage, AccessLevel>;

const rank: Record<AccessLevel, number> = { none: 0, read: 1, write: 2 };
export const atLeast = (have: AccessLevel, want: AccessLevel) =>
  rank[have] >= rank[want];

/** Lowest and highest level a limited role may receive on a page. */
export const pageBounds: Record<HubPage, [AccessLevel, AccessLevel]> = {
  home: ["read", "read"],
  organizations: ["none", "write"],
  requests: ["none", "write"],
  countries: ["none", "write"],
  contacts: ["none", "write"],
  partners: ["none", "write"],
  support: ["none", "write"],
  accounts: ["none", "write"],
  billing: ["none", "write"],
  supervision: ["none", "write"],
  // Hub, step 7: the journal is read, never changed; the errors and mails, the switches can be.
  journal: ["none", "read"],
  errors: ["none", "write"],
  switches: ["none", "write"],
  // Hub, step 9: announcements, banner and « Nouveautés ».
  communication: ["none", "write"],
  operators: ["none", "read"],
  security: ["read", "read"],
  assistant: ["none", "read"],
};
const all = (level: AccessLevel): HubAccess =>
  Object.fromEntries(hubPages.map((p) => [p, level])) as HubAccess;
const capped = (page: HubPage, level: AccessLevel): AccessLevel => {
  const [low, high] = pageBounds[page];
  return rank[level] < rank[low]
    ? low
    : rank[level] > rank[high]
      ? high
      : level;
};
const withBounds = (a: HubAccess) =>
  Object.fromEntries(hubPages.map((p) => [p, capped(p, a[p])])) as HubAccess;

/** Before step 4: support changed the organisations and the support desk, finance the money, the rest was read only. */
export const defaultAccess: Record<LimitedRole, HubAccess> = {
  support: withBounds({
    ...all("read"),
    organizations: "write",
    requests: "write",
    contacts: "write",
    support: "write",
    // Hub, step 5: the support desk handles the accounts (reset link, lock, deactivation).
    accounts: "write",
    // Hub, step 7: « je n'ai pas reçu le mail » arrives at the support desk, which sends it again.
    errors: "write",
    // Hub, step 9: the support desk tells the clubs (a maintenance, a change); finance and read only read.
    communication: "write",
  }),
  finance: withBounds({
    ...all("read"),
    partners: "write",
    billing: "write",
    supervision: "write",
    // Hub, step 7: finance followed the mails with the supervision; a cut module stays an owner's decision.
    errors: "write",
    switches: "read",
  }),
  readonly: withBounds(all("read")),
};
export const ownerAccess: HubAccess = all("write");

export type AccessOverride = { role: string; page: string; level: string };
const isPage = (p: string): p is HubPage =>
  (hubPages as readonly string[]).includes(p);
const isLevel = (l: string): l is AccessLevel =>
  (accessLevels as readonly string[]).includes(l);
/** The effective rights of a role: the owner's choices over the defaults, always within the bounds. */
export function accessOf(
  role: OperatorRole,
  overrides: AccessOverride[],
): HubAccess {
  if (role === "owner") return { ...ownerAccess };
  const out = { ...defaultAccess[role] };
  for (const o of overrides)
    if (o.role === role && isPage(o.page) && isLevel(o.level))
      out[o.page] = capped(o.page, o.level);
  return out;
}
/** Is this box one an owner may change? */
export const editable = (page: HubPage) =>
  pageBounds[page][0] !== pageBounds[page][1];
export const allowedLevels = (page: HubPage) =>
  accessLevels.filter(
    (l) =>
      rank[l] >= rank[pageBounds[page][0]] &&
      rank[l] <= rank[pageBounds[page][1]],
  );
