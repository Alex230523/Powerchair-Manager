import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/** Performance, step 1 (09/12/2026, docs/PERFORMANCE.md). */
describe("navigation: the menu's reads step aside", () => {
  it("sends a background read at low priority, a screen's read normally", async () => {
    const seen: (RequestInit | undefined)[] = [];
    const g = globalThis as unknown as Record<string, unknown>;
    const previous = g.fetch;
    g.fetch = async (_i: RequestInfo | URL, init?: RequestInit) => {
      seen.push(init);
      return new Response("{}", { status: 200 });
    };
    try {
      const { sharedFetch } = await import("../src/lib/shared-fetch");
      await sharedFetch("/api/test-background", 1000, true);
      await sharedFetch("/api/test-screen", 1000);
      expect(seen[0]?.priority).toBe("low");
      expect(seen[1]?.priority).toBeUndefined();
    } finally {
      g.fetch = previous;
    }
  });
  it("keeps the menu's reads five minutes, in the background, and marks the clicked entry", () => {
    const shell = readFileSync("src/components/app-shell.tsx", "utf8");
    expect(shell).toContain("const shellAge = 5 * 60 * 1000;");
    for (const url of [
      "/api/workspace?brief=1",
      "/api/dashboard",
      "/api/notifications?brief=1",
      "/api/news",
      "/api/tasks?count=mine",
    ])
      expect(shell).toContain(`sharedFetch("${url}", shellAge, true)`);
    expect(shell.match(/<LinkPending \/>/g)?.length).toBe(3);
  });
  it("has no route-level loading screen: measured slower (React holds the next screen ~300 ms)", () => {
    expect(() => readFileSync("src/app/[locale]/loading.tsx")).toThrow();
  });
});
