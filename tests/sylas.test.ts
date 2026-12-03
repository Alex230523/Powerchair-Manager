import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { API_KEY_PATTERN, CONTRACT_VERSION, infoSchema, requestPageSchema, taskPageSchema } from "../src/domains/sylas/contrat";
import { decodeCursor, encodeCursor, parsePageQuery, QueryError, sylasKeyCommand, taskId, taskRuleKeys, taskRules, taskTitle, ticketStatus, ticketSummary } from "../src/domains/sylas/schema";
import { sylasInfo } from "../src/domains/sylas/service";
import { consoleCopy } from "../src/components/console-copy";
import { apiRoutes } from "./access-matrix";

/**
 * 02/12/2026, the SYLAS contract: the copy of the contract, what the console's
 * « À faire » and the tickets become, the pages and their cursor, and the
 * doors of the routes.
 */
const q = (s: string) => parsePageQuery(new URLSearchParams(s));

describe("SYLAS contract", () => {
  it("keeps an untouched copy of the contract, version 1.x", () => {
    expect(CONTRACT_VERSION).toMatch(/^1\.\d+$/);
    const copy = readFileSync("src/domains/sylas/contrat.ts", "utf8");
    expect(copy).toContain("COPIE de packages/contrat-sylas/contrat.ts v1.0");
    expect(API_KEY_PATTERN.test("sylas_app_" + "a".repeat(43))).toBe(true);
    expect(API_KEY_PATTERN.test("pfmop_abcd1234_" + "a".repeat(43))).toBe(false);
  });

  it("introduces the platform as read only, at the site's own address", () => {
    const info = sylasInfo({ BETTER_AUTH_URL: "https://pfm.example.test/" });
    expect(infoSchema.parse(info)).toEqual({ contract: CONTRACT_VERSION, app: { id: "powerchair-manager", name: "Powerchair Manager", version: null, url: "https://pfm.example.test" }, capabilities: ["tasks", "requests", "metrics"] });
    expect(info.capabilities).not.toContain("close_task");
  });

  it("reads every rule of the console's « À faire » as a task, with its priority", () => {
    expect([...taskRuleKeys].sort()).toEqual(Object.keys(consoleCopy.fr.todoKeys).sort());
    expect(taskRules.dataRequestsLate).toBe("urgent");
    expect(taskId("noPresident", "0b4b8c3e-6f0e-4d5b-9b9a-2f1f6c1b2a3d")).toBe("noPresident:0b4b8c3e-6f0e-4d5b-9b9a-2f1f6c1b2a3d");
    expect(taskTitle("invoicesLate", "Club Exemple")).toBe("Facture en retard : Club Exemple");
    expect(taskTitle("noDpa", "x".repeat(600))).toHaveLength(500);
  });

  it("gives a ticket the state SYLAS knows, and a summary without its words", () => {
    expect(ticketStatus("open", null)).toBe("new");
    expect(ticketStatus("open", new Date())).toBe("open");
    expect(ticketStatus("answered", new Date())).toBe("waiting");
    expect(ticketStatus("closed", null)).toBe("closed");
    expect(ticketSummary("billing", "Club Exemple")).toBe("Facturation · Club Exemple");
    expect(ticketSummary("bug", null)).toBe("Problème technique");
    expect(ticketSummary("unknown", null)).toBe("Autre");
  });

  it("reads a page's parameters, and refuses a wrong one as the caller's mistake", () => {
    expect(q("")).toEqual({ updatedSince: null, after: null, limit: 100 });
    expect(q("updatedSince=2026-12-02T09:30:00Z&limit=200")).toEqual({ updatedSince: "2026-12-02T09:30:00Z", after: null, limit: 200 });
    for (const bad of ["limit=0", "limit=501", "limit=abc", "updatedSince=hier", "cursor=", "cursor=pas-un-curseur", `cursor=${"x".repeat(501)}`]) expect(() => q(bad), bad).toThrow(QueryError);
    const cursor = encodeCursor("2026-12-02 09:30:00.123456+01", "noPresident:0b4b8c3e-6f0e-4d5b-9b9a-2f1f6c1b2a3d");
    expect(cursor).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeCursor(cursor)).toEqual({ at: "2026-12-02 09:30:00.123456+01", id: "noPresident:0b4b8c3e-6f0e-4d5b-9b9a-2f1f6c1b2a3d" });
    expect(q(`cursor=${cursor}`).after?.at).toBe("2026-12-02 09:30:00.123456+01");
    // A time the database could not read back is refused before any query.
    expect(() => decodeCursor(encodeCursor("demain", "x"))).toThrow(QueryError);
  });

  it("accepts the console's two commands only", () => {
    expect(sylasKeyCommand.parse({ action: "createKey", name: " SYLAS sur le NAS " })).toEqual({ action: "createKey", name: "SYLAS sur le NAS" });
    for (const bad of [{ action: "createKey", name: "x" }, { action: "revokeKey", id: "1" }, { action: "closeTask", id: "x" }]) expect(sylasKeyCommand.safeParse(bad).success).toBe(false);
  });

  it("validates its pages against the contract", () => {
    expect(taskPageSchema.safeParse({ items: [], nextCursor: null }).success).toBe(true);
    expect(requestPageSchema.safeParse({ items: [{ id: "x" }], nextCursor: null }).success).toBe(false);
  });

  it("opens the routes to a key of SYLAS only, the keys to the owners only", () => {
    for (const r of ["info", "tasks", "requests", "metrics"]) {
      const route = readFileSync(`src/app/api/sylas/v1/${r}/route.ts`, "utf8");
      expect(route, r).toContain("sylasRoute(request");
      expect(route, r).not.toMatch(/principal\(|getSession\(/);
      expect(Object.values(apiRoutes[`sylas/v1/${r}`].expect!.GET!).every((s) => s === 401), r).toBe(true);
    }
    const api = readFileSync("src/lib/sylas-api.ts", "utf8");
    expect(api).toContain('"Cache-Control": "no-store"');
    expect(api).not.toMatch(/Access-Control-Allow/);
    const service = readFileSync("src/domains/sylas/service.ts", "utf8");
    expect(service.match(/if \(o\.role !== "owner"\) throw new AccessError\("FORBIDDEN"\);/g)).toHaveLength(2);
    // Never an e-mail address, never a message of a ticket.
    expect(service).toContain("email: null");
    expect(service).not.toMatch(/support_message/);
  });

  it("says the same things in the three languages, without dashes", () => {
    const keys = (o: object) => Object.keys(o).sort();
    expect(keys(consoleCopy.nl.sylas)).toEqual(keys(consoleCopy.fr.sylas));
    expect(keys(consoleCopy.en.sylas)).toEqual(keys(consoleCopy.fr.sylas));
    for (const l of ["fr", "nl", "en"] as const) expect(JSON.stringify(consoleCopy[l].sylas), l).not.toMatch(/[–—]/);
  });
});
