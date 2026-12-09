import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Finances aux normes ASBL, étape 3 : la trésorerie choisit le régime d'un
 * volontaire et suit ses plafonds ; un volontaire déclare des kilomètres
 * sans ticket, au tarif légal ; les comptes annuels signalent le sponsoring
 * à vérifier pour la TVA.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("volunteer allowance: scheme per year, kilometres at the legal rate, legal signals", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(240000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `volunteers-${Date.now()}@example.test`;
  try {
    await prepareSignIn(page, db, "Volunteers president", email, "Browser-test-passphrase-2026!");
    const signOut = page.getByRole("button", { name: "Se déconnecter" });
    for (let attempt = 0; attempt < 2; attempt++) {
      await page.getByRole("button", { name: "Se connecter", exact: true }).click();
      try {
        await expect(signOut).toBeVisible({ timeout: 8000 });
        break;
      } catch (e) {
        if (attempt) throw e;
        await page.waitForTimeout(11000);
      }
    }
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id;
    await db.query('UPDATE "user" SET "twoFactorEnabled"=true WHERE id=$1', [user]);
    const club = (await db.query("INSERT INTO organization(name,kind) VALUES('Volunteers club','club') RETURNING id")).rows[0].id;
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, user]);
    const mandate = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [club, user])).rows[0].id;
    const coach = (await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES(gen_random_uuid()::text,$1,$2,true) RETURNING id', ["Coach Zoé", `coach-${Date.now()}@example.test`])).rows[0].id;
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, coach]);
    await db.query("INSERT INTO finance_transaction(organization_id,occurred_on,label,direction,category,amount_cents,method,created_by) VALUES($1,CURRENT_DATE,'Sponsor maillots','in','sponsor',300000,'transfer',$2)", [club, user]);
    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("combobox", { name: "Profil actif", exact: true }).selectOption(mandate)]);
    const year = new Date().getFullYear();

    // 1. The treasury puts the coach on the flat allowance for the year.
    await page.goto("/fr/funding/expenses");
    const volunteers = page.getByRole("region", { name: `Volontaires en ${year}` });
    await expect(volunteers).toContainText("Aucun volontaire");
    const scheme = volunteers.getByRole("form", { name: "Régime d'un volontaire" });
    await scheme.getByLabel("Personne").selectOption(coach);
    await scheme.getByLabel(`Régime pour ${year}`).selectOption("flat");
    await scheme.getByRole("button", { name: "Enregistrer le régime" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Régime enregistré." })).toBeVisible();
    await expect(volunteers.getByRole("row").filter({ hasText: "Coach Zoé" })).toContainText("Forfait");
    await axe(page, "volunteers");

    // 2. On a phone, the president (actual costs by default) declares kilometres without a ticket.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/expenses");
    await expect(page.getByRole("region", { name: `Votre défraiement en ${year}` })).toContainText("Frais réels");
    const form = page.getByRole("region", { name: "Nouvelle note de frais" });
    await expect(form.getByLabel("Sorte de note").locator("option")).toHaveText(["Frais réels (avec ticket)", "Kilomètres"]);
    await form.getByLabel("Sorte de note").selectOption("mileage");
    await expect(form.getByLabel("Montant (€)")).toHaveCount(0);
    await form.getByLabel("Kilomètres parcourus").fill("42");
    await form.locator('select[name="vehicle"]').selectOption("bike");
    await form.getByLabel("Ce que vous avez payé").fill("Aller-retour au tournoi");
    await form.getByLabel("Votre numéro de compte (IBAN)").fill("BE62 5100 0754 7061");
    await form.getByRole("button", { name: "Envoyer au trésorier" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Votre note est envoyée" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Mes notes de frais" }).getByRole("row").filter({ hasText: "Aller-retour" })).toContainText("42 km (Vélo)");
    const saved = (await db.query("SELECT kind,km,vehicle,rate,amount_cents FROM expense_claim WHERE organization_id=$1 AND claimant_id=$2", [club, user])).rows[0];
    expect(saved).toMatchObject({ kind: "mileage", km: 42, vehicle: "bike" });
    expect(saved.amount_cents).toBe(Math.round((42 * saved.rate) / 100));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await axe(page, "kilometres claimed");

    // 3. The annual accounts flag the sponsorship, to check with an accountant.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/fr/funding/annual-accounts?year=${year}-01-01`);
    const signals = page.getByRole("region", { name: "À vérifier avec un comptable" });
    await expect(signals).toContainText("Sponsoring encaissé");
    await axe(page, "legal signals");
  } finally {
    await db.end();
  }
});
