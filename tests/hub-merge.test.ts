import { describe, expect, it } from "vitest";
import { mergeCommand } from "../src/domains/console/merge";
import { mergeCopy } from "../src/components/console/merge-copy";
import { errors } from "../src/components/access-copy";

/** Hub, step 10b (11/12/2026, docs/HUB-PLATEFORME.md §4): merge a club into another. */
describe("the merge of two clubs", () => {
  const a = "00000000-0000-4000-8000-000000000001",
    b = "00000000-0000-4000-8000-000000000002";
  const merge = { action: "merge", absorbedId: a, targetId: b, reason: "Regroupement", confirmName: "Club", agreedOn: "2026-12-01", expectedPeople: 12 };
  it("asks the agreement's date, a reason, the name and the count seen", () => {
    expect(mergeCommand.safeParse(merge).success).toBe(true);
    expect(mergeCommand.safeParse({ ...merge, agreedOn: "hier" }).success).toBe(false);
    expect(mergeCommand.safeParse({ ...merge, expectedPeople: undefined }).success).toBe(false);
    expect(mergeCommand.safeParse({ ...merge, reason: "" }).success).toBe(false);
    expect(mergeCommand.safeParse({ action: "preview", absorbedId: a, targetId: b }).success).toBe(true);
  });
  it("speaks every language, refusals included", () => {
    for (const l of ["fr", "nl", "en"] as const) for (const [k, v] of Object.entries(mergeCopy[l])) expect(v, `${l}.${k}`).toBeTruthy();
    for (const code of ["MERGE_SAME", "MERGE_SPORT", "MERGE_AGREEMENT_DATE", "MERGE_CHANGED", "ARCHIVE_FROM_MERGE"])
      for (const l of ["fr", "nl", "en"] as const) expect(errors[code]?.[l], `${code}.${l}`).toBeTruthy();
  });
});
