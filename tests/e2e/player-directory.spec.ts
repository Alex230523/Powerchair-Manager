import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { signUpVia } from "../support/session";
test("player listing, personal then sporting profile, former players and dedicated management screens", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(90000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL }),
    origin = "http://127.0.0.1:3100";
  try {
    await db.query('DELETE FROM "rateLimit"');
    const signup = await signUpVia(page, db, {
      headers: { origin },
      data: {
        email: `player-list-${Date.now()}@example.test`,
        name: "Directory president",
        password: "Test-fixture-password-2026!",
      },
    });
    expect(signup.status()).toBe(200);
    const user = (await signup.json()).user.id;
    await db.query('UPDATE "user" SET "twoFactorEnabled"=true WHERE id=$1', [
      user,
    ]);
    const org = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES('Powerchair test','club') RETURNING id",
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
    expect(
      (
        await page.request.post("/api/workspace", {
          headers: { origin },
          data: { action: "context", mandateId: mandate },
        })
      ).status(),
    ).toBe(200);
    await page.goto("/fr/players");
    await page
      .getByRole("button", { name: "Ajouter un joueur", exact: true })
      .click();
    let modal = page.getByRole("dialog");
    await modal.getByLabel("Nom complet", { exact: true }).fill("Camille Test");
    await modal
      .getByLabel("Date de naissance", { exact: true })
      .fill("2001-02-03");
    await modal.getByRole("button", { name: "Créer", exact: true }).click();
    await expect(
      page.getByRole("dialog", { name: "Camille Test", exact: true }),
    ).toBeVisible();
    // Wave 17 (J1): one sheet, in a window: the sporting tab edits position and number.
    modal = page.getByRole("dialog");
    // 40: the presidency lands on « Vue d'ensemble ».
    await modal.getByRole("tab", { name: "Vue personnelle" }).click();
    await expect(
      modal.getByRole("heading", { name: "Informations personnelles" }),
    ).toBeVisible();
    await modal.getByRole("tab", { name: "Vue sportive" }).click();
    await modal.getByRole("button", { name: "Modifier : Poste et numéro" }).click();
    await modal.getByLabel("Poste", { exact: true }).fill("Gardien");
    await modal.getByLabel("Numéro", { exact: true }).fill("7");
    await modal.getByRole("button", { name: "Enregistrer", exact: true }).click();
    await expect(modal.getByRole("status")).toContainText(/enregistr/i);
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
    await page.screenshot({ path: "test-results/player-profile.png" });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("row").filter({ hasText: "Camille Test" }),
    ).toContainText("Gardien");
    await page.screenshot({ path: "test-results/player-list.png" });
    // Navigation, step 3: one main button; the shortcuts sit in « Plus d'actions ».
    await page.locator("main").getByRole("button", { name: "Plus d'actions", exact: true }).click();
    await expect(
      page
        .locator("main")
        .getByRole("link", { name: "Gestion des inscriptions", exact: true }),
    ).toHaveAttribute("href", "/fr/registrations");
    await expect(
      page
        .locator("main")
        .getByRole("link", { name: "Cotisations", exact: true }),
    ).toHaveAttribute("href", "/fr/dues");
    await expect(page.locator("main").getByRole("button", { name: "Exporter", exact: true })).toBeVisible();
    await expect(page.locator("main").getByRole("button", { name: "Importer (Excel)", exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    // The team and position filters sit behind « Filtrer », with their count.
    const filter = page.locator("main").getByRole("button", { name: /^Filtrer/ });
    await expect(page.locator("#directory-team")).toBeHidden();
    await filter.click();
    await expect(filter).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#directory-team")).toBeVisible();
    await page
      .getByRole("button", { name: "Vers les anciens joueurs", exact: true })
      .click();
    // The departure window asks why.
    await page.getByRole("dialog").getByRole("radio", { name: "A déménagé" }).check();
    await page
      .getByRole("button", { name: "Enregistrer le départ", exact: true })
      .click();
    await expect(
      page.getByRole("row").filter({ hasText: "Camille Test" }),
    ).toHaveCount(0);
    // Navigation, step 1: current and former players are tabs above the page.
    await page
      .locator(".section-tabs")
      .getByRole("link", { name: "Anciens joueurs", exact: true })
      .click();
    await expect(
      page.getByRole("row").filter({ hasText: "Camille Test" }),
    ).toContainText("A déménagé");
    await page.getByRole("button", { name: "Réintégrer", exact: true }).click();
    await page
      .getByRole("button", { name: "Confirmer la réintégration", exact: true })
      .click();
    await page
      .locator(".section-tabs")
      .getByRole("link", { name: "Joueurs", exact: true })
      .click();
    await expect(
      page.getByRole("row").filter({ hasText: "Camille Test" }),
    ).toBeVisible();
    await page.setViewportSize({ width: 375, height: 812 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: "test-results/player-mobile.png" });
    for (const [url, title] of [
      ["/en/coaches", "Coaches"],
      ["/nl/funding", "Financiën"],
      ["/fr/settings", "Réglages"],
    ]) {
      await page.goto(url);
      await expect(
        page.getByRole("heading", { name: title, exact: true, level: 1 }),
      ).toBeVisible();
    }
    await page.goto("/en/players");
    await expect(
      page.getByRole("row").filter({ hasText: "Camille Test" }),
    ).toBeVisible();
    expect(
      (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations,
    ).toEqual([]);
  } finally {
    await db.end();
  }
});
