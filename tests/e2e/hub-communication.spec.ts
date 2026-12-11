import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn, unlockHub } from "../support/session";

/**
 * Hub, step 9 (11/12/2026): « Annonces », « Bandeau » and « Nouveautés » at
 * 390 px, without axe violation. An owner who also presides a club announces
 * to her federation, sets a banner that her club then shows, and publishes a
 * release note. Everything stays inside a federation made for the test, so
 * the other tests never see this banner.
 */
async function axe(page: Page, label: string) {
  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}
const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

test("an owner announces to a federation, sets its banner and publishes a release note", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(150000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const stamp = Date.now(),
    email = `hub-comm-${stamp}@example.test`,
    federation = `Fédération Annonces ${stamp}`,
    club = `Club Annonces ${stamp}`,
    sentence = `Assemblée générale lundi ${stamp}`,
    title = `Relances plus claires ${stamp}`;
  let fed = "";
  try {
    await prepareSignIn(page, db, "Nora Annonce", email, "Browser-test-passphrase-2026!");
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    fed = (await db.query("INSERT INTO organization(name,kind) VALUES($1,'federation') RETURNING id", [federation])).rows[0].id;
    const clubId = (await db.query("INSERT INTO organization(name,kind,federation_id) VALUES($1,'club',$2) RETURNING id", [club, fed])).rows[0].id;
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [clubId, user]);
    const mandate = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [clubId, user])).rows[0].id as string;
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    await db.query("INSERT INTO platform_operator(user_id,role) VALUES($1,'owner')", [user]);
    await unlockHub(db, user);
    await page.setViewportSize({ width: 390, height: 844 });

    await page.goto("/fr/console/announcements");
    await page.locator('select[name="scope"]').selectOption("federation");
    await page.locator('select[name="federationId"]').selectOption({ label: federation });
    await page.getByLabel("Titre", { exact: true }).first().fill("Assemblée générale");
    await page.getByLabel("Message", { exact: true }).first().fill("L'assemblée générale de la fédération aura lieu lundi à 19 h.");
    await page.getByRole("button", { name: "Compter les destinataires" }).click();
    await expect(page.getByText("1 personnes dans 1 organisations recevront cette annonce.")).toBeVisible();
    await axe(page, "hub announcements");
    expect(await fits(page)).toBe(true);
    await page.getByRole("button", { name: "Envoyer à 1 personnes" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Annonce envoyée." })).toBeVisible();
    expect(Number((await db.query("SELECT count(*) FROM app_notification WHERE recipient_user_id=$1 AND resource_type='announcement'", [user])).rows[0].count)).toBe(1);

    await page.goto("/fr/console/banner");
    await page.locator('select[name="federationId"]').selectOption({ label: federation });
    await page.locator('select[name="level"]').selectOption("warning");
    await page.getByLabel("Phrase", { exact: true }).first().fill(sentence);
    await expect(page.locator(".platform-notice").filter({ hasText: sentence })).toBeVisible();
    await page.getByRole("button", { name: "Poser le bandeau" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Bandeau posé." })).toBeVisible();
    await axe(page, "hub banner");
    expect(await fits(page)).toBe(true);

    // The club of this federation shows it at the top of its pages.
    await page.goto("/fr");
    await page.evaluate(async (mandateId) => {
      await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "context", mandateId }) });
    }, mandate);
    await page.goto("/fr");
    await expect(page.locator(".platform-notice").filter({ hasText: sentence })).toBeVisible({ timeout: 15000 });
    await axe(page, "club with banner");

    await page.goto("/fr/console/releases");
    // An old date: never « Nouveau », so no window opens in the other tests running meanwhile.
    await page.getByLabel("Date", { exact: true }).fill("2026-01-15");
    await page.getByLabel("Titre", { exact: true }).first().fill(title);
    await page.getByLabel("Texte", { exact: true }).first().fill("Les relances de cotisation disent maintenant le montant et la date.");
    await page.getByRole("button", { name: "Enregistrer le brouillon" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Brouillon enregistré." })).toBeVisible();
    await page.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Publier" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Nouveauté publiée." })).toBeVisible();
    await axe(page, "hub releases");
    expect(await fits(page)).toBe(true);
    await page.goto("/fr/nouveautes");
    await expect(page.getByRole("heading", { name: title })).toBeVisible({ timeout: 15000 });
  } finally {
    // A release note written for everyone would show in the other tests' « Nouveautés »: withdrawn at the end.
    await db.query("UPDATE hub_release SET withdrawn_at=now() WHERE texts->'fr'->>'title'=$1", [title]);
    if (fed) await db.query("UPDATE hub_banner SET stopped_at=now() WHERE federation_id=$1 AND stopped_at IS NULL", [fed]);
    await db.end();
  }
});
