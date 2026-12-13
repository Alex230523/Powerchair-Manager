import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 10b (11/12/2026): merge a club into another from its page, at
 * 390 px and without axe violation. Preview, exports (built here by the test,
 * the job runs elsewhere), agreement, name typed again. Two clubs made for the
 * test only.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner merges a club into another, after the preview", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-merge-${stamp}@example.test`,
    absorbed = `Club Fusion Absorbé ${stamp}`,
    target = `Club Fusion Accueil ${stamp}`;
  try {
    await prepareSignIn(page, db, "Mona Fusion", email, "Browser-test-passphrase-2026!");
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    const absorbedId = (await db.query("INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id", [absorbed])).rows[0].id as string;
    const targetId = (await db.query("INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id", [target])).rows[0].id as string;
    const person = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
    await db.query("INSERT INTO club_person(organization_id,person_id,full_name) VALUES($1,$2,'Joueuse Fusion')", [absorbedId, person]);
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto(`/fr/console/organizations/${absorbedId}`);
    const card = page.locator("#console-merge");
    await card.getByLabel("Club d'accueil").selectOption({ label: target });
    await card.getByRole("button", { name: "Voir l'aperçu" }).click();
    await expect(card.getByText("1 personnes ajoutées aux membres, sans équipe")).toBeVisible({ timeout: 15000 });
    await expect(card.getByRole("button", { name: "Fusionner" })).toBeDisabled();
    await card.getByRole("button", { name: "Préparer les exports" }).click();
    await expect(card.getByText(`${absorbed} : en préparation`)).toBeVisible({ timeout: 15000 });
    // What the export job does, in short: the merge needs ready exports, not their content.
    await db.query("UPDATE club_export SET status='ready',content='\\x00'::bytea,size_bytes=1,ready_at=now(),expires_at=now()+interval '7 days' WHERE organization_id IN ($1,$2)", [absorbedId, targetId]);
    await card.getByRole("button", { name: "Voir l'aperçu" }).click();
    await expect(card.getByText(`${target} : prêt`)).toBeVisible({ timeout: 15000 });
    await axe(page, "merge card");
    expect(await fits(page)).toBe(true);

    await card.getByRole("button", { name: "Fusionner" }).click();
    const dialog = page.getByRole("dialog", { name: "Fusionner" });
    await dialog.getByLabel("Les deux présidences ont donné leur accord par écrit").check();
    await dialog.getByLabel("Date de l'accord").fill(new Date().toISOString().slice(0, 10));
    await dialog.getByLabel("Raison").fill("Les deux clubs se regroupent.");
    await dialog.getByLabel("Tapez le nom du club absorbé", { exact: false }).fill(absorbed);
    await axe(page, "merge dialog");
    await dialog.getByRole("button", { name: "Fusionner" }).click();
    await expect.poll(async () => (await db.query("SELECT count(*)::int AS n FROM club_person WHERE organization_id=$1 AND full_name='Joueuse Fusion'", [targetId])).rows[0].n).toBe(1);
    await expect(card.getByText(`Fusionné dans ${target}`, { exact: false })).toBeVisible({ timeout: 15000 });
    // No way back from the archive card: the people already live in the other club.
    await expect(page.locator("#console-archive").getByRole("button", { name: "Annuler l'archivage" })).toHaveCount(0);
  } finally {
    await db.end();
  }
});
