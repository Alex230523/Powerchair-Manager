import { describe, expect, it } from "vitest";
import {
  cleanName,
  nameKey,
  registryCommand,
} from "../src/domains/competitions/registry";
import { clubCommand } from "../src/domains/competitions/schema";
import { matchBookCopy } from "../src/components/match-book-copy";

describe("Sport Easy, step 6: opponents and competitions", () => {
  it("treats two spellings that differ by case or spaces as one name", () => {
    expect(nameKey("  FC   Lions ")).toBe(nameKey("fc lions"));
    expect(cleanName("  FC   Lions ")).toBe("FC Lions");
    expect(nameKey("FC Lions")).not.toBe(nameKey("FC Lion"));
  });
  it("checks the record commands", () => {
    const id = "6f1b8f7e-3c1a-4b8e-9a52-0d6b2f1c7a10";
    expect(
      registryCommand.parse({ action: "opponent", id, name: "FC Lions" }),
    ).toMatchObject({ city: "", contactEmail: "" });
    expect(() =>
      registryCommand.parse({
        action: "opponent",
        id,
        name: "FC Lions",
        contactEmail: "pas un mail",
      }),
    ).toThrow();
    expect(() =>
      registryCommand.parse({
        action: "competition",
        id,
        name: "X",
        kind: "league",
      }),
    ).toThrow();
    expect(() =>
      registryCommand.parse({
        action: "merge",
        target: "team",
        from: id,
        into: id,
      }),
    ).toThrow();
  });
  it("takes a matchday between 1 and 99, or none", () => {
    const base = {
      action: "create",
      teamId: "6f1b8f7e-3c1a-4b8e-9a52-0d6b2f1c7a10",
      opponent: "FC Lions",
      home: true,
      kind: "league",
      competition: "",
      startsAt: "2026-12-12T14:00",
      venue: "",
      calendarEventId: null,
      notes: "",
    };
    expect(clubCommand.parse({ ...base, matchday: 5 })).toMatchObject({
      matchday: 5,
    });
    expect(clubCommand.parse(base)).not.toHaveProperty("matchday", 5);
    expect(() => clubCommand.parse({ ...base, matchday: 0 })).toThrow();
    expect(() => clubCommand.parse({ ...base, matchday: 100 })).toThrow();
  });
  it("has the same keys in the three languages", () => {
    const keys = (o: object) => Object.keys(o).sort();
    expect(keys(matchBookCopy.nl)).toEqual(keys(matchBookCopy.fr));
    expect(keys(matchBookCopy.en)).toEqual(keys(matchBookCopy.fr));
  });
});
