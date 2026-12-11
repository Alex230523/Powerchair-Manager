import { describe, expect, it } from "vitest";
import { archiveCommand, ARCHIVE_DAYS } from "../src/domains/console/archive";
import { keptTables } from "../src/domains/legal/schema";
import { todoRuleKeys } from "../src/domains/console/home-rules";
import { archiveCopy } from "../src/components/console/archive-copy";
import { errors } from "../src/components/access-copy";

/** Hub, step 10 (11/12/2026, docs/HUB-PLATEFORME.md §4): archive a club. */
describe("the archive of a club", () => {
  const id = "00000000-0000-4000-8000-000000000001";
  it("asks a reason and the name typed again", () => {
    expect(archiveCommand.safeParse({ action: "archive", organizationId: id, reason: "Club dissous", confirmName: "Club" }).success).toBe(true);
    expect(archiveCommand.safeParse({ action: "archive", organizationId: id, reason: "", confirmName: "Club" }).success).toBe(false);
    expect(archiveCommand.safeParse({ action: "archive", organizationId: id, reason: "Club dissous" }).success).toBe(false);
    expect(archiveCommand.safeParse({ action: "erase", id }).success).toBe(false);
    expect(archiveCommand.safeParse({ action: "cancel", id, reason: "Erreur" }).success).toBe(true);
  });
  it("keeps the club read only for 90 days, and its archive survives the erasure", () => {
    expect(ARCHIVE_DAYS).toBe(90);
    expect(keptTables).toContain("hub_archive");
    expect(keptTables).toContain("platform_action");
    expect(todoRuleKeys).toContain("archiveDue");
  });
  it("speaks every language, refusals included", () => {
    for (const l of ["fr", "nl", "en"] as const) for (const [k, v] of Object.entries(archiveCopy[l])) expect(v, `${l}.${k}`).toBeTruthy();
    for (const code of ["ARCHIVE_CLUB_ONLY", "ARCHIVE_DEMO", "ORG_ARCHIVED", "ALREADY_ARCHIVED", "NAME_MISMATCH", "EXPORT_NOT_READY", "ARCHIVE_RUNNING"])
      for (const l of ["fr", "nl", "en"] as const) expect(errors[code]?.[l], `${code}.${l}`).toBeTruthy();
  });
});
