import type { PlatformBanner } from "../domains/console/banner";
import { moduleOfPath } from "../domains/access/rights";
import type { Role } from "../domains/access/policy";
import type { Locale } from "../lib/locale";
import type { IconName } from "./icons";
import type { shellCopy } from "./shell-copy";
import type { SeasonOption, TeamOption } from "../domains/scope/service";
type Copy = (typeof shellCopy)[Locale];
export type Workspace = {
  user: { name: string; email?: string };
  /** Multi-sport, step 6: each space's sport, shown when the person has spaces of several sports. */
  contexts: { id: string; name: string; role: Role; sport?: string }[];
  profiles: {
    id: string;
    mandate_id: string;
    name: string;
    is_default: boolean;
  }[];
  selected?: {
    id: string;
    organization_id: string;
    organization_name: string;
    kind: "club" | "federation";
    /** 12/11/2026: null for a club without a federation. */
    federation_id?: string | null;
    logo_version: string | null;
    disabled_modules?: string[];
    /** B8: approved for tax receipts. */
    tax_approved?: boolean;
    /** Console, step 3: suspended by the platform, read only, with the reason. */
    suspended_at?: string | null;
    suspended_reason?: string;
  };
  permissions: string[];
  fundraisingOpen?: boolean;
  /** 13/11/2026: on the staff of a national team. */
  nationalStaff?: boolean;
  avatarVersion?: string | null;
  seasons?: SeasonOption[];
  teams?: TeamOption[];
  /** Hub, step 1 (06/12/2026): the person may open the platform's hub (« Mes espaces »). */
  operator?: boolean;
  /** Hub, step 5 (09/12/2026): a support access of the platform is open in this context. */
  support?: { id: string; expires_at: string; write: boolean; organization: string } | null;
  /** Hub, step 9 (11/12/2026): the platform's banner (a maintenance, a notice) for this organisation. */
  banner?: PlatformBanner | null;
};
export type NavItem = {
  route: string;
  label: keyof Copy;
  icon: IconName;
  /**
   * Navigation, step 1 (05/12/2026): pages reached from this entry, shown as
   * tabs at the top of each of them (see docs/NAVIGATION.md). The first tab is
   * the entry itself. Each tab already passed the rights check.
   */
  tabs?: NavItem[];
};
export type NavGroup = {
  id: string;
  label: keyof Copy;
  icon: IconName;
  items: NavItem[];
  /** Folded unless it holds the current page ("Plus"). */
  folded?: boolean;
};
/**
 * One menu entry for several related pages: the pages the person may open
 * become tabs. A single page left is a plain entry, under its own name; none
 * left, no entry.
 */
function entry(label: keyof Copy, icon: IconName, pages: NavItem[]): NavItem[] {
  if (pages.length === 0) return [];
  if (pages.length === 1) return [pages[0]];
  return [{ route: pages[0].route, label, icon, tabs: pages }];
}
/**
 * Menu structure. Since wave 10 the menu follows the role: club presidents see
 * every module; coaches see the modules their rights cover; players and
 * guardians see their own space only. Each page still enforces its own
 * permissions server-side.
 *
 * Navigation, step 1 (05/12/2026, docs/NAVIGATION.md): six groups at most,
 * five entries at most per group, each page in one place only; related pages
 * are one entry with tabs (« Compétitions » = Matchs · Tournois · Trophées).
 */
