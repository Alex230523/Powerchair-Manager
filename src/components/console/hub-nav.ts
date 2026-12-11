/**
 * Hub of the platform, step 1 (06/12/2026, docs/HUB-PLATEFORME.md): the side
 * menu of the console. Six groups at most, five entries at most per group
 * (docs/NAVIGATION.md). An entry without `href` is announced as "bientôt" and
 * is not a link: a link to nothing reads as a breakdown.
 */
import type { HubPage } from "@/domains/console/hub-access";
export type HubGroup = "organizations" | "support" | "money" | "communication" | "technical" | "team";
export type HubEntry =
  | "home"
  | "organizations"
  | "requests"
  | "countries"
  | "contacts"
  | "partners"
  | "tickets"
  | "accounts"
  | "privacy"
  | "billing"
  | "unpaid"
  | "discounts"
  | "announcements"
  | "banner"
  | "releases"
  | "health"
  | "journal"
  | "errors"
  | "switches"
  | "operators"
  | "security"
  | "assistant"
  | "search";

export type HubItem = { id: HubEntry; href?: string };

/** Hub, step 4: the page of the rights (hub-access.ts) each entry of the menu opens. */
export const entryPage: Partial<Record<HubEntry, HubPage>> = {
  home: "home",
  organizations: "organizations",
  requests: "requests",
  countries: "countries",
  contacts: "contacts",
  partners: "partners",
  tickets: "support",
  accounts: "accounts",
  billing: "billing",
  unpaid: "billing",
  discounts: "billing",
  health: "supervision",
  journal: "journal",
  errors: "errors",
  switches: "switches",
  announcements: "communication",
  banner: "communication",
  releases: "communication",
  operators: "operators",
  security: "security",
  assistant: "assistant",
};

export const hubHome: HubItem = { id: "home", href: "/console" };

export const hubGroups: { id: HubGroup; items: HubItem[] }[] = [
  {
    id: "organizations",
    items: [
      { id: "organizations", href: "/console/organizations" },
      { id: "requests", href: "/console/requests" },
      { id: "countries", href: "/console/countries" },
      { id: "contacts", href: "/console/contacts" },
      { id: "partners", href: "/console/partners" },
    ],
  },
  { id: "support", items: [{ id: "tickets", href: "/console/support" }, { id: "accounts", href: "/console/accounts" }, { id: "privacy" }] },
  // Hub, step 8: the late invoices and the reductions get their own pages, with the invoices' rights.
  {
    id: "money",
    items: [
      { id: "billing", href: "/console/billing" },
      { id: "unpaid", href: "/console/unpaid" },
      { id: "discounts", href: "/console/discounts" },
    ],
  },
  // Hub, step 9: announcements, banner and « Nouveautés », with the rights of the page « communication ».
  {
    id: "communication",
    items: [
      { id: "announcements", href: "/console/announcements" },
      { id: "banner", href: "/console/banner" },
      { id: "releases", href: "/console/releases" },
    ],
  },
  // Hub, step 7: the journal gets its own entry; the managers and their rights move to their own group (five entries at most).
  {
    id: "technical",
    items: [
      { id: "health", href: "/console/supervision" },
      { id: "journal", href: "/console/journal" },
      { id: "errors", href: "/console/errors" },
      { id: "switches", href: "/console/switches" },
    ],
  },
  { id: "team", items: [{ id: "operators", href: "/console/operators" }, { id: "security", href: "/console/security" }] },
];

/** The entry a path belongs to: the organisation's page stays under "Clubs et fédérations". */
export function hubEntryOf(path: string): HubEntry {
  const rest = path.replace(/^\/(fr|nl|en)/, "");
  if (rest === "/console/assistant") return "assistant";
  if (rest === "/console/search") return "search";
  for (const g of hubGroups) for (const i of g.items) if (i.href && (rest === i.href || rest.startsWith(i.href + "/"))) return i.id;
  return "home";
}
