import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 3 (06/12/2026): the platform's contact book and partners, at
 * 390 px without axe violation. A support operator finds the prefilled
 * prospects, filters them, adds a prospect, writes an exchange and its next
 * action, then reads the partners.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an operator works the contact book and reads the partners", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(120000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now();
  try {
    const email = `hub-book-${stamp}@example.test`;
    await prepareSignIn(page, db, "Gestionnaire Carnet", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'support')", [user]);
    await unlockHub(db, user);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/console/contacts");
    await expect(page.getByRole("link", { name: "Sportéa (anciennement FéMA)" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Parties du carnet" }).getByRole("link", { name: "Prospects" })).toHaveAttribute("aria-current", "page");
    await page.getByLabel("Province ou région").selectOption("Flandre");
    await expect(page.getByRole("link", { name: "G-sport Vlaanderen (ancien Parantee-Psylos)" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sportéa (anciennement FéMA)" })).toHaveCount(0);
    await axe(page, "contacts");
    expect(await fits(page)).toBe(true);
    // A new prospect, then its exchange.
    await page.getByRole("link", { name: "Ajouter un contact" }).click();
    await expect(page).toHaveURL(/\/fr\/console\/contacts\/new\?category=prospect$/);
    const name = `Club Hockey ${stamp}`;
    await page.getByLabel("Nom", { exact: true }).fill(name);
    await page.getByLabel("Sports").fill("Powerchair hockey");
    await page.getByLabel("Province ou région").fill("Liège");
    await page.getByRole("checkbox", { name: "Moteur" }).check();
    await page.getByLabel("Prochaine action").fill("Appeler le président");
    await axe(page, "new contact");
    await page.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page).toHaveURL(/\/fr\/console\/contacts\/[0-9a-f-]{36}$/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name, level: 2 })).toBeVisible();
    await page.getByLabel("Ce qui s'est dit").fill("Présentation de la plateforme par téléphone.");
    await page.getByRole("button", { name: "Noter un échange" }).click();
    await expect(page.locator("#hub-exchanges")).toContainText("Présentation de la plateforme par téléphone.");
    await expect(page.getByText("Contacté", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Devenu client" })).toBeVisible();
    await axe(page, "contact");
    expect(await fits(page)).toBe(true);
    // The partners, prefilled from the production guide.
    await page.goto("/fr/console/partners");
    await expect(page.getByRole("rowheader", { name: /Neon/ })).toBeVisible();
    await expect(page.getByText("Lecture seule : les rôles propriétaire et finances modifient les partenaires.")).toBeVisible();
    await axe(page, "partners");
    expect(await fits(page)).toBe(true);
    await db.query("DELETE FROM hub_contact WHERE name=$1", [name]);
  } finally {
    await db.end();
  }
});
