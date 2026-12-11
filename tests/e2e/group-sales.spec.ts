import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Finances aux normes ASBL, étape 7 : la présidence crée une vente de
 * gaufres, confie 20 boîtes à une équipe, note un retour (2 invendues et un
 * versement en liquide) : le reste dû se recalcule et la recette entre au livre.
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("vente groupée : stock confié, retour noté, recette au livre", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(180000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `sales-${Date.now()}@example.test`;
  try {
    await prepareSignIn(
      page,
      db,
      "Ventes présidente",
      email,
      "Browser-test-passphrase-2026!",
    );
    await page
      .getByRole("button", { name: "Se connecter", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Se déconnecter" }),
    ).toBeVisible({ timeout: 15000 });
    const user = (
      await db.query('SELECT id FROM "user" WHERE email=$1', [email])
    ).rows[0].id;
    await db.query('UPDATE "user" SET "twoFactorEnabled"=true WHERE id=$1', [
      user,
    ]);
    const org = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES('Ventes club','club') RETURNING id",
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
      [org, user],
    );
    const mandate = (
      await db.query(
        "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id",
        [org, user],
      )
    ).rows[0].id;
    const season = (
      await db.query(
        "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
        [org],
      )
    ).rows[0].id;
    const team = (
      await db.query(
        "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Les Tigres U15') RETURNING id",
        [org, season],
      )
    ).rows[0].id;

    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([
      page.waitForEvent("load"),
      page
        .getByRole("combobox", { name: "Profil actif", exact: true })
        .selectOption(mandate),
    ]);

    await page.goto("/fr/funding/sales");
    await expect(
      page.getByRole("heading", { level: 1, name: "Ventes groupées" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Ventes groupées" }),
    ).toHaveAttribute("aria-current", "page");
    const create = page.locator("#group-sale-new");
    await create.getByLabel("Nom de la vente").fill("Gaufres de Noël");
    await create.getByLabel("Article vendu").fill("boîte");
    await create.getByLabel("Prix de vente à l'unité (€)").fill("7");
    await create.getByLabel("Stock acheté").fill("50");
    await create.getByLabel("Coût d'achat à l'unité (€, facultatif)").fill("3");
    await create.getByRole("button", { name: "Enregistrer" }).click();
    await expect(page.getByRole("status")).toHaveText("Vente enregistrée.");

    const card = page
      .locator("[id^='group-sale-']:not([id$='-title'])")
      .filter({ hasText: "Gaufres de Noël" });
    await card.getByLabel("À qui").selectOption({ label: "Les Tigres U15" });
    await card.getByLabel("Quantité", { exact: true }).fill("20");
    await card.getByRole("button", { name: "Confier du stock" }).click();
    await expect(page.getByRole("status")).toHaveText("Stock confié.");
    await expect(
      card.getByRole("row", { name: /Les Tigres U15/ }),
    ).toContainText("140,00");

    await card.getByText("Noter un retour pour Les Tigres U15").click();
    await card.getByLabel("Invendus rendus").fill("2");
    await card.getByLabel("Montant versé (€)").fill("100");
    await card.getByRole("button", { name: "Noter le retour" }).click();
    await expect(page.getByRole("status")).toHaveText("Retour noté.");
    // (20 − 2) × 7 € − 100 € = 26 €
    await expect(
      card.getByRole("row", { name: /Les Tigres U15/ }),
    ).toContainText("26,00");
    await expect(card).toContainText("écriture n°");
    await axe(page, "ventes groupées");

    const entry = (
      await db.query(
        "SELECT amount_cents,method,direction FROM finance_transaction WHERE organization_id=$1 AND auto_source='groupSale'",
        [org],
      )
    ).rows;
    expect(entry).toEqual([
      { amount_cents: 10000, method: "cash", direction: "in" },
    ]);

    // La fiche de l'équipe montre sa part, en lecture seule (demande d'Alex du 11/12).
    await page.goto(`/fr/teams/${team}`);
    const share = page.locator("#team-sales");
    await expect(share).toContainText("Gaufres de Noël");
    await expect(share).toContainText("Reste à verser : 26,00");
    await expect(share.getByRole("button")).toHaveCount(0);
    await axe(page, "part de l'équipe");
    await page.goto("/fr/funding/sales");
    await card.getByRole("button", { name: "Annuler ce retour" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Retour annulé, et sa recette aussi.",
    );
    await expect(
      card.getByRole("row", { name: /Les Tigres U15/ }),
    ).toContainText("140,00");
  } finally {
    await db.end();
  }
});