export function menuGroups(state: Workspace | null): NavGroup[] {
  const perms = new Set(state?.permissions ?? []);
  const has = (...p: string[]) => p.some((x) => perms.has(x));
  // 32: the federation's presidency holds every competence; a delegate, those of his roles.
  const fed = (...p: string[]) => role === "federation_president" || has(...p);
  const manager = perms.has("registrations.manage");
  const kind = state?.selected?.kind;
  const role = state?.contexts.find((c) => c.id === state.selected?.id)?.role;
  const member = role === "player" || role === "guardian";
  const registrations: NavItem = {
    route: manager ? "/registrations" : "/registrations/mine",
    label: manager ? "registrations" : "mine",
    icon: "userPlus",
  };
  const item = (route: string, label: keyof Copy, icon: IconName, allowed = true): NavItem[] => (allowed ? [{ route, label, icon }] : []);
  const off = new Set(state?.selected?.disabled_modules ?? []);
  // 12/11/2026: a club without a federation has no transfers, classification, discipline nor circulars to show.
  const affiliated = kind !== "club" || state?.selected?.federation_id !== null;
  const president = kind === "club" && role === "club_president";
  const staff = president || role === "coach";
  // The tournaments and their trophy gallery (the gallery was a button on the tournaments page).
  const tournaments = (allowed = true) => [...item("/tournaments", "tournaments", "trophy", allowed), ...item("/tournaments/trophies", "trophies", "trophy", allowed)];
  const club: NavGroup[] =
    kind === "club" && member
      ? [
          {
            id: "mine",
            label: "groupMyWeek",
            icon: "user",
            items: [
              // 27: the parents' space, every child of every club.
              ...item("/family", "family", "home", role === "guardian"),
              ...item("/players", "myFile", "players"),
              ...item("/calendar", "calendar", "calendar"),
              // Sport Easy, step 3: a player's own figures, a parent's children's.
              ...item("/statistics/mine", "myStats", "chart"),
              // 22: the tasks given to them (A1 sends reminders that lead here).
              ...item("/tasks", "tasks", "clipboardList"),
            ],
          },
          {
            id: "atClub",
            label: "groupAtClub",
            icon: "club",
            items: [...item("/dues", "dues", "dues"), ...item("/documents", "documents", "document"), ...item("/expenses", "myExpenses", "funding"), registrations, ...item("/fundraising", "fundraising", "piggyBank", !!state?.fundraisingOpen)],
          },
          {
            id: "competitions",
            label: "groupCompetitions",
            icon: "trophy",
            items: [
              ...entry("tournaments", "trophy", tournaments()),
              // 12/11/2026: the federation's page (its circulars, tournaments, transfers, clubs).
              ...item("/club/federation", "clubFederation", "landmark", affiliated),
              // Wave 17 (J3): « Visible par les autres clubs », the player's or the parent's choice.
              ...item("/transfers", "transfers", "handshake", affiliated),
            ],
          },
        ]
      : kind === "club"
        ? [
            {
              id: "agenda",
              label: "groupAgenda",
              icon: "calendar",
              items: [
                ...item("/calendar", "calendar", "calendar"),
                // A1: everyone has a to-do (only one's own tasks unless one plans).
                ...item("/tasks", "tasks", "clipboardList"),
                ...item("/trips", "trips", "bus", has("calendar.read", "calendar.manage")),
                // B9: events open to the public (registration by a link).
                ...item("/events", "openEvents", "megaphone", has("calendar.manage", "mandates.manage")),
                ...item("/venues", "halls", "pin", has("calendar.manage")),
              ],
            },
            {
              id: "sport",
              label: "groupSport",
              icon: "team",
              items: [
                ...item("/teams", "teams", "team", has("people.read", "teams.manage") || role === "coach"),
                // 13/11/2026: a coach takes the roll of the teams he coaches, whatever his rights.
                ...item("/attendance", "attendance", "attendance", has("attendance.manage", "calendar.manage") || role === "coach"),
                ...entry("groupCompetitions", "trophy", [...item("/matches", "matches", "trophy", has("calendar.read", "calendar.manage")), ...tournaments()]),
                // Wave 16 (E2): the coaches' exercise sheets.
                ...item("/exercises", "exercises", "clipboardList", staff || has("calendar.manage", "calendar.read")),
                ...item("/statistics", "statistics", "chart", has("attendance.manage", "calendar.manage", "people.read", "teams.manage") || role === "coach"),
              ],
            },
            {
              id: "people",
              label: "groupPeople",
              icon: "players",
              items: [
                ...entry("players", "players", [
                  ...item("/players", "players", "players", has("people.read")),
                  ...item("/players/former", "formerPlayers", "players", has("people.read")),
                  ...item("/classification", "classification", "badgeCheck", affiliated && has("people.read")),
                ]),
                ...item("/coaches", "coaches", "whistle", has("members.read", "mandates.manage")),
                ...(manager ? [registrations] : []),
                ...item("/contacts", "contacts", "message", role === "coach" || has("mandates.manage", "people.manage", "notifications.manage")),
              ],
            },
            {
              id: "money",
              label: "groupMoney",
              icon: "funding",
              items: [
                // « Cotisations » first: the money page opened most often.
                ...item("/dues", "dues", "dues", has("dues.read", "dues.manage")),
                // Wave 17 (N1): one « Finances » page with tabs.
                ...item("/funding", "finances", "funding", has("dues.read", "dues.manage")),
                // Finances ASBL, étape 2 : tout le staff dépose ses notes de frais, droit sur l'argent ou non.
                ...item("/expenses", "myExpenses", "funding"),
                // A2: grants and sponsors in one page, two views.
                ...item("/funding/grants-sponsors", "grantsSponsors", "handshake", has("dues.read", "dues.manage")),
                ...item("/fundraising", "fundraising", "piggyBank", has("dues.read", "dues.manage")),
              ],
            },
            {
              id: "clubGroup",
              label: "groupClub",
              icon: "club",
              items: [
                // Club mails (newsletters, event mails) and their templates (formerly a button on the page).
                ...entry("communication", "megaphone", [
                  ...item("/communication", "communication", "megaphone", has("notifications.manage", "calendar.manage") || role === "coach"),
                  ...item("/communication/templates", "mailTemplates", "document", has("notifications.manage", "calendar.manage") || role === "coach"),
                ]),
                ...item("/documents", "documents", "document"),
                // B6: the public page, widgets, API keys and webhooks.
                ...item("/club/public", "publicPage", "globe", president || has("mandates.manage")),
                // 17: the register of members and the assemblies, for the presidency.
                ...item("/club/association", "association", "landmark", president || has("mandates.manage")),
                ...item("/equipment", "equipment", "wheelchair", has("equipment.manage")),
              ],
            },
            {
              id: "federationGroup",
              label: "groupFederation",
              icon: "landmark",
              items: [
                // 12/11/2026: the federation's page (circulars, tournaments, transfers, discipline, clubs).
                ...item("/club/federation", "clubFederation", "landmark", affiliated),
                // Wave 17 (J3): the transfer market between the federation's clubs.
                ...item("/transfers", "transfers", "handshake", affiliated && has("people.read")),
              ],
            },
          ]
        : kind === "federation" && role === "referee"
          ? [
              {
                id: "federation",
                label: "groupMyMatches",
                icon: "whistle",
                items: [
                  { route: "/referee", label: "refereeSpace", icon: "whistle" },
                  { route: "/calendar", label: "calendar", icon: "calendar" },
                  { route: "/tasks", label: "tasks", icon: "clipboardList" },
                ],
              },
              {
                id: "info",
                label: "groupInfo",
                icon: "megaphone",
                items: [
                  // 33: the circulars (written by communication, read by the referees).
                  ...item("/circulars", "circulars", "megaphone", affiliated),
                  ...entry("tournaments", "trophy", tournaments()),
                  { route: "/venues", label: "venues", icon: "pin" },
                  { route: "/documents", label: "documents", icon: "document" },
                ],
              },
            ]
          : kind === "federation"
            ? [
                /*
                 * 13/11/2026: the federation's entries in five groups, the day first:
                 * Agenda · Clubs et licences · Compétitions · Formation · Administration. 32: each entry by competence.
                 */
                {
                  id: "agenda",
                  label: "groupAgenda",
                  icon: "calendar",
                  items: [
                    { route: "/calendar", label: "calendar", icon: "calendar" },
                    // A1: the federation's own to-do.
                    { route: "/tasks", label: "tasks", icon: "clipboardList" },
                    // 33: the circulars (written by communication, read by the clubs and the referees).
                    ...item("/circulars", "circulars", "megaphone", affiliated),
                    {
                      route: "/documents",
                      label: "documents",
                      icon: "document",
                    },
                    { route: "/venues", label: "venues", icon: "pin" },
                  ],
                },
                {
                  id: "clubs",
                  label: "groupClubsLicences",
                  icon: "club",
                  items: [
                    ...item("/federation/clubs", "federationClubs", "club", fed("federation.licences")),
                    ...item("/federation/teams", "federationTeams", "players", fed("federation.licences")),
                    // The licences and, as a tab, the registry of classifications (International, step 3).
                    ...entry("federationLicenses", "badgeCheck", [
                      ...item("/federation/licenses", "federationLicenses", "badgeCheck", fed("federation.licences", "federation.classification")),
                      ...item("/federation/registry", "registry", "medal", fed("federation.licences", "federation.classification", "federation.competitions", "federation.discipline")),
                    ]),
                    ...item("/federation/affiliations", "affiliations", "landmark", fed("federation.licences", "federation.finance")),
                    ...item("/transfers", "transfers", "handshake", fed("federation.licences")),
                  ],
                },
                {
                  id: "competitions",
                  label: "groupCompetitions",
                  icon: "trophy",
                  items: [
                    ...entry("tournaments", "trophy", tournaments(fed("federation.competitions"))),
                    // 6: the federation's national teams.
                    ...item("/federation/national", "national", "medal", fed("federation.competitions")),
                    ...item("/federation/referees", "designations", "whistle", fed("federation.referees")),
                    // 34: sanctions, appeals and fines; Lot 6: the commission's decisions, as a tab.
                    ...entry("discipline", "shield", [
                      ...item("/federation/discipline", "discipline", "shield", fed("federation.discipline")),
                      ...item("/federation/commission", "commission", "document", fed("federation.licences", "federation.discipline")),
                    ]),
                  ],
                },
                {
                  id: "training",
                  label: "groupTraining",
                  icon: "team",
                  items: [
                    ...item("/federation/courses", "courses", "team", fed("federation.courses")),
                    // 4: the federal library of exercise and tactic sheets.
                    ...item("/exercises", "exercises", "clipboardList", fed("federation.courses")),
                    // Wave 17 (Q1): the federation's own fleet of chairs, lent to the clubs.
                    ...item("/equipment", "equipment", "wheelchair", fed("federation.competitions")),
                  ],
                },
                // 35: the federation as an ASBL: its team, its books, its assembly and its rulebook.
                {
                  id: "finance",
                  label: "groupAdministration",
                  icon: "funding",
                  items: [
                    // 32: the presidency's delegates and their roles.
                    ...item("/federation/team", "federationTeam", "userPlus", role === "federation_president"),
                    ...item("/funding", "finances", "funding", fed("federation.finance")),
                    ...item("/funding/grants-sponsors", "grantsSponsors", "handshake", fed("federation.finance")),
                    ...item("/club/association", "association", "landmark", fed("federation.finance")),
                    // International (05/11/2026): the federation's rulebook (amounts) and country.
                    ...item("/federation/policy", "policy", "globe", fed("federation.licences")),
                  ],
                },
              ]
            : [];
  // Modules the club switched off leave the menu (their routes refuse too).
  const allowed = (i: NavItem) => {
    const m = moduleOfPath(i.route);
    return !m || !off.has(m);
  };
  const shown = (items: NavItem[]) => items.flatMap((i) => (i.tabs ? entry(i.label, i.icon, i.tabs.filter(allowed)) : allowed(i) ? [i] : []));
  // 13/11/2026: the national staff (a club's coach, a federation account) finds its selection, whatever the profile.
  const national: NavGroup[] = state?.nationalStaff
    ? [
        {
          id: "national",
          label: "groupNational",
          icon: "medal",
          items: [{ route: "/national", label: "nationalStaff", icon: "medal" }],
        },
      ]
    : [];
  const groups = [...club.map((g) => ({ ...g, items: shown(g.items) })), ...national].filter((g) => g.items.length > 0);
  if (president) return groups;
  // 12: without a profile chosen, the registrations; « Réglages » is the shell's last entry (settingsItem).
  const admin: NavGroup = {
    id: "admin",
    label: "admin",
    icon: "settings",
    items: !state?.selected && state ? [registrations] : [],
  };
  return [...groups, admin].filter((g) => g.items.length > 0);
}

