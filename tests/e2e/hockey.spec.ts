import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { prepareSignIn } from "../support/session";
import { brusselsDay } from "../../src/lib/today";

/**
 * Multi-sport, step 8d: a hockey club from the line-up to the pitch side.
 * The team plays in a division: the line-up counts its starters, points and
 * hand sticks against that format; at the pitch side a T-stick goal counts
 * two and a yellow card starts a two-minute penalty. Axe on both screens.
 */
async function axe(page: Page, label: string) {
  const v = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((x) => `${label} ${x.id}: ${x.nodes[0]?.target.join(" ")}`);
  expect(v, label).toEqual([]);
}

test("a hockey match: the line-up's count, a T-stick goal for two, a penalty", async ({ page }) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use test:e2e:db");
  test.setTimeout(180000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL });
  const email = `hockey-${Date.now()}@example.test`;
  try {
    await prepareSignIn(page, db, "Hugo Crosse", email, "Browser-test-passphrase-2026!");
    await page.getByRole("button", { name: "Se connecter", exact: true }).click();
    await expect(page.getByRole("button", { name: "Se déconnecter" })).toBeVisible({ timeout: 15000 });
    const user = (await db.query('SELECT id FROM "user" WHERE email=$1', [email])).rows[0].id as string;
    const federation = (await db.query("INSERT INTO organization(name,kind,sport) VALUES('Fédé hockey','federation','powerchair_hockey') RETURNING id")).rows[0].id;
    const club = (await db.query("INSERT INTO organization(name,kind,federation_id,sport) VALUES('Club des Crosses','club',$1,'powerchair_hockey') RETURNING id", [federation])).rows[0].id as string;
    await db.query("INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)", [club, user]);
    const mandate = (await db.query("INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,'club_president') RETURNING id", [club, user])).rows[0].id as string;
    const season = (await db.query("INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'Saison hockey',CURRENT_DATE-60,CURRENT_DATE+240) RETURNING id", [club])).rows[0].id;
    const team = (await db.query("INSERT INTO team(organization_id,season_id,name,competition_format) VALUES($1,$2,'Castors','division') RETURNING id", [club, season])).rows[0].id as string;
    const label = (await db.query("SELECT CASE WHEN to_char(CURRENT_DATE,'MM-DD')>='07-01' THEN to_char(CURRENT_DATE,'YYYY')||'-'||to_char(CURRENT_DATE+interval '1 year','YY') ELSE to_char(CURRENT_DATE-interval '1 year','YYYY')||'-'||to_char(CURRENT_DATE,'YY') END AS l")).rows[0].l;
    const player = async (name: string, klass: string, stick: string, n: number) => {
      const person = (await db.query("INSERT INTO person DEFAULT VALUES RETURNING id")).rows[0].id;
      const id = (await db.query("INSERT INTO club_person(organization_id,person_id,full_name,birth_date,directory_roles) VALUES($1,$2,$3,'2000-01-01','{player}') RETURNING id", [club, person, name])).rows[0].id as string;
      await db.query("INSERT INTO team_membership(organization_id,team_id,profile_id,role,starts_on) VALUES($1,$2,$3,'player',CURRENT_DATE-30)", [club, team, id]);
      await db.query("INSERT INTO license(federation_id,organization_id,profile_id,season,number,status,requested_by) VALUES($1,$2,$3,$4,$5,'active',$6)", [federation, club, id, label, `H-${n}`, user]);
      await db.query("INSERT INTO player_sport_profile(profile_id,organization_id,classification,stick) VALUES($1,$2,$3,$4)", [id, club, klass, stick]);
      return id;
    };
    const tina = await player("Tina Tstick", "1.5", "t_stick", 1);
    const hana = await player("Hana Main", "4", "hand", 2);
    await page.goto("/fr");
    await page.evaluate(async (id) => {
      await fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "context", mandateId: id }) });
    }, mandate);
    const day = brusselsDay(new Date(Date.now() + 2 * 86400000));
    const created = await page.evaluate(
      async (x) => (await (await fetch("/api/matches", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organizationId: x.club, action: "create", teamId: x.team, opponent: "Phoques", home: true, kind: "league", competition: "", startsAt: `${x.day}T14:00`, venue: "Salle", calendarEventId: null, notes: "" }) })).json()) as { id: string },
      { club, team, day },
    );
    await db.query("UPDATE attendance_invitation i SET response='present' FROM attendance_register r JOIN match m ON m.calendar_event_id=r.event_id WHERE i.register_id=r.id AND m.id=$1", [created.id]);
    await page.evaluate(
      async (x) => {
        await fetch("/api/matches/journey", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ organizationId: x.club, id: x.match, action: "lineup", players: [{ profileId: x.tina, starter: true, jerseyNumber: 7 }, { profileId: x.hana, starter: true, jerseyNumber: 9 }] }),
        });
      },
      { club, match: created.id, tina, hana },
    );

    // The line-up: two starters out of four in a division, 5.5 points (no cap there), one hand stick out of two.
    await page.goto(`/fr/matches/${created.id}`);
    await expect(page.getByText("2 / 4 titulaires · 5,5 points · 1 / 2 crosses à main")).toBeVisible();
    await axe(page, "line-up");

    // The pitch side: a T-stick goal is two, a yellow card two minutes off.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("link", { name: "Ouvrir au bord du terrain" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Castors");
    await page.getByRole("tab", { name: "Match" }).click();
    await page.getByRole("button", { name: /(^|\s)But pour nous$/ }).click();
    await page.getByLabel("Buteur").selectOption(tina);
    await page.getByRole("button", { name: "But en T (2 points)" }).click();
    await expect(page.locator(".sideline-score")).toHaveText("2 - 0");
    await page.getByRole("button", { name: "Carton", exact: true }).click();
    await page.locator("#side-card-player").selectOption(hana);
    await page.getByRole("button", { name: "Carton", exact: true }).last().click();
    await expect(page.getByText("Hana Main · Carton jaune · encore 2:00")).toBeVisible();
    await axe(page, "pitch side");
    await expect.poll(async () => (await db.query("SELECT count(*)::int AS n FROM match_live_event WHERE match_id=$1 AND kind IN ('goal_t_stick','yellow') AND cancelled_at IS NULL", [created.id])).rows[0].n).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: "test-results/hockey-390.png", fullPage: true });
  } finally {
    await db.end();
  }
});
