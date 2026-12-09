/** The background tints (prompt 2.9), light by default; the colour itself is free (design overhaul, step 3). */
export const tints = ["neutral", "light", "strong"] as const;
export type Tint = (typeof tints)[number];
