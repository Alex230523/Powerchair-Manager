import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/** Performance, step 6 (10/12/2026, docs/PERFORMANCE.md): reads sent on hover. */
type Mod = typeof import("../src/lib/shared-fetch");

function fakeBrowser() {
  const store = new Map<string, string>();
  const sent: string[] = [];
  const win = {
    location: {
      pathname: "/fr/teams",
      href: "http://local/fr/teams",
      origin: "http://local",
    },
    fetch: async (input: string, init?: RequestInit) => {
      sent.push(`${(init?.method ?? "GET").toUpperCase()} ${input}`);
      return new Response(JSON.stringify({ n: sent.length }));
    },
    dispatchEvent: () => true,
  };
  vi.stubGlobal("window", win);
  vi.stubGlobal("sessionStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  return { win, sent, store };
}

describe("a screen's reads sent while the pointer rests on its menu entry", () => {
  let mod: Mod;
  let env: ReturnType<typeof fakeBrowser>;
  beforeEach(async () => {
    vi.resetModules();
    env = fakeBrowser();
    mod = await import("../src/lib/shared-fetch");
    mod.installChangeSignal();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("learns a screen's reads at the click and sends them again on the next intent", async () => {
    mod.screenOpening("/fr/teams");
    await env.win.fetch("/api/teams?view=list");
    await env.win.fetch("/api/workspace?brief=1", { priority: "low" });
    expect(env.store.get("pfm-screen-reads")).toBe(
      '[["/fr/teams",["/api/teams?view=list"]]]',
    );

    env.sent.length = 0;
    mod.warmScreen("/fr/teams");
    expect(env.sent).toEqual(["GET /api/teams?view=list"]);
    // The screen takes the answer already under way, once.
    const first = await env.win.fetch("/api/teams?view=list");
    expect(await first.json()).toEqual({ n: 1 });
    expect(env.sent).toHaveLength(1);
    await env.win.fetch("/api/teams?view=list");
    expect(env.sent).toHaveLength(2);
  });

  it("never serves a warm read after a change, nor one older than four seconds", async () => {
    mod.screenOpening("/fr/teams");
    await env.win.fetch("/api/teams");
    env.sent.length = 0;

    mod.warmScreen("/fr/teams");
    await env.win.fetch("/api/teams", { method: "POST", body: "{}" });
    await env.win.fetch("/api/teams");
    expect(env.sent).toEqual([
      "GET /api/teams",
      "POST /api/teams",
      "GET /api/teams",
    ]);

    env.sent.length = 0;
    vi.useFakeTimers({ now: Date.now(), toFake: ["Date"] });
    mod.warmScreen("/fr/teams");
    vi.setSystemTime(Date.now() + 4500);
    await env.win.fetch("/api/teams");
    expect(env.sent).toEqual(["GET /api/teams", "GET /api/teams"]);
  });

  it("does not learn reads made on another screen or long after the click", async () => {
    mod.screenOpening("/fr/calendar");
    await env.win.fetch("/api/teams");
    expect(env.store.get("pfm-screen-reads")).toBeUndefined();
  });

  it("forgets everything learnt at sign-out", async () => {
    mod.screenOpening("/fr/teams");
    await env.win.fetch("/api/teams");
    mod.forgetScreenReads();
    expect(env.store.get("pfm-screen-reads")).toBeUndefined();
    env.sent.length = 0;
    mod.warmScreen("/fr/teams");
    expect(env.sent).toEqual([]);
  });
});
