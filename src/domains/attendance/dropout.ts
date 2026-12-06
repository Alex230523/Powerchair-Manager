import { z } from "zod";

/**
 * 06/12/2026: a player who is drifting away. Two signals, read from the
 * pointed sessions of the team's current season:
 * - a streak: the last `streak` sessions all missed;
 * - a rate: after `after` sessions, attending fewer than `rate` % of them.
 * An excused absence (announced beforehand) counts for neither: the player
 * warned, the coach knows. Late or leaving early is being there.
 */
export const dropoutRulesSchema = z.object({
  on: z.boolean(),
  rate: z.number().int().min(10).max(90),
  after: z.number().int().min(3).max(40),
  streak: z.number().int().min(2).max(10),
});
export type DropoutRules = z.infer<typeof dropoutRulesSchema>;
export const defaultDropoutRules: DropoutRules = {
  on: true,
  rate: 50,
  after: 6,
  streak: 3,
};

/** Stored rules may be empty or partial (older clubs): what is missing takes the defaults. */
export function dropoutRules(stored: unknown): DropoutRules {
  const parsed = dropoutRulesSchema.partial().safeParse(stored ?? {});
  return { ...defaultDropoutRules, ...(parsed.success ? parsed.data : {}) };
}

export type Mark = { day: string; actual: string };
export type Dropout =
  | { reason: "streak"; n: number; since: string }
  | { reason: "rate"; rate: number; n: number };

const present = new Set(["present", "late", "early"]);

/** Marks in chronological order; null when nothing to worry about. */
export function dropoutOf(marks: Mark[], rules: DropoutRules): Dropout | null {
  if (!rules.on) return null;
  const counted = marks.filter(
    (m) => m.actual === "absent" || present.has(m.actual),
  );
  let n = 0;
  for (
    let i = counted.length - 1;
    i >= 0 && counted[i].actual === "absent";
    i--
  )
    n++;
  if (n >= rules.streak)
    return { reason: "streak", n, since: counted[counted.length - n].day };
  if (counted.length >= rules.after) {
    const rate = Math.round(
      (100 * counted.filter((m) => present.has(m.actual)).length) /
        counted.length,
    );
    if (rate < rules.rate) return { reason: "rate", rate, n: counted.length };
  }
  return null;
}
