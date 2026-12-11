import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 10 (11/12/2026): archive a club from its page, at 390 px and
 * without axe violation. The export is prepared from the card, built here by
 * the test (the job runs elsewhere), then the owner archives the club with the
 * name typed again, and cancels. A club made for the test only.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner archives a club with its export, then cancels", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-archive-${stamp}@example.test`,
    club = `Club Archive ${stamp}`;
  let clubId = "";
  try {
    await prepareSignIn(page, db, "Odile Archive", email, "Browser-test-passphrase-2026!");
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    clubId = (await db.query("INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id", [club])).rows[0].id;
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto(`/fr/console/organizations/${clubId}`);
    const card = page.locator("#console-archive");
    await expect(card.getByText("1. Préparez d'abord l'export complet du club.")).toBeVisible({ timeout: 15000 });
    await expect(card.getByRole("button", { name: "Archiver le club" })).toBeDisabled();
    await card.getByRole("button", { name: "Préparer l'export" }).click();
    await expect(card.getByText("Export en préparation", { exact: false })).toBeVisible();
    // What the export job does, in short: the archive needs a ready export, not its content.
    await db.query("UPDATE club_export SET status='ready',content='\\x00'::bytea,size_bytes=1,ready_at=now(),expires_at=now()+interval '7 days' WHERE organization_id=$1", [clubId]);
    await page.reload();
    await expect(card.getByText("Export prêt le", { exact: false })).toBeVisible({ timeout: 15000 });
    await axe(page, "archive card");
    expect(await fits(page)).toBe(true);

    await card.getByRole("button", { name: "Archiver le club" }).click();
    const dialog = page.getByRole("dialog", { name: "Archiver le club" });
    await dialog.getByLabel("Raison").fill("Le club a cessé ses activités.");
    const confirm = dialog.getByRole("button", { name: "Archiver le club" });
    await expect(confirm).toBeDisabled();
    await dialog.getByLabel("Tapez le nom du club", { exact: false }).fill(club);
    await axe(page, "archive dialog");
    await confirm.click();
    await expect(page.getByRole("status").filter({ hasText: "Club archivé." }).first()).toBeAttached();
    await expect(card.getByText("lecture seule jusqu'au", { exact: false })).toBeVisible({ timeout: 15000 });
    await expect.poll(async () => (await db.query("SELECT archived_at IS NOT NULL AND suspended_at IS NOT NULL AS ro FROM organization WHERE id=$1", [clubId])).rows[0].ro).toBe(true);
    // « Réactiver » is gone: the archive card is the only way back.
    await expect(page.getByRole("button", { name: "Réactiver", exact: true })).toHaveCount(0);

    await card.getByRole("button", { name: "Annuler l'archivage" }).click();
    const back = page.getByRole("dialog", { name: "Annuler l'archivage" });
    await back.getByLabel("Pourquoi annuler ?").fill("Erreur de club.");
    await back.getByRole("button", { name: "Annuler l'archivage" }).click();
    await expect.poll(async () => (await db.query("SELECT archived_at IS NULL AND suspended_at IS NULL AS back FROM organization WHERE id=$1", [clubId])).rows[0].back).toBe(true);
    await expect(card.getByText("Dernier archivage annulé le", { exact: false })).toBeVisible({ timeout: 15000 });
  } finally {
    if (clubId) await db.query("UPDATE organization SET suspended_at=now(),suspended_reason='Test' WHERE id=$1 AND archived_at IS NOT NULL", [clubId]);
    await db.end();
  }
});
