import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Sport Easy, step 6 (docs/SPORT-EASY.md): a president types an opponent and
 * a competition in the match form, finds them filed in the book under the
 * list, completes the opponent's record and sees the matchday on the match.
 * Axe on the way, nothing sticks out at 390 px.
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("the book of opponents: filed from a match, completed, shown with its record", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `book-${stamp}@example.test`;
  try {
    await prepareSignIn(
      page,
      db,
      "Rita Carnet",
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
    const club = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES($1,'club') RETURNING id",
        [`Club carnet ${stamp}`],
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
      [club, user],
    );
    const mandate = (
      await db.query(
        "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id",
        [club, user],
      )
    ).rows[0].id;
    const season = (
      await db.query(
        "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
        [club],
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Lions')",
      [club, season],
    );
    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([
      page.waitForEvent("load"),
      page
        .getByRole("combobox", { name: "Profil actif", exact: true })
        .selectOption(mandate),
    ]);

    await page.goto("/fr/matches");
    await page
      .getByRole("button", { name: "Nouveau match", exact: true })
      .first()
      .click();
    await page.getByRole("dialog", { name: "Quel match ?" }).getByRole("button", { name: /^Compétition/ }).click();
    const form = page.getByRole("dialog", { name: "Nouveau match" });
    await form.locator("#m-opponent").fill("  fc   carnet ");
    await form.locator("#m-competition").fill("Coupe du Carnet");
    await form.locator("#m-kind").selectOption("cup");
    await form.locator("#m-matchday").fill("4");
    await form.locator("#m-start").fill("2027-01-16T14:00");
    await axe(page, "match form");
    await form.getByRole("button", { name: /Enregistrer/ }).click();
    await expect(form).toBeHidden();
    expect(
      (
        await db.query(
          "SELECT opponent,competition,matchday FROM match WHERE organization_id=$1",
          [club],
        )
      ).rows,
    ).toEqual([
      { opponent: "fc carnet", competition: "Coupe du Carnet", matchday: 4 },
    ]);

    const book = page.locator(".match-book").first();
    await book.getByRole("button", { name: /Carnet des adversaires/ }).click();
    const row = book.getByRole("row", { name: /fc carnet/ });
    await expect(row).toBeVisible();
    await row
      .getByRole("button", { name: "Modifier : fc carnet", exact: true })
      .click();
    const edit = page.getByRole("dialog", { name: "Modifier : fc carnet" });
    await edit.locator("#book-name").fill("FC Carnet");
    await edit.locator("#book-city").fill("Namur");
    await edit.locator("#book-email").fill("contact@example.test");
    await axe(page, "opponent form");
    await edit
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByText("Fiche enregistrée.")).toBeVisible();
    await expect(
      book.getByRole("rowheader", { name: /FC Carnet · Namur/ }),
    ).toBeVisible();
    await expect(
      book.getByRole("link", { name: "contact@example.test" }),
    ).toBeVisible();
    expect(
      (
        await db.query("SELECT opponent FROM match WHERE organization_id=$1", [
          club,
        ])
      ).rows,
    ).toEqual([{ opponent: "FC Carnet" }]);

    const cups = page.locator(".match-book").nth(1);
    await cups.getByRole("button", { name: /Compétitions/ }).click();
    await expect(
      cups.getByRole("rowheader", { name: "Coupe du Carnet" }),
    ).toBeVisible();
    await axe(page, "book");
    await page.setViewportSize({ width: 390, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  } finally {
    await db.end();
  }
});
