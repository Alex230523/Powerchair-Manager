import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { createHash, randomUUID } from "node:crypto";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 5 (09/12/2026): « Support › Comptes » and the search of the hub, at
 * 390 px, without axe violation. A support operator finds a locked account by
 * its address, unlocks it, deactivates it with a reason (the person is told by
 * mail), then finds the club from the search box of the menu.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("support finds an account, unlocks and deactivates it, and searches the hub", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-support-${stamp}@example.test`,
    person = `noa.${stamp}@example.test`;
  try {
    await prepareSignIn(page, db, "Sam Support", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'support')", [user]);
    await unlockHub(db, user);
    const club = (await db.query("INSERT INTO organization(name,kind,city) VALUES($1,'club','Liège') RETURNING id", [`Club Recherche ${stamp}`])).rows[0].id as string;
    const target = randomUUID();
    await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES($1,$2,$3,true)', [target, `Noa Compte ${stamp}`, person]);
    await db.query("INSERT INTO person(user_id) VALUES($1)", [target]);
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, target]);
    const hash = createHash("sha256").update("pfm-auth-v1:" + person).digest("hex");
    for (let i = 0; i < 10; i++) await db.query("INSERT INTO auth_failure(email_hash) VALUES($1)", [hash]);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/fr/console/accounts");
    await expect(page.getByRole("heading", { name: "Comptes", level: 1 })).toBeVisible();
    await page.getByRole("searchbox", { name: "Adresse e-mail ou nom" }).fill(person);
    await page.getByRole("button", { name: "Chercher", exact: true }).click();
    await page.getByRole("link", { name: `Noa Compte ${stamp}` }).click();
    await expect(page.getByText(/Bloqué après trop de mots de passe faux/)).toBeVisible();
    await axe(page, "account");
    expect(await fits(page)).toBe(true);
    await page.getByRole("button", { name: "Débloquer" }).click();
    await expect(page.getByText("Compte débloqué.")).toBeVisible();
    expect((await db.query("SELECT count(*)::int AS n FROM auth_failure WHERE email_hash=$1", [hash])).rows[0].n).toBe(0);
    await page.getByRole("button", { name: "Désactiver" }).click();
    await page.getByRole("dialog").getByLabel("Raison, lue par la personne").fill("Demande de la présidence du club");
    await axe(page, "deactivate window");
    await page.getByRole("dialog").getByRole("button", { name: "Désactiver" }).click();
    await expect(page.getByText("Compte désactivé. La personne est prévenue.")).toBeVisible();
    await expect.poll(async () => (await db.query('SELECT active FROM "user" WHERE id=$1', [target])).rows[0].active).toBe(false);
    expect((await db.query("SELECT count(*)::int AS n FROM mail_job WHERE resource_type='account' AND recipient_user_id=$1", [target])).rows[0].n).toBe(1);
    await expect(page.getByRole("listitem").filter({ hasText: "Demande de la présidence du club" })).toBeVisible();

    // The search box of the menu: the club and the account, each with its own link.
    await page.getByRole("textbox", { name: "Rechercher dans le hub" }).fill(`${stamp}`);
    await page.getByRole("search", { name: "Rechercher dans le hub" }).getByRole("button", { name: "Rechercher", exact: true }).click();
    await expect(page).toHaveURL(/\/fr\/console\/search\?q=/);
    await expect(page.getByRole("link", { name: `Club Recherche ${stamp}` })).toBeVisible();
    await expect(page.getByRole("link", { name: `Noa Compte ${stamp}` })).toBeVisible();
    await axe(page, "search");
    expect(await fits(page)).toBe(true);
    await page.getByRole("link", { name: `Club Recherche ${stamp}` }).click();
    await expect(page).toHaveURL(new RegExp(`/fr/console/organizations/${club}$`));
  } finally {
    await db.end();
  }
});
