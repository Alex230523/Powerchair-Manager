import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/** Performance, step 2 (09/12/2026, docs/PERFORMANCE.md). */
describe("the menu's to-dos without the whole home", () => {
  it("peeks a fresh read without sending one, and nothing once it is old", async () => {
    let calls = 0;
    const g = globalThis as unknown as Record<string, unknown>;
    const previous = g.fetch;
    g.fetch = async () => {
      calls++;
      return new Response(JSON.stringify({ todos: [] }), { status: 200 });
    };
    try {
      const { peekShared, sharedFetch } =
        await import("../src/lib/shared-fetch");
      expect(peekShared("/api/test-peek", 5000)).toBeNull();
      await sharedFetch("/api/test-peek", 5000);
      expect(await (await peekShared("/api/test-peek", 5000))!.json()).toEqual({
        todos: [],
      });
      await new Promise((r) => setTimeout(r, 5));
      expect(peekShared("/api/test-peek", 1)).toBeNull();
      expect(calls).toBe(1);
    } finally {
      g.fetch = previous;
    }
  });
  it("reads the light to-dos, or the home's fresh full read", () => {
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain(
      'peekShared("/api/dashboard", 5000) ?? sharedFetch("/api/dashboard?only=todos", shellAge, true)',
    );
    const route = readFileSync("src/app/api/dashboard/route.ts", "utf8");
    expect(route).toContain('params.get("only") === "todos"');
  });
});
