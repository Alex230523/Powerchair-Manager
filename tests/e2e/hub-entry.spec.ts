import { test, expect } from "@playwright/test";
import { Pool } from "pg";
import { createAccount, unlockHub } from "../support/session";

/**
 * Hub (09/12/2026): a platform manager signs in from the login screen's own
 * link and lands in the hub, then visits the demonstration club in one click,
 * read only, with the support banner.
 */
test("a manager signs in to the hub from the login screen and visits the demo", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(120000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-entry-${stamp}@example.test`,
    password = "Browser-test-passphrase-2026!",
    demo = `Club Démo ${stamp}`;
  try {
    await createAccount(db, "Alex Gestion", email, password);
    await db.query('DELETE FROM "rateLimit"');
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await db.query("UPDATE organization SET is_demo=false WHERE is_demo AND name LIKE 'Club Démo %'");
    await db.query("INSERT INTO organization(name,kind,is_demo) VALUES($1,'club',true)", [demo]);
    await page.goto("/fr/access");
    await page.getByRole("link", { name: "Gestionnaire de la plateforme ? Se connecter au hub" }).click();
    await expect(page).toHaveURL(/\/fr\/access\?next=\/fr\/console$/);
    await expect(page.getByText("Vous vous connectez au hub de la plateforme.")).toBeVisible();
    await page.getByLabel("Adresse email", { exact: true }).fill(email);
    await page.getByLabel("Mot de passe (12 caractères minimum)", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page).toHaveURL(/:\d+\/fr\/console$/, { timeout: 15000 });
    // The double authentication is its own test (hub-security.spec.ts): here the session's code is given.
    await unlockHub(db, user);
    await page.reload();
    await page.getByRole("button", { name: `Visiter ${demo}` }).click();
    await expect(page).toHaveURL(/\/fr$/, { timeout: 15000 });
    await expect(page.locator(".support-banner")).toContainText(demo);
    // Back on the login screen while signed in: the hub is one button away.
    await page.goto("/fr/access");
    await expect(page.getByRole("link", { name: "Ouvrir le hub de la plateforme" })).toBeVisible();
  } finally {
    await db.query("UPDATE platform_borrow SET ended_at=now() WHERE operator_id=(SELECT id FROM \"user\" WHERE email=$1) AND ended_at IS NULL", [email]).catch(() => undefined);
    await db.query("UPDATE organization SET is_demo=false WHERE name=$1", [demo]);
    await db.end();
  }
});
