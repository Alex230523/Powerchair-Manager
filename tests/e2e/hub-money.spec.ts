import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 8 (09/12/2026): « Impayés » and « Remises et essais » at 390 px,
 * without axe violation. An owner reminds a late club, grants it a solidarity
 * rate and moves the trial of another.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner reminds a late club, grants a solidarity rate and moves a trial", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-money-${stamp}@example.test`,
    late = `Club En Retard ${stamp}`,
    trial = `Club À L'Essai ${stamp}`,
    number = `F-1999-${String(stamp % 10000).padStart(4, "0")}`;
  const orgs: string[] = [];
  try {
    await prepareSignIn(page, db, "Mona Argent", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    const plan = (await db.query("INSERT INTO billing_plan(code,name,amount_cents,period,basis) VALUES($1,'Formule test',24000,'year','organization') RETURNING id", [`e2e-${stamp}`])).rows[0].id as string;
    for (const name of [late, trial]) orgs.push((await db.query("INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id", [name])).rows[0].id);
    const subLate = (await db.query("INSERT INTO billing_subscription(organization_id,plan_id,started_on,created_by) VALUES($1,$2,CURRENT_DATE-90,$3) RETURNING id", [orgs[0], plan, user])).rows[0].id;
    await db.query("INSERT INTO billing_subscription(organization_id,plan_id,started_on,created_by,trial_ends_on,auto_invoice) VALUES($1,$2,CURRENT_DATE,$3,CURRENT_DATE+30,true)", [orgs[1], plan, user]);
    await db.query(
      `INSERT INTO billing_invoice(organization_id,subscription_id,number,label,period_from,period_to,quantity,unit_cents,amount_cents,issued_on,due_on,state,sent_at,created_by)
       VALUES($1,$2,$3,'Formule test',CURRENT_DATE-90,CURRENT_DATE+275,1,24000,24000,CURRENT_DATE-60,CURRENT_DATE-45,'sent',now(),$4)`,
      [orgs[0], subLate, number, user],
    );
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/fr/console/unpaid");
    await expect(page.getByRole("heading", { name: new RegExp(late) })).toBeVisible();
    await axe(page, "hub unpaid");
    expect(await fits(page)).toBe(true);
    await page.getByRole("button", { name: `Relancer maintenant : ${number}` }).click();
    await expect(page.getByRole("status").filter({ hasText: "Rappel envoyé à la présidence." })).toBeVisible();
    expect((await db.query("SELECT reminders FROM billing_invoice WHERE organization_id=$1", [orgs[0]])).rows[0].reminders).toBe(1);

    await page.goto("/fr/console/discounts");
    await page.getByRole("button", { name: "Accorder un tarif solidaire" }).click();
    await page.locator('select[name="organizationId"]').selectOption({ label: late });
    await page.locator('input[name="percent"]').fill("100");
    await page.getByLabel("Jusqu'au").fill("2099-06-30");
    await page.getByLabel("Raison (gardée au journal)").fill("Club en reconstruction");
    await page.getByRole("button", { name: "Accorder", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Tarif solidaire accordé." })).toBeVisible();
    await expect(page.getByText("-100 % du")).toBeVisible();

    await page.getByRole("button", { name: `Changer la fin : ${trial}` }).click();
    await page.getByLabel("Nouvelle fin de l'essai").fill("2099-01-31");
    await page.getByLabel("Raison (gardée au journal)").fill("Saison reportée");
    await page.getByRole("button", { name: "Enregistrer la fin" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Fin de l'essai enregistrée." })).toBeVisible();
    expect((await db.query("SELECT trial_ends_on::text AS d FROM billing_subscription WHERE organization_id=$1", [orgs[1]])).rows[0].d).toBe("2099-01-31");
    await axe(page, "hub discounts");
    expect(await fits(page)).toBe(true);
  } finally {
    for (const o of orgs) {
      await db.query("DELETE FROM billing_solidarity WHERE organization_id=$1", [o]);
      await db.query("UPDATE billing_invoice SET state='cancelled',cancelled_at=now() WHERE organization_id=$1 AND state='sent'", [o]);
    }
    await db.end();
  }
});
