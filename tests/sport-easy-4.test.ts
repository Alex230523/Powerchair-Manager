import { describe, it, expect } from "vitest";
import {
  tallyVotes,
  voteClosesAt,
  voteOpen,
  matchVoteCommand,
} from "../src/domains/competitions/match-vote";
import { playerLines } from "../src/domains/statistics/game-math";

/** Sport Easy, step 4 (docs/SPORT-EASY.md): the man of the match and the coach's marks. */
describe("man of the match", () => {
  const kickOff = "2026-12-05T14:00:00Z";
  it("opens the vote once the match is played, for three days after kick-off", () => {
    expect(voteClosesAt(kickOff).toISOString()).toBe(
      "2026-12-08T14:00:00.000Z",
    );
    expect(
      voteOpen(
        { status: "played", starts_at: kickOff },
        new Date("2026-12-06T10:00:00Z"),
      ),
    ).toBe(true);
    expect(
      voteOpen(
        { status: "scheduled", starts_at: kickOff },
        new Date("2026-12-06T10:00:00Z"),
      ),
    ).toBe(false);
    expect(
      voteOpen(
        { status: "played", starts_at: kickOff },
        new Date("2026-12-08T14:00:00Z"),
      ),
    ).toBe(false);
  });
  it("elects the most voted, ties shared, nobody without a vote", () => {
    expect(tallyVotes([]).mvp).toEqual([]);
    const t = tallyVotes([
      { voted_profile_id: "a" },
      { voted_profile_id: "b" },
      { voted_profile_id: "a" },
      { voted_profile_id: "b" },
      { voted_profile_id: "c" },
    ]);
    expect(t.mvp.sort()).toEqual(["a", "b"]);
    expect(t.count.get("c")).toBe(1);
  });
  it("accepts a mark from 1 to 10, or none", () => {
    const base = { action: "rate", matchId: crypto.randomUUID() };
    expect(() =>
      matchVoteCommand.parse({
        ...base,
        ratings: [{ profileId: crypto.randomUUID(), rating: 11 }],
      }),
    ).toThrow();
    expect(() =>
      matchVoteCommand.parse({
        ...base,
        ratings: [{ profileId: crypto.randomUUID(), rating: 0 }],
      }),
    ).toThrow();
    expect(
      matchVoteCommand.parse({
        ...base,
        ratings: [{ profileId: crypto.randomUUID(), rating: null }],
      }).action,
    ).toBe("rate");
  });
  it("counts the elections and averages the marks given", () => {
    const row = {
      profile_id: "a",
      full_name: "A",
      team: "Lions",
      starter: true,
      minutes: 40,
      goals: 0,
      assists: 0,
      yellow_cards: 0,
      red_card: false,
    };
    const [l] = playerLines([
      { ...row, mvp: true, rating: 8 },
      { ...row, mvp: false, rating: 6 },
      { ...row, mvp: true, rating: null },
      { ...row, rating: 7 },
    ]);
    expect(l).toMatchObject({
      mvp: 2,
      ratingAvg: 7,
      ratingMax: 8,
      ratingMin: 6,
    });
    const [none] = playerLines([row]);
    expect(none).toMatchObject({
      mvp: 0,
      ratingAvg: null,
      ratingMax: null,
      ratingMin: null,
    });
  });
});
