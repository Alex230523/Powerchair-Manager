import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Finances aux normes ASBL, étape 2 : une note de frais déposée depuis le
 * téléphone avec son ticket, validée par une autre personne (quatre yeux),
 * remboursée par un fichier SEPA, puis marquée payée : une dépense au livre.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("expense claims: claimed with a receipt, four eyes, SEPA file, paid into the book", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(240000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `expenses-${Date.now()}@example.test`;
  try {
    await prepareSignIn(page, db, "Expenses president", email, "Browser-test-passphrase-2026!");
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
    const club = (await db.query("INSERT INTO organization(name,kind) VALUES('Expenses club','club') RETURNING id")).rows[0].id;
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, user]);
    const mandate = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [club, user])).rows[0].id;
    await db.query("INSERT INTO bank_account(organization_id,label,iban,holder) VALUES($1,'Compte courant','BE68539007547034','Expenses club ASBL')", [club]);
    // A coach's claim, waiting for the treasury.
    const coach = (await db.query('INSERT INTO "user"(id,name,email,"emailVerified") VALUES(gen_random_uuid()::text,$1,$2,true) RETURNING id', ["Coach Zoé", `coach-${Date.now()}@example.test`])).rows[0].id;
    const coachClaim = (
      await db.query("INSERT INTO expense_claim(organization_id,claimant_id,spent_on,label,category,amount_cents,payee_name,payee_iban) VALUES($1,$2,CURRENT_DATE,'Carburant tournoi','travel',4250,'Zoé Lefèvre','BE71096123456769') RETURNING id", [club, coach])
    ).rows[0].id;
    await db.query("INSERT INTO expense_claim_file(organization_id,claim_id,filename,media_type,content) VALUES($1,$2,'ticket.pdf','application/pdf',$3)", [club, coachClaim, Buffer.from("%PDF-1.4 ticket")]);
    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([page.waitForEvent("load"), page.getByRole("combobox", { name: "Profil actif", exact: true }).selectOption(mandate)]);

    // 1. On a phone, from the menu: the president's own claim, with a photo of the ticket.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/expenses");
    await expect(page.getByRole("heading", { name: "Mes notes de frais", level: 1 })).toBeVisible();
    const form = page.getByRole("region", { name: "Nouvelle note de frais" });
    await form.getByLabel("Montant (€)").fill("18,90");
    await form.getByLabel("Ce que vous avez payé").fill("Ballons d'entraînement");
    await form.getByLabel("Type de dépense").selectOption("equipment");
    await form.getByLabel("Votre numéro de compte (IBAN)").fill("BE62 5100 0754 7061");
    await form.getByLabel("Ticket ou facture").setInputFiles({ name: "ticket.png", mimeType: "image/png", buffer: Buffer.from("89504e470d0a1a0a0000000d49484452", "hex") });
    await form.getByRole("button", { name: "Envoyer au trésorier" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Votre note est envoyée" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Mes notes de frais" }).getByRole("row").filter({ hasText: "Ballons" })).toContainText("En attente");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await axe(page, "my expenses");

    // 2. The treasury: the president cannot approve his own claim; he approves the coach's.
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/fr/funding");
    await page.getByRole("navigation", { name: "Sections des finances" }).getByRole("link", { name: "Notes de frais", exact: true }).click();
    await expect(page).toHaveURL(/\/fr\/funding\/expenses$/);
    const decide = page.getByRole("region", { name: "À décider" });
    await expect(decide.locator("li").filter({ hasText: "Ballons" })).toContainText("une autre personne doit la valider");
    await decide.locator("li").filter({ hasText: "Carburant tournoi" }).getByRole("button", { name: "Valider" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Note validée." })).toBeVisible();
    await axe(page, "expenses to decide");

    // 3. One grouped transfer: a SEPA file to import in the bank.
    const pay = page.getByRole("region", { name: "À rembourser" });
    await pay.getByRole("checkbox", { name: "Rembourser Carburant tournoi" }).check();
    await pay.getByRole("button", { name: /^Préparer le virement groupé/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "Virement groupé prêt" })).toBeVisible();
    const batches = page.getByRole("region", { name: "Virements groupés" });
    const href = await batches.getByRole("link", { name: "Télécharger le fichier SEPA" }).getAttribute("href");
    const file = await page.request.get(href!);
    expect(file.status()).toBe(200);
    const xml = await file.text();
    expect(xml).toContain("pain.001.001.03");
    expect(xml).toContain("<IBAN>BE71096123456769</IBAN>");
    expect(xml).toContain("<CtrlSum>42.50</CtrlSum>");

    // 4. Paid: the claim is an expense in the book, with its receipt.
    await batches.getByRole("button", { name: "Marquer payé" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Virement payé" })).toBeVisible();
    const entry = (await db.query("SELECT t.entry_no,t.amount_cents,(SELECT count(*)::int FROM finance_receipt r WHERE r.transaction_id=t.id) AS receipts FROM finance_transaction t WHERE t.organization_id=$1 AND t.auto_source='expenseClaim'", [club])).rows;
    expect(entry).toEqual([{ entry_no: 1, amount_cents: 4250, receipts: 1 }]);
    await page.getByText("Historique (1)").click();
    await expect(page.getByRole("row").filter({ hasText: "Carburant tournoi" })).toContainText("Écriture n° 1 au livre");
    await axe(page, "expenses paid");
  } finally {
    await db.end();
  }
});