/**
 * Performance, step 4 bis (09/12/2026, docs/PERFORMANCE.md): a menu entry whose
 * page only redirects is linked straight to where it lands. The redirect cost
 * a whole round trip before the screen began to read its data. The entry keeps
 * its route for the highlight, the counters and the guided tour.
 */
const landings: Record<string, string> = { "/statistics": "/statistics/club" };
export function landing(route: string) {
  return landings[route] ?? route;
}
/** Every page the menu reaches, tabs included (search, tests). */
export function menuPages(groups: NavGroup[]): NavItem[] {
  return groups.flatMap((g) => g.items.flatMap((i) => i.tabs ?? [i]));
}

/**
 * The entry whose tabs include this very page. Only an exact match: a page
 * under a tab (a player's sheet, a tournament) shows no tabs.
 */
export function tabsFor(groups: NavGroup[], route: string): NavItem | undefined {
  return groups.flatMap((g) => g.items).find((i) => i.tabs?.some((t) => t.route === route));
}

/**
 * The bar at the bottom of a phone screen (wave 15, C5): home and three
 * shortcuts taken from the role's own menu (so rights and switched-off
 * modules apply), then "Plus" opens the whole menu.
 * President: calendar, players, dues. Coach: calendar, attendance, players.
 * Player or parent: calendar, my file (or the child's), dues.
 * With a task of one's own open (22), « Tâches » replaces the third.
 */
