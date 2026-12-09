import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";

/**
 * Refonte du design, étape 3 : la couleur du club. Choisie dans Réglages >
 * Club avec un aperçu en direct, enregistrée, posée par le serveur avant le
 * premier rendu (aussi sur une page publique du club) ; puis les pages
 * principales avec plusieurs couleurs (dont une claire et une ajustée), en
 * clair et en sombre, à 1440 et 390 px : pas de débordement, axe propre, une
 * capture chacune (test-results/palettes, dans l'artefact de la CI).
 */
async function axe(page: Page, label: string) {
  const violations = (
    await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze()
  ).violations.map((v) => `${label} ${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations, label).toEqual([]);
}

test("club colour: choice, first paint, public page, every main page in both themes", async ({
  page,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(900000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `palette-club-${Date.now()}@example.test`;
  try {
    await db.query('DELETE FROM "rateLimit"');
    await prepareSignIn(
      page,
      db,
      "Palette president",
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
    const club = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES('Palette club','club') RETURNING id",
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
        "INSERT INTO team(organization_id,season_id,name,color) VALUES($1,$2,'Lions','blue') RETURNING id",
        [club, season],
      )
    ).rows[0].id;
    const player = (
      await db.query(
        "WITH p AS (INSERT INTO person DEFAULT VALUES RETURNING id) INSERT INTO club_person(organization_id,person_id,full_name,birth_date,directory_roles) SELECT $1,p.id,'Lou Palette','2011-03-01','{player}' FROM p RETURNING id",
        [club],
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO team_membership(organization_id,team_id,profile_id,role) VALUES($1,$2,$3,'player')",
      [club, team, player],
    );
    // Design overhaul, step 4: a match ahead, so every colour is checked on the home's match block too.
    const series = (await db.query("INSERT INTO calendar_series(organization_id,interval_days,occurrences,created_by) VALUES($1,0,1,$2) RETURNING id", [club, user])).rows[0].id;
    const matchEvent = (
      await db.query(
        "INSERT INTO calendar_event(organization_id,series_id,ordinal,title,kind,timezone,starts_at,ends_at,local_start,local_end,team_id,responsible_user_id,visibility) VALUES($1,$2,1,'Lions contre Ours','friendly','Europe/Brussels',now()+interval '3 days',now()+interval '3 days 2 hours','2026-12-12T14:00','2026-12-12T16:00',$3,$4,'organization') RETURNING id",
        [club, series, team, user],
      )
    ).rows[0].id;
    await db.query("INSERT INTO match(organization_id,team_id,opponent,kind,starts_at,calendar_event_id,created_by) VALUES($1,$2,'Ours','league',now()+interval '3 days',$3,$4)", [club, team, matchEvent, user]);
    await db.query("INSERT INTO match(organization_id,team_id,opponent,kind,starts_at,status,our_score,their_score,created_by) VALUES($1,$2,'Loups','league',now()-interval '7 days','played',4,2,$3)", [club, team, user]);
    await page.goto("/fr");
    await page.locator(".profile-menu > summary").click();
    await Promise.all([
      page.waitForEvent("load"),
      page
        .getByRole("combobox", { name: "Profil actif", exact: true })
        .selectOption(mandate),
    ]);
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Settings > Club: live preview, then saved.
    await page.goto("/fr/settings/club");
    const card = page.getByRole("region", { name: "Apparence" });
    await card.getByRole("radio", { name: "Bordeaux" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-club", "");
    expect(
      await page.evaluate(() =>
        document.documentElement.style.getPropertyValue("--club"),
      ),
    ).toBe("#592b41");
    await card
      .getByRole("group", { name: "Teinte du fond" })
      .getByRole("button", { name: "Marquée" })
      .click();
    await expect(page.locator("html")).toHaveAttribute("data-tint", "strong");
    await axe(page, "appearance card");
    await card.getByRole("button", { name: "Enregistrer" }).click();
    await expect(card.getByRole("status")).toHaveText("Apparence enregistrée.");
    expect(
      (
        await db.query(
          "SELECT theme_accent,theme_tint FROM organization WHERE id=$1",
          [club],
        )
      ).rows[0],
    ).toEqual({ theme_accent: "#592b41", theme_tint: "strong" });

    // 2. The server sets it before the first paint, and the browser bar follows the colour.
    const html = await (await page.request.get("/fr")).text();
    expect(html).toMatch(/<html[^>]*data-club=""/);
    expect(html).toMatch(
      /<style nonce="[^"]+">html\[data-club\]\{--club:#592b41/,
    );
    expect(html).toMatch(/<meta name="theme-color"[^>]*content="#592b41"/);

    // 3. A public page of the club takes its palette too.
    const token = ("pot" + Date.now().toString(36)).padEnd(24, "x");
    const group = (
      await db.query(
        "INSERT INTO fundraising_group(organization_id,name,created_by) VALUES($1,'Fauteuils',$2) RETURNING id",
        [club, user],
      )
    ).rows[0].id;
    await db.query(
      "INSERT INTO fundraising_pot(organization_id,group_id,name,description,goal_cents,status,public_token,created_by) VALUES($1,$2,'Nouveaux fauteuils','',100000,'open',$3,$4)",
      [club, group, token, user],
    );
    await page.goto(`/fr/cagnotte/${token}`);
    await expect(page.locator("html")).toHaveAttribute("data-club", "");

    // 4. Every main page, light and dark, 1440 and 390 px: no colour, a dark one, a light one, one that is adjusted.
    for (const palette of ["none", "#592b41", "#f2c200", "#e8631a"]) {
      await db.query(
        "UPDATE organization SET theme_accent=$2,theme_tint='light' WHERE id=$1",
        [club, palette === "none" ? null : palette],
      );
      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        for (const width of [1440, 390]) {
          await page.setViewportSize({ width, height: 900 });
          for (const [name, path] of [
            ["home", "/fr"],
            ["players", "/fr/players"],
            ["player", `/fr/players/${player}`],
            ["calendar", "/fr/calendar"],
            ["settings", "/fr/settings/club"],
          ]) {
            await page.goto(path);
            await expect(page.locator("main h1").first()).toBeVisible();
            if (name === "home") await expect(page.locator(".match-hero")).toContainText("Ours");
            if (palette === "none")
              await expect(page.locator("html")).not.toHaveAttribute(
                "data-club",
                /.*/,
              );
            else
              await expect(page.locator("html")).toHaveAttribute(
                "data-club",
                "",
              );
            expect(
              await page.evaluate(
                () => document.documentElement.scrollWidth - window.innerWidth,
              ),
              `${palette} ${scheme} ${width} ${name}`,
            ).toBeLessThanOrEqual(1);
            if (width === 1440) await axe(page, `${palette} ${scheme} ${name}`);
            await page.screenshot({
              path: `test-results/palettes/${palette.replace("#", "")}-${scheme}-${width}-${name}.png`,
              fullPage: true,
            });
          }
        }
      }
    }
  } finally {
    await db.end();
  }
});
