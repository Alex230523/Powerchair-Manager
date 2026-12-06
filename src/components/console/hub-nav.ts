/**
 * Hub of the platform, step 1 (06/12/2026, docs/HUB-PLATEFORME.md): the side
 * menu of the console. Six groups at most, five entries at most per group
 * (docs/NAVIGATION.md). An entry without `href` is announced as "bientôt" and
 * is not a link: a link to nothing reads as a breakdown.
 */
export type HubGroup = "organizations" | "support" | "money" | "communication" | "technical";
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
  | "announcements"
  | "banner"
  | "releases"
  | "health"
  | "errors"
  | "switches"
  | "operators"
  | "assistant";

export type HubItem = { id: HubEntry; href?: string };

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
  { id: "support", items: [{ id: "tickets", href: "/console/support" }, { id: "accounts" }, { id: "privacy" }] },
  { id: "money", items: [{ id: "billing", href: "/console/billing" }] },
  { id: "communication", items: [{ id: "announcements" }, { id: "banner" }, { id: "releases" }] },
  {
    id: "technical",
    items: [{ id: "health", href: "/console/supervision" }, { id: "errors" }, { id: "switches" }, { id: "operators", href: "/console/operators" }],
  },
];

/** The entry a path belongs to: the organisation's page stays under "Clubs et fédérations". */
export function hubEntryOf(path: string): HubEntry {
  const rest = path.replace(/^\/(fr|nl|en)/, "");
  if (rest === "/console/assistant") return "assistant";
  for (const g of hubGroups) for (const i of g.items) if (i.href && (rest === i.href || rest.startsWith(i.href + "/"))) return i.id;
  return "home";
}