/**
 * 12: one « Réglages » at the foot of the menu, for every profile, under the
 * groups (no « Plus » group any more). Personal data, the club's identity,
 * members, seasons and modules are categories of Réglages.
 */
export const settingsItem: NavItem = { route: "/settings", label: "settings", icon: "settings" };

export function bottomNav(state: Workspace | null, openTasks = 0): NavItem[] {
  if (!state?.selected) return [];
  const all = menuPages(menuGroups(state));
  const role = state.contexts.find((c) => c.id === state.selected?.id)?.role;
  const wanted =
    role === "club_president"
      ? ["/calendar", "/players", "/dues"]
      : role === "coach"
        ? ["/calendar", "/attendance", "/players"]
        : role === "guardian"
          ? // 27: a parent's first shortcut is the family.
            ["/family", "/calendar", "/dues"]
          : role === "player"
            ? ["/calendar", "/players", "/dues"]
          : null;
  const items = wanted
    ? wanted.map((route) => all.find((i) => i.route === route)).filter((i): i is NavItem => !!i)
    : all.filter((i) => i.route !== "/settings").slice(0, 3);
  // 22: with a task open, « Tâches » takes the last shortcut.
  const tasks = all.find((i) => i.route === "/tasks");
  if (openTasks > 0 && tasks && !items.includes(tasks)) items.splice(Math.min(items.length, 2), 1, tasks);
  const home: NavItem = { route: "", label: "home", icon: "home" };
  return [home, ...items].slice(0, 4);
}
