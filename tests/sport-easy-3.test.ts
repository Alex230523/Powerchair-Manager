import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { playerLines, playerTable } from "../src/domains/statistics/game-math";
import {
  playerStatsCopy,
  tableColumns,
} from "../src/components/player-stats-copy";
import { shellCopy } from "../src/components/shell-copy";
import { menuGroups } from "../src/components/menu";

/** Sport Easy, step 3 (docs/SPORT-EASY.md): the players' table and « Mes statistiques ». */
const row = (
  profile: string,
  match: string,
  day: string,
  our: number,
  their: number,
  x: Partial<{ goals: number; assists: number; minutes: number }> = {},
) => ({
  profile_id: profile,
  full_name: profile.toUpperCase(),
  team: "Lions",
  starter: true,
  minutes: 40,
  goals: 0,
  assists: 0,
  yellow_cards: 0,
  red_card: false,
  match_id: match,
  starts_at: `${day}T15:00`,
  our,
  their,
  ...x,
});

describe("players' table", () => {
  it("counts each player's wins, draws and losses and his last five results, oldest first", () => {
    const lines = playerLines([
      row("a", "6", "2026-10-06", 1, 0),
      row("a", "1", "2026-10-01", 3, 1),
      row("a", "2", "2026-10-02", 2, 2),
      row("a", "3", "2026-10-03", 0, 1),
      row("a", "4", "2026-10-04", 1, 1),
      row("a", "5", "2026-10-05", 0, 4),
      row("b", "1", "2026-10-01", 3, 1, { goals: 2 }),
    ]);
    const a = lines.find((l) => l.profile === "a")!;
    expect([a.matches, a.won, a.drawn, a.lost]).toEqual([6, 2, 2, 2]);
    expect(a.form).toEqual(["D", "L", "D", "L", "W"]);
    expect(lines.find((l) => l.profile === "b")).toMatchObject({
      won: 1,
      drawn: 0,
      lost: 0,
      form: ["W"],
      goals: 2,
    });
  });
  it("sorts by goals, then assists, then matches, then name", () => {
    const lines = playerLines([
      row("c", "1", "2026-10-01", 1, 0, { goals: 1 }),
      row("b", "1", "2026-10-01", 1, 0, { goals: 1, assists: 1 }),
      row("a", "1", "2026-10-01", 1, 0),
    ]);
    expect(playerTable(lines).map((l) => l.profile)).toEqual(["b", "c", "a"]);
  });
  it("explains every short heading in the three languages", () => {
    for (const l of ["fr", "nl", "en"] as const)
      for (const k of tableColumns) {
        expect(playerStatsCopy[l].short[k], `${l} ${k}`).toBeTruthy();
        expect(playerStatsCopy[l].long[k], `${l} ${k}`).toBeTruthy();
      }
  });
});

describe("« Mes statistiques »", () => {
  it("is in the menu of a player and of a parent, named in the three languages", () => {
    for (const role of ["player", "guardian"]) {
      const groups = menuGroups({
        selected: {
          id: "m",
          kind: "club",
          organization_id: "o",
          federation_id: "f",
          disabled_modules: [],
        },
        contexts: [{ id: "m", role }],
        permissions: [],
      } as unknown as Parameters<typeof menuGroups>[0]);
      expect(groups.flatMap((g) => g.items.map((i) => i.route))).toContain(
        "/statistics/mine",
      );
    }
    for (const l of ["fr", "nl", "en"] as const)
      expect(shellCopy[l].myStats).toBeTruthy();
  });
  it("keeps the name column fixed and the legend under the table", () => {
    const css = readFileSync("src/app/pages.css", "utf8");
    expect(css).toContain(".data-table.sticky-first tr > :first-child");
    expect(css).toContain(".column-legend");
    expect(css).toContain(".filter-pills button");
  });
});
