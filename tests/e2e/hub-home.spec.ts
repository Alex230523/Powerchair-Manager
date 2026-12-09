import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 6 (09/12/2026): the home page at 390 px, without axe violation. An
 * owner sees the six tiles, takes the line « Sans président actif », finds it
 * under « Pour moi », puts it off to Monday and brings it back, opens the news
 * and changes a threshold.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner reads the six tiles, plans a line of « À faire » and sets a threshold", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-home-${stamp}@example.test`;
  try {
    await prepareSignIn(page, db, "Olga Accueil", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    await db.query("INSERT INTO organization(name,kind) VALUES($1,'club')", [`Club Sans Président ${stamp}`]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/console");
    const tiles = page.locator(".hub-tiles");
    for (const title of ["Clubs et fédérations", "Joueurs actifs", "Inscriptions du mois", "Paiements en retard", "Mails sur 7 jours", "Incidents techniques"]) await expect(tiles.getByRole("link", { name: title })).toBeVisible();
    await axe(page, "hub home");
    expect(await fits(page)).toBe(true);

    const line = page.locator("li.hub-todo", { hasText: "Sans président actif" });
    await line.getByRole("combobox", { name: "Confier à · Sans président actif" }).selectOption({ label: "Confier à : Olga Accueil" });
    await expect(page.getByRole("status").filter({ hasText: "C'est noté." })).toBeVisible();
    await expect(line).toContainText("Pris par Olga Accueil");
    await page.getByRole("button", { name: "Pour moi" }).click();
    await expect(page.locator("li.hub-todo")).toHaveCount(1);
    await line.getByRole("button", { name: "Me le rappeler lundi" }).click();
    await expect(page.getByText(/La ligne revient le/)).toBeVisible();
    await page.getByRole("button", { name: /Reportés \(1\)/ }).click();
    await page.locator("li.hub-todo", { hasText: "Sans président actif" }).getByRole("button", { name: "Reprendre maintenant" }).click();
    await expect(page.getByText("La ligne est de retour.")).toBeVisible();
    await page.getByRole("button", { name: "Tout", exact: true }).click();

    await page.getByRole("button", { name: /Ce qui s'est passé/ }).click();
    await expect(page.locator(".hub-news")).toContainText(`Organisation créée · Club Sans Président ${stamp}`);
    await page.getByRole("button", { name: "Seuils d'alerte" }).click();
    await page.getByLabel("Mails en échec sur 7 jours").fill("0");
    await page.getByRole("button", { name: "Enregistrer les seuils" }).click();
    await expect(page.getByText("Seuils enregistrés.")).toBeVisible();
    expect((await db.query("SELECT value FROM hub_threshold WHERE key='mailsFailed7'")).rows[0].value).toBe(0);
    await axe(page, "hub home opened");
    expect(await fits(page)).toBe(true);
  } finally {
    await db.query("DELETE FROM hub_todo_state WHERE rule_key='noPresident'");
    await db.query("DELETE FROM hub_threshold");
    await db.end();
  }
});
