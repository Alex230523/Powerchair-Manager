import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Sport Easy, step 5 (docs/SPORT-EASY.md): a president creates a rotating
 * task for a team from the task list, sees « who did what » and gives out
 * the coming weeks again. Axe on the way, nothing sticks out at 390 px.
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("a rotating task: created for a team, its turns, given out again", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `rotation-${stamp}@example.test`;
  try {
    await prepareSignIn(
      page,
      db,
      "Rita Tour",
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
        [`Club tournant ${stamp}`],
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
    const team = (
      await db.query(
        "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Lions') RETURNING id",
        [club, season],
      )
    ).rows[0].id;
    for (const name of ["Ana Tour", "Ben Tour"]) {
      const person = (
        await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")
      ).rows[0].id;
      const id = (
        await db.query(
          "INSERT INTO club_person(organization_id,person_id,full_name,directory_roles) VALUES($1,$2,$3,'{player}') RETURNING id",
          [club, person, name],
        )
      ).rows[0].id;
      await db.query(
        "INSERT INTO team_membership(organization_id,team_id,profile_id,role,starts_on) VALUES($1,$2,$3,'player',CURRENT_DATE-10)",
        [club, team, id],
      );
    }
    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([
      page.waitForEvent("load"),
      page
        .getByRole("combobox", { name: "Profil actif", exact: true })
        .selectOption(mandate),
    ]);

    await page.goto("/fr/tasks");
    const block = page.locator(".task-rotations");
    await block
      .getByRole("button", { name: "Nouvelle tâche tournante", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Nouvelle tâche tournante",
    });
    await dialog.getByLabel("Tâche", { exact: true }).fill("Goûter");
    await dialog.getByLabel("Entraînement", { exact: true }).check();
    await expect(dialog.getByLabel("Ana Tour", { exact: true })).toBeChecked();
    await expect(dialog.getByLabel("Ben Tour", { exact: true })).toBeChecked();
    await axe(page, "rotation form");
    await dialog
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(block.getByText("Tâche tournante enregistrée.")).toBeVisible();
    const rotation = block.locator(".task-rotation", {
      has: page.getByRole("heading", { name: /Goûter/ }),
    });
    await expect(
      rotation
        .getByRole("region", { name: /Qui a fait quoi/ })
        .getByRole("rowheader"),
    ).toHaveText(["Ana Tour", "Ben Tour"]);
    expect(
      (
        await db.query(
          "SELECT event_kinds,members FROM task_rotation WHERE organization_id=$1",
          [club],
        )
      ).rows[0].event_kinds,
    ).toEqual(["training"]);
    await rotation
      .getByRole("button", {
        name: "Répartir les 8 prochaines semaines",
        exact: true,
      })
      .click();
    await expect(
      block.getByText("Tous les événements à venir ont déjà leur tâche."),
    ).toBeVisible();
    await axe(page, "rotations");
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
