import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Finances aux normes ASBL, étape 6 : une joueuse adulte demande une aide sur
 * sa cotisation ; la présidence la lit et l'accorde ; la joueuse lit la
 * réponse, et la cotisation est réduite.
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
async function become(page: Page, mandate: string) {
  await page.goto("/fr");
  await page.locator(".profile-menu > summary").click();
  await Promise.all([
    page.waitForEvent("load"),
    page
      .getByRole("combobox", { name: "Profil actif", exact: true })
      .selectOption(mandate),
  ]);
}

test("aide solidaire : demandée par la famille, lue et accordée par la présidence seule", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(180000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `solidarity-${Date.now()}@example.test`;
  try {
    await prepareSignIn(
      page,
      db,
      "Solidarité présidente",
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
        "INSERT INTO organization(name,kind) VALUES('Solidarité club','club') RETURNING id",
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
      [org, user],
    );
    const president = (
      await db.query(
        "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id",
        [org, user],
      )
    ).rows[0].id;
    const player = (
      await db.query(
        "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'player') RETURNING id",
        [org, user],
      )
    ).rows[0].id;
    const season = (
      await db.query(
        "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'2026-27',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id",
        [org],
      )
    ).rows[0].id;
    const profile = (
      await db.query(
        "INSERT INTO club_person(organization_id,person_id,full_name,birth_date) SELECT $1,id,'Inès Solidaire','1995-01-01' FROM person WHERE user_id=$2 RETURNING id",
        [org, user],
      )
    ).rows[0].id;

    // La présidence émet une cotisation de 240 € par l'API de l'écran.
    await become(page, president);
    const origin = new URL(page.url()).origin;
    const post = (body: Record<string, unknown>) =>
      page.request.post("/api/dues", {
        headers: { Origin: origin },
        data: { organizationId: org, ...body },
      });
    const plan = await (
      await post({
        action: "plan",
        seasonId: season,
        category: "Joueur",
        amountCents: 24000,
        maxInstallments: 2,
        firstDue: "2026-11-01",
      })
    ).json();
    expect(
      (
        await post({
          action: "issueMany",
          planId: plan.id,
          target: { kind: "person", profileId: profile },
          installments: 2,
          firstDue: "2026-11-01",
          exemptions: [],
          excluded: [],
          notify: false,
        })
      ).status(),
    ).toBe(200);

    // 1. La joueuse demande une aide, sans justificatif.
    await become(page, player);
    await page.goto("/fr/dues");
    const ask = page.locator("#dues-solidarity");
    await expect(ask).toContainText(
      "Seule la présidence du club lit votre demande",
    );
    await ask
      .getByLabel("Un mot pour la présidence (facultatif)")
      .fill("Une année difficile, merci.");
    await ask.getByRole("button", { name: "Demander une aide" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Demande envoyée" }),
    ).toBeVisible();
    await expect(ask).toContainText("En cours");
    await axe(page, "family request");

    // 2. La présidence la lit et accorde 100 €.
    await become(page, president);
    await page.goto("/fr/dues");
    const inbox = page.locator("#dues-solidarity-inbox");
    await expect(inbox).toContainText("Une année difficile, merci.");
    await axe(page, "presidency inbox");
    await inbox.getByLabel("Aide accordée (€)").fill("100");
    await inbox
      .getByLabel("Réponse à la famille (facultatif)")
      .fill("Le club prend 100 € en charge.");
    await inbox.getByRole("button", { name: "Accorder", exact: true }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Aide accordée" }),
    ).toBeVisible();
    await expect(inbox).toContainText("Aucune demande en attente.");
    expect(
      (
        await db.query(
          "SELECT net_cents FROM dues_receivable WHERE profile_id=$1",
          [profile],
        )
      ).rows[0].net_cents,
    ).toBe(14000);
    expect(
      (
        await db.query(
          "SELECT message_sealed FROM solidarity_request WHERE organization_id=$1",
          [org],
        )
      ).rows[0].message_sealed,
    ).toBeNull();

    // 3. La joueuse lit la réponse.
    await become(page, player);
    await page.goto("/fr/dues");
    await expect(page.locator("#dues-solidarity")).toContainText("Accordée");
    await expect(page.locator("#dues-solidarity")).toContainText(
      "Le club prend 100 € en charge.",
    );
  } finally {
    await db.end();
  }
});
