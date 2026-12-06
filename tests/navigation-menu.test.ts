import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  bottomNav,
  menuGroups,
  menuPages,
  tabsFor,
  type Workspace,
} from "../src/components/menu";
import { permissions, type Role } from "../src/domains/access/policy";
import { shellCopy } from "../src/components/shell-copy";

/** Navigation, step 1 (docs/NAVIGATION.md): the rules of the menu, for every profile. */
function workspace(
  role: Role,
  kind: "club" | "federation" = "club",
  federationId: string | null = "f",
): Workspace {
  return {
    user: { name: "X" },
    contexts: [{ id: "m", name: "Org", role }],
    profiles: [],
    selected: {
      id: "m",
      organization_id: "o",
      organization_name: "Org",
      kind,
      federation_id: federationId,
      logo_version: null,
    },
    permissions: permissions(role, []),
    fundraisingOpen: true,
  };
}
const profiles: [string, Workspace][] = [
  ["club president", workspace("club_president")],
  ["coach", workspace("coach")],
  ["player", workspace("player")],
  ["guardian", workspace("guardian")],
  ["federation president", workspace("federation_president", "federation")],
  ["referee", workspace("referee", "federation")],
];

describe("navigation, step 1", () => {
  it.each(profiles)(
    "keeps the %s's menu short: six groups, five entries each",
    (_, w) => {
      const groups = menuGroups(w);
      expect(groups.length).toBeLessThanOrEqual(6);
      for (const g of groups)
        expect(g.items.length, g.id).toBeLessThanOrEqual(5);
    },
  );

  it.each(profiles)("puts each page in one place only for the %s", (_, w) => {
    const routes = menuPages(menuGroups(w)).map((i) => i.route);
    expect(routes.length).toBe(new Set(routes).size);
  });

  it("joins matches, tournaments and trophies into « Compétitions », as tabs", () => {
    const groups = menuGroups(workspace("club_president"));
    const sport = groups.find((g) => g.id === "sport")!;
    const competitions = sport.items.find(
      (i) => i.label === "groupCompetitions",
    )!;
    expect(competitions.tabs!.map((t) => t.route)).toEqual([
      "/matches",
      "/tournaments",
      "/tournaments/trophies",
    ]);
    expect(tabsFor(groups, "/tournaments/trophies")).toBe(competitions);
    // A page under a tab (one tournament) shows no tabs.
    expect(tabsFor(groups, "/tournaments/abc")).toBeUndefined();
  });

  it("gives one entry its own name when a single page of it is allowed", () => {
    // A referee sees the tournaments with their gallery, but no matches.
    const pages = menuGroups(workspace("referee", "federation")).flatMap(
      (g) => g.items,
    );
    expect(pages.find((i) => i.route === "/tournaments")?.label).toBe(
      "tournaments",
    );
    // A club without a federation: no classification tab under « Joueurs ».
    const players = menuGroups(workspace("club_president", "club", null))
      .flatMap((g) => g.items)
      .find((i) => i.route === "/players")!;
    expect(players.tabs!.map((t) => t.route)).toEqual([
      "/players",
      "/players/former",
    ]);
  });

  it("drops the tabs of a module the club switched off", () => {
    const w = workspace("club_president");
    w.selected!.disabled_modules = ["communication"];
    expect(menuPages(menuGroups(w)).map((i) => i.route)).not.toContain(
      "/communication/templates",
    );
  });

  it("keeps the phone bar's shortcuts", () => {
    expect(bottomNav(workspace("club_president")).map((i) => i.route)).toEqual([
      "",
      "/calendar",
      "/players",
      "/dues",
    ]);
    expect(bottomNav(workspace("coach")).map((i) => i.route)).toEqual([
      "",
      "/calendar",
      "/attendance",
    ]);
  });

  it("names every new entry in the three languages, and shows the tabs in the shell", () => {
    for (const k of [
      "formerPlayers",
      "trophies",
      "mailTemplates",
      "groupMyWeek",
      "groupMyMatches",
      "groupInfo",
      "sectionTabs",
    ] as const)
      for (const l of ["fr", "nl", "en"] as const)
        expect(shellCopy[l][k], `${l} ${k}`).toBeTruthy();
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain('className="finance-nav section-tabs"');
    expect(shell).toContain("menuPages(groups)");
    expect(readFileSync("docs/NAVIGATION.md", "utf8")).toContain(
      "Six groupes au plus",
    );
  });
});
