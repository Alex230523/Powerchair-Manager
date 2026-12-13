import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { quantiles, routeOf } from "../src/lib/request-timing";

/** Performance (13/12/2026, docs/PERFORMANCE.md §« Mesurer en ligne »). */
describe("the site's own measure of its reads", () => {
  it("keeps the route without anything that designates a person or a thing", () => {
    expect(routeOf("https://x.test/api/people/5b189b53-228d-4233-aece-0847395cca67/documents?q=Dupont")).toBe("/api/people/:id/documents");
    expect(routeOf("/api/calendar?all=false&from=2026-12-01")).toBe("/api/calendar");
    expect(routeOf("/api/invoices/2026/12")).toBe("/api/invoices/:n/:n");
  });
  it("gives the middle value and the one nine reads in ten stay under", () => {
    expect(quantiles([5, 1, 3, 2, 4, 9, 8, 7, 6, 10])).toEqual({ median: 6, p90: 10 });
    expect(quantiles([])).toEqual({ median: 0, p90: 0 });
  });
  it("keeps no person, organisation nor parameter in its table", () => {
    const sql = readFileSync("db/migrations/0185_request_timing.sql", "utf8").toLowerCase();
    for (const column of ["user", "organization", "session", "email", "ip"]) expect(sql).not.toMatch(new RegExp(`\\b${column}(_id)?\\b`));
  });
});
