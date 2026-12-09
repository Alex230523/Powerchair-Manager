import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 2 (06/12/2026): an operator creates a club from « Créer une
 * organisation », lands on its page, sees the president's invitation,
 * resends it and cancels it; at 390 px, without axe violation.
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("an operator creates a club and follows its president's invitation", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(120000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now();
  try {
    const email = `hub-create-${stamp}@example.test`;
    await prepareSignIn(
      page,
      db,
      "Gestionnaire Hub",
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
    ).rows[0].id as string;
    await db.query(
      "INSERT INTO platform_operator(user_id,role) VALUES($1,'support')",
      [user],
    );
    await unlockHub(db, user);
    const fed = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES($1,'federation') RETURNING id",
        [`Fédé hub ${stamp}`],
      )
    ).rows[0].id as string;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/fr/console/organizations");
    await page.getByRole("link", { name: "Créer une organisation" }).click();
    await expect(page).toHaveURL(/\/fr\/console\/organizations\/new$/);
    await expect(
      page.getByRole("heading", { name: "Créer une organisation" }).first(),
    ).toBeVisible();
    await axe(page, "create");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
    const name = `Club hub ${stamp}`;
    await page.getByLabel("Nom", { exact: true }).first().fill(name);
    await page.getByLabel("Ville").fill("Namur");
    await page.getByRole("combobox", { name: /^Fédération/ }).selectOption(fed);
    await page.getByLabel("Prénom").fill("Camille");
    await page
      .getByRole("group", { name: "Premier président" })
      .getByLabel("Nom", { exact: true })
      .fill("Test");
    await page
      .getByRole("group", { name: "Premier président" })
      .getByLabel("E-mail")
      .fill(`president-${stamp}@example.test`);
    await page
      .getByRole("button", { name: "Créer et inviter le président" })
      .click();
    await expect(page).toHaveURL(
      /\/fr\/console\/organizations\/[0-9a-f-]{36}$/,
      { timeout: 15000 },
    );
    await expect(page.getByRole("heading", { name })).toBeVisible();
    const row = (
      await db.query(
        "SELECT id,federation_id,federation_request_id FROM organization WHERE name=$1",
        [name],
      )
    ).rows[0];
    expect(row).toMatchObject({
      federation_id: null,
      federation_request_id: fed,
    });
    const card = page.locator("#console-presidency");
    await expect(card).toContainText(`president-${stamp}@example.test`);
    await expect(card).toContainText("En attente");
    await card.getByRole("button", { name: "Renvoyer" }).click();
    await expect
      .poll(
        async () =>
          (
            await db.query(
              "SELECT count(*)::int AS n FROM invitation WHERE organization_id=$1",
              [row.id],
            )
          ).rows[0].n,
      )
      .toBe(2);
    await card.getByRole("button", { name: "Annuler l'invitation" }).click();
    await expect(card).toContainText("Annulée");
    await expect(
      card.getByRole("button", { name: "Inviter un président" }),
    ).toBeVisible();
    await axe(page, "organization");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    ).toBe(true);
  } finally {
    await db.end();
  }
});
