import { describe, it, expect } from "vitest";
import {
  nextTurn,
  rotationCommand,
  rotationKey,
} from "../src/domains/tasks/rotation";

/** Sport Easy, step 5 (docs/SPORT-EASY.md): who takes the next turn of a rotating task. */
describe("rotating tasks", () => {
  const members = ["ana", "ben", "cleo"];
  it("goes through the list in order when nobody has had a turn", () => {
    expect(nextTurn(members, new Map(), new Map(), new Set(), 1)).toEqual([
      "ana",
    ]);
    expect(nextTurn(members, new Map(), new Map(), new Set(), 2)).toEqual([
      "ana",
      "ben",
    ]);
  });
  it("gives the turn to the fewest turns, then to the oldest last turn", () => {
    const turns = new Map([
      ["ana", 2],
      ["ben", 1],
      ["cleo", 1],
    ]);
    const last = new Map([
      ["ben", "2026-12-10"],
      ["cleo", "2026-12-03"],
    ]);
    expect(nextTurn(members, turns, last, new Set(), 1)).toEqual(["cleo"]);
  });
  it("skips whoever said he will be absent, and gives nobody when all are", () => {
    expect(
      nextTurn(members, new Map(), new Map(), new Set(["ana"]), 1),
    ).toEqual(["ben"]);
    expect(
      nextTurn(members, new Map(), new Map(), new Set(members), 1),
    ).toEqual([]);
  });
  it("keys one task per rotation and event, and checks the form", () => {
    expect(rotationKey("r", "e")).toBe("rotation:r:e");
    const base = {
      action: "save",
      teamId: crypto.randomUUID(),
      title: "Goûter",
      members: [crypto.randomUUID()],
    };
    expect(rotationCommand.parse(base)).toMatchObject({
      perEvent: 1,
      eventKinds: [],
      id: null,
    });
    expect(() => rotationCommand.parse({ ...base, members: [] })).toThrow();
    expect(() => rotationCommand.parse({ ...base, perEvent: 6 })).toThrow();
    expect(() =>
      rotationCommand.parse({ ...base, eventKinds: ["party"] }),
    ).toThrow();
  });
});
