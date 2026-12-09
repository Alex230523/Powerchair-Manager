import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";
import { totpCodeAt, totpStep } from "../../src/lib/totp";

/**
 * Hub, step 4 (07/12/2026): the door of the hub at 390 px, without axe
 * violation. An owner signs in, sets the application up from the key, keeps
 * the backup codes, then reads « Droits et sécurité » and takes a page away
 * from a role. Signed in again in another browser, the code is asked again.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner sets the double authentication up, then the hub asks the code in every new session", async ({ page, browser }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `hub-door-${Date.now()}@example.test`,
    password = "Browser-test-passphrase-2026!";
  try {
    await prepareSignIn(page, db, "Gestionnaire Porte", email, password);
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/console/organizations");
    // No menu and no page before the door is open.
    await expect(page.getByRole("heading", { name: "Protégez l'entrée du hub" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Menu du hub" })).toHaveCount(0);
    await axe(page, "setup");
    await page.getByRole("button", { name: "Protégez l'entrée du hub" }).click();
    await expect(page.getByRole("img", { name: "Code à scanner avec l'application d'authentification" })).toBeVisible();
    await page.getByRole("button", { name: "Je ne peux pas scanner : afficher la clé" }).click();
    const secret = (await page.locator("code.hub-key").innerText()).replace(/\s/g, "");
    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    await axe(page, "setup key");
    expect(await fits(page)).toBe(true);
    const step = totpStep(new Date());
    await page.getByLabel("Tapez le code à six chiffres que l'application affiche.").fill(totpCodeAt(secret, step));
    await page.getByRole("button", { name: "Activer" }).click();
    await expect(page.getByRole("heading", { name: "Gardez vos codes de secours" })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole("list", { name: "Gardez vos codes de secours" }).getByRole("listitem")).toHaveCount(8);
    await axe(page, "backup codes");
    await page.getByRole("button", { name: "C'est noté, ouvrir le hub" }).click();
    await expect(page.getByRole("navigation", { name: "Menu du hub" })).toBeAttached();
    await expect(page.getByRole("heading", { name: "Clubs et fédérations", level: 1 })).toBeVisible();
    // « Droits et sécurité »: my codes, the operators, the rights of each role.
    await page.goto("/fr/console/security");
    await expect(page.getByText("Codes de secours restants : 8 sur 8.")).toBeVisible();
    await expect(page.getByRole("cell", { name: "En place" }).first()).toBeAttached();
    const box = page.getByLabel("Support, Carnet de contacts");
    await expect(box).toHaveValue("write");
    await box.selectOption("none");
    await expect(page.getByText("Droit enregistré.")).toBeAttached();
    await expect(page.getByLabel("Support, Carnet de contacts")).toHaveValue("none");
    await axe(page, "security");
    expect(await fits(page)).toBe(true);
    expect((await db.query("SELECT level FROM hub_role_access WHERE role='support' AND page='contacts'")).rows[0]?.level).toBe("none");
    await db.query("DELETE FROM hub_role_access WHERE role='support' AND page='contacts'");
    // Another browser: a new session, the code is asked again.
    const other = await browser.newContext();
    const second = await other.newPage();
    try {
      await second.goto(`/fr/access?next=${encodeURIComponent("/fr/console")}`);
      await second.getByLabel("Adresse email", { exact: true }).fill(email);
      await second.getByLabel("Mot de passe (12 caractères minimum)", { exact: true }).fill(password);
      await db.query('DELETE FROM "rateLimit"');
      await second.getByRole("button", { name: "Se connecter", exact: true }).click();
      await expect(second.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
      await second.goto("/fr/console");
      await expect(second.getByRole("heading", { name: "Code de vérification" })).toBeVisible();
      await second.getByLabel("Code à six chiffres").fill(totpCodeAt(secret, step + 1));
      await second.getByRole("button", { name: "Ouvrir le hub" }).click();
      await expect(second.getByRole("navigation", { name: "Menu du hub" })).toBeAttached({ timeout: 15000 });
      await axe(second, "code");
    } finally {
      await other.close();
    }
  } finally {
    await db.end();
  }
});
