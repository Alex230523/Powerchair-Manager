import { describe, it, expect } from "vitest";
import { sameReadsOnce } from "../src/lib/sql";

/** Performance, step 3 (09/12/2026, docs/PERFORMANCE.md). */
describe("the same read sent once in a read-only pass", () => {
  it("sends an identical SELECT once, and everything else as it comes", async () => {
    const sent: string[] = [];
    const client = {
      query: async (text: string, values?: unknown[]) => {
        sent.push(text + " " + JSON.stringify(values ?? []));
        return { rows: [{ n: sent.length }] };
      },
    };
    const reads = sameReadsOnce(client);
    const a = await reads.query("SELECT 1 FROM t WHERE id=$1", ["x"]);
    const b = await reads.query("SELECT 1 FROM t WHERE id=$1", ["x"]);
    await reads.query("SELECT 1 FROM t WHERE id=$1", ["y"]);
    await reads.query("UPDATE t SET n=1");
    await reads.query("UPDATE t SET n=1");
    expect(a).toBe(b);
    expect(sent).toEqual([
      'SELECT 1 FROM t WHERE id=$1 ["x"]',
      'SELECT 1 FROM t WHERE id=$1 ["y"]',
      "UPDATE t SET n=1 []",
      "UPDATE t SET n=1 []",
    ]);
  });
});
