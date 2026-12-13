import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 7 (09/12/2026): « Technique » at 390 px, without axe violation. An
 * owner filters the journal, marks an error as fixed, previews a mail, cuts
 * a module for a club and sees it greyed out on the club's side, then switches it back on.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner reads the journal and the errors, previews a mail and cuts a module", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-tech-${stamp}@example.test`,
    clubName = `Club Interrupteur ${stamp}`;
  let club = "";
  try {
    await prepareSignIn(page, db, "Tina Technique", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    club = (await db.query("INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id", [clubName])).rows[0].id;
    await db.query("INSERT INTO app_error(fingerprint,place,name,message) VALUES($1,'/api/e2e','TypeError',$2)", [stamp.toString(16).padStart(64, "0"), `Erreur de test ${stamp}`]);
    await page.setViewportSize({ width: 390, height: 844 });

    // Interrupteurs: cut « Statistiques » for this club.
    await page.goto("/fr/console/switches");
    await expect(page.getByRole("heading", { name: "Coupé pour une organisation" })).toBeVisible();
    await page.getByLabel("Module").selectOption({ value: "statistics" });
    await page.getByLabel("Pour").selectOption({ label: clubName });
    await page.getByLabel("Raison (gardée au journal)").fill("Test de bout en bout");
    await page.getByRole("button", { name: "Couper le module" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Module coupé." })).toBeVisible();
    await expect(page.getByRole("link", { name: clubName })).toBeVisible();
    expect((await db.query("SELECT disabled_modules,own_disabled_modules FROM organization WHERE id=$1", [club])).rows[0]).toEqual({ disabled_modules: ["statistics"], own_disabled_modules: [] });
    await axe(page, "hub switches");
    expect(await fits(page)).toBe(true);

    // Journal: the cut is there, filtered by person.
    await page.goto("/fr/console/journal");
    await page.getByLabel("Personne").fill("Tina");
    await page.getByRole("button", { name: "Filtrer", exact: true }).click();
    await expect(page.getByRole("cell", { name: clubName })).toBeVisible();
    await expect(page.getByRole("link", { name: "Exporter (CSV)" })).toBeVisible();
    await axe(page, "hub journal");
    expect(await fits(page)).toBe(true);

    // Erreurs et mails: mark the test error fixed, preview a template.
    await page.goto("/fr/console/errors");
    const row = page.getByRole("row", { name: new RegExp(`Erreur de test ${stamp}`) });
    await row.getByRole("button", { name: "Marquer réglée" }).click();
    await expect(page.getByText("Erreur marquée réglée.")).toBeVisible();
    await page.getByRole("button", { name: "Aperçu des modèles" }).click();
    await page.getByRole("button", { name: "Afficher" }).click();
    await expect(page.locator(".hub-mail-preview")).toContainText("Objet");
    // Vitesse (performance, 13/12/2026): measured on demand, the reads of the day route by route.
    await page.getByRole("button", { name: "Vitesse" }).click();
    await page.getByRole("button", { name: "Mesurer maintenant" }).click();
    await expect(page.locator(".hub-speed")).toContainText("Une requête");
    // The slowest 25 addresses of the day: after the whole suite, any of them.
    await expect(page.getByRole("rowheader", { name: /^\/api\// }).first()).toBeVisible();
    await axe(page, "hub errors");
    expect(await fits(page)).toBe(true);

    // Santé: the backups card.
    await page.goto("/fr/console/supervision");
    await expect(page.getByRole("heading", { name: "Sauvegardes" })).toBeVisible();

    // Back on: the club gets its module again.
    await page.goto("/fr/console/switches");
    await page.getByRole("button", { name: "Rallumer" }).first().click();
    await expect(page.getByRole("status").filter({ hasText: "Module rallumé." })).toBeVisible();
    expect((await db.query("SELECT disabled_modules FROM organization WHERE id=$1", [club])).rows[0].disabled_modules).toEqual([]);
  } finally {
    await db.query("DELETE FROM app_error WHERE place='/api/e2e'");
    if (club) await db.query("UPDATE organization SET platform_disabled_modules='{}' WHERE id=$1", [club]);
    await db.query("DELETE FROM hub_switch");
    await db.end();
  }
});
