import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/** Performance, step 5 (09/12/2026, docs/PERFORMANCE.md): indexes only, no data change. */
describe("the navigation indexes", () => {
  const sql = readFileSync("db/migrations/0174_navigation_indexes.sql", "utf8");
  it("index the columns read on every request", () => {
    for (const index of [
      "organization_membership(user_id)",
      "club_person(person_id)",
      "team_membership(profile_id)",
      "guardian_relationship(organization_id, subject_profile_id)",
      "attendance_invitation(organization_id, profile_id)",
      "attendance_history(register_id, created_at DESC)",
      "task(event_id)",
    ])
      expect(sql).toContain(index);
  });
  it("only adds indexes", () => {
    const statements = sql
      .replace(/--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of statements)
      expect(s).toMatch(/^CREATE INDEX IF NOT EXISTS /);
  });
});
