import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { Pool } from "pg";
import { localAt, shiftLocal } from "../../src/domains/calendar/time";
import { signUpVia } from "../support/session";
const origin = "http://127.0.0.1:3100";
async function accessible(page: Page) {
  // A view button clicked low on the page scrolls it: the header's actions then sit under the
  // sticky top bar, which axe reads as covered targets. The check runs from the top of the page.
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 320, height: 720 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.setViewportSize({ width: 1280, height: 900 });
}
test("calendar venue, recurring exceptions, cancellation, views and revoked private ICS", async ({
  page,
  browser,
}) => {
  test.skip(!process.env.PFM_E2E_DATABASE_URL, "Use npm run test:e2e:db");
  test.setTimeout(120000);
  const db = new Pool({ connectionString: process.env.PFM_E2E_DATABASE_URL }),
    playerContext = await browser.newContext({ baseURL: origin }),
    playerPage = await playerContext.newPage(),
    anon = await browser.newContext();
  try {
    await db.query('DELETE FROM "rateLimit"');
    const password = "Calendar-fixture-only-2026!";
    async function signup(target: Page, name: string) {
      const r = await signUpVia(target, db, {
        headers: { origin },
        data: {
          name,
          email: "calendar-" + crypto.randomUUID() + "@example.test",
          password,
        },
      });
      expect(r.status()).toBe(200);
      return (await r.json()).user;
    }
    const admin = await signup(page, "Calendar President"),
      player = await signup(playerPage, "Calendar Player");
    const org = (
      await db.query(
        "INSERT INTO organization(name,kind) VALUES('Club Planning','club') RETURNING id",
      )
    ).rows[0].id;
    for (const [user, role, target] of [
      [admin, "club_president", page],
      [player, "player", playerPage],
    ] as const) {
      await db.query(
        "INSERT INTO organization_membership(organization_id,user_id) VALUES($1,$2)",
        [org, user.id],
      );
      const m = (
        await db.query(
          "INSERT INTO role_assignment(organization_id,user_id,role) VALUES($1,$2,$3) RETURNING id",
          [org, user.id, role],
        )
      ).rows[0].id;
      expect(
        (
          await target.request.post("/api/workspace", {
            headers: { origin },
            data: { action: "context", mandateId: m },
          })
        ).status(),
      ).toBe(200);
    }
    const season = (
        await db.query(
          "INSERT INTO season(organization_id,name,starts_on,ends_on) VALUES($1,'Planning pilote','2020-01-01','2099-12-31') RETURNING id",
          [org],
        )
      ).rows[0].id,
      team = (
        await db.query(
          "INSERT INTO team(organization_id,season_id,name) VALUES($1,$2,'Équipe pilote') RETURNING id",
          [org, season],
        )
      ).rows[0].id,
      profile = (
        await db.query(
          "INSERT INTO club_person(organization_id,person_id,full_name,birth_date) SELECT $1,id,'Calendar Player','1990-01-01' FROM person WHERE user_id=$2 RETURNING id",
          [org, player.id],
        )
      ).rows[0].id;
    await db.query(
      "INSERT INTO team_membership(organization_id,team_id,profile_id,role) VALUES($1,$2,$3,'player')",
      [org, team, profile],
    );
    for (const locale of ["fr", "nl"]) {
      await page.goto("/" + locale + "/calendar");
      // Wave 15: the agenda card is titled with the period, its views in a segmented control.
      await expect(page.getByRole("group", { name: locale === "fr" ? "Vue" : "Weergave", exact: true })).toBeVisible();
      await accessible(page);
    }
    await page.goto("/fr/calendar");
    // Wave 17 (C4): « Ajouter un lieu » in the header opens the place window.
    // Navigation, step 4: « Ajouter un lieu » sits in « Plus d'actions ».
    await page.locator("main").getByRole("button", { name: "Plus d'actions", exact: true }).click();
    await page.getByRole("button", { name: "Ajouter un lieu", exact: true }).click();
    const placeWindow = page.getByRole("dialog", { name: "Ajouter un lieu" });
    await placeWindow.getByLabel("Nom du lieu", { exact: true }).fill("Salle pilote");
    await placeWindow.getByLabel("Adresse", { exact: true }).fill("Rue du sport 1");
    await placeWindow.getByLabel("Capacité (facultative)", { exact: true }).fill("10");
    await placeWindow.getByLabel("Accès PMR", { exact: true }).check();
    await placeWindow.getByLabel("Recharge", { exact: true }).check();
    await placeWindow
      .getByRole("button", { name: "Enregistrer le lieu", exact: true })
      .click();
    await expect(placeWindow).toHaveCount(0);
    await expect
      .poll(async () => (await db.query("SELECT count(*)::int AS n FROM calendar_place WHERE organization_id=$1 AND name='Salle pilote'", [org])).rows[0].n)
      .toBe(1);
    const date = shiftLocal(localAt(new Date(), "Europe/Brussels"), 14).slice(
        0,
        10,
      );
    // Wave 15: each event is a button named in full ("…, mardi 4 novembre de 18 h à 20 h, Salle pilote").
    const scheduled = /^Entraînement pilote(?!.*Annulé$)/,
      cancelled = /^Entraînement pilote.*Annulé$/;
    await page.getByLabel("Date de référence", { exact: true }).fill(date);
    await page.getByRole("group", { name: "Vue", exact: true }).getByRole("button", { name: "Liste", exact: true }).click();
    await page
      .getByRole("button", { name: "Nouvel événement", exact: true })
      .click();
    await expect(page.locator("#event-zone")).toHaveCount(0);
    await page.getByLabel("Titre", { exact: true }).fill("Entraînement pilote");
    await page
      .getByLabel("Début (heure locale)", { exact: true })
      .fill(date + "T18:00");
    await page
      .getByLabel("Fin (heure locale)", { exact: true })
      .fill(date + "T20:00");
    const editor = page.locator("form").filter({
      has: page.getByRole("button", {
        name: "Enregistrer l’événement",
        exact: true,
      }),
    });
    await editor.getByRole("combobox", { name: "Équipe", exact: true }).selectOption(team);
    // 1: one search for the place.
    await editor.getByRole("combobox", { name: "Lieu", exact: true }).fill("Salle pil");
    await page.locator("li[role=option]").filter({ hasText: /^Salle pilote/ }).click();
    // Wave 16 (E1): responsible, visibility and attachments live in « Avancé ».
    await editor.locator("summary", { hasText: "Avancé" }).click();
    await editor.getByRole("combobox", { name: "Visibilité", exact: true }).selectOption("team");
    // Sport Easy, step 1: the meeting time, a quarter of an hour before the start.
    await editor.getByLabel("Heure de rendez-vous", { exact: true }).selectOption("15");
    await editor.getByRole("combobox", { name: "Récurrence", exact: true }).selectOption("7");
    await editor
      .getByLabel("Nombre d’occurrences (maximum 52)", { exact: true })
      .fill("3");
    await editor
      .getByRole("button", { name: "Enregistrer l’événement", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: scheduled }),
    ).toHaveCount(3);
    expect((await db.query("SELECT array_agg(DISTINCT meet_minutes_before) AS m FROM calendar_event WHERE organization_id=$1", [org])).rows[0].m).toEqual([15]);
    // Sport Easy, step 1: the list says when to be there; the sheet shows the answers first,
    // the meeting time, the map and the tasks of the event.
    await expect(page.locator(".planner-list").getByText("Rendez-vous à 17:45").first()).toBeVisible();
    // Sport Easy, step 2: the list opens on « À venir ».
    await expect(page.getByRole("heading", { name: /^À venir/ })).toBeVisible();
    await page.getByRole("button", { name: scheduled }).first().click();
    const firstSheet = page.locator("#event-details");
    await expect(firstSheet.locator(".sheet-meet dd")).toHaveText("17:45");
    await expect(firstSheet.getByRole("link", { name: "Voir sur la carte", exact: true })).toHaveAttribute("href", /openstreetmap\.org\/search\?query=Rue/);
    const tasks = firstSheet.locator("section", { has: page.getByRole("heading", { name: "Tâches", exact: true }) });
    await tasks.getByLabel("Tâche", { exact: true }).fill("Apporter les ballons");
    await tasks.getByLabel("Calendar Player", { exact: true }).check();
    await tasks.getByRole("button", { name: "Ajouter la tâche", exact: true }).click();
    await expect(tasks.getByText("Apporter les ballons", { exact: true })).toBeVisible();
    await expect
      .poll(async () => (await db.query("SELECT count(*)::int AS n FROM task t JOIN task_assignee a ON a.task_id=t.id WHERE t.organization_id=$1 AND t.event_id IS NOT NULL AND a.profile_id=$2", [org, profile])).rows[0].n)
      .toBe(1);
    await accessible(page);
    await page.keyboard.press("Escape");
    const records = (
      await db.query(
        "SELECT id FROM calendar_event WHERE organization_id=$1 ORDER BY ordinal",
        [org],
      )
    ).rows;
    await page
      .getByRole("button", { name: scheduled })
      .nth(1)
      .click();
    await page
      .locator("#event-details")
      .getByRole("button", { name: "Modifier cet événement", exact: true })
      .click();
    await page
      .getByLabel("Début (heure locale)", { exact: true })
      .fill(shiftLocal(date + "T10:00", 7));
    await page
      .getByLabel("Fin (heure locale)", { exact: true })
      .fill(shiftLocal(date + "T11:00", 7));
    await page
      .getByRole("button", { name: "Enregistrer l’événement", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await db.query(
              "SELECT is_exception FROM calendar_event WHERE id=$1",
              [records[1].id],
            )
          ).rows[0].is_exception,
      )
      .toBe(true);
    await page
      .getByRole("button", { name: scheduled })
      .nth(2)
      .click();
    await page
      .getByLabel("Motif d’annulation", { exact: true })
      .fill("Vacances du club");
    await page
      .getByRole("button", {
        name: "Annuler les occurrences sélectionnées",
        exact: true,
      })
      .click();
    // The sheet shows the cancellation, then closes.
    const sheet = page.getByRole("dialog", { name: "Entraînement pilote" });
    await expect(sheet.getByText("Annulé", { exact: true }).first()).toBeVisible();
    await sheet.getByRole("button", { name: "Fermer / Sluiten / Close" }).click();
    await expect(
      page.getByRole("button", { name: cancelled }),
    ).toHaveCount(1);
    await page
      .getByRole("button", { name: scheduled })
      .first()
      .click();
    await page
      .locator("#event-details")
      .getByRole("button", { name: "Modifier cet événement", exact: true })
      .click();
    const edit = page.locator("form").filter({
      has: page.getByRole("button", {
        name: "Enregistrer l’événement",
        exact: true,
      }),
    });
    await edit
      .getByLabel("Début (heure locale)", { exact: true })
      .fill(date + "T19:00");
    await edit
      .getByLabel("Fin (heure locale)", { exact: true })
      .fill(date + "T21:00");
    await edit
      .getByLabel("Appliquer la modification", { exact: true })
      .selectOption("following");
    await edit
      .getByRole("button", { name: "Enregistrer l’événement", exact: true })
      .click();
    await expect
      .poll(
        async () =>
          (
            await db.query(
              "SELECT local_start FROM calendar_event WHERE id=$1",
              [records[0].id],
            )
          ).rows[0].local_start,
      )
      .toBe(date + "T19:00");
    expect(
      (
        await db.query(
          "SELECT local_start,status FROM calendar_event WHERE id=$1",
          [records[1].id],
        )
      ).rows[0].local_start,
    ).toBe(shiftLocal(date + "T10:00", 7));
    for (const mode of ["Mois", "Semaine", "Liste"]) {
      await page.getByRole("group", { name: "Vue", exact: true }).getByRole("button", { name: mode, exact: true }).click();
      if (mode !== "Liste")
        await page.screenshot({
          path: "test-results/calendar-" + mode + ".png",
          fullPage: true,
        });
      await accessible(page);
    }
    await page.getByRole("group", { name: "Vue", exact: true }).getByRole("button", { name: "Liste", exact: true }).click();
    await page.screenshot({
      path: "test-results/calendar.png",
      fullPage: true,
    });
    await playerPage.goto("/fr/calendar");
    await playerPage.getByRole("group", { name: "Vue", exact: true }).getByRole("button", { name: "Liste", exact: true }).click();
    await playerPage
      .getByLabel("Date de référence", { exact: true })
      .fill(date);
    await expect(
      playerPage.getByRole("button", { name: cancelled }),
    ).toHaveCount(1);
    await playerPage
      .getByRole("button", { name: "S’abonner", exact: true })
      .click();
    await playerPage
      .getByLabel("Nom du lien (pour vous y retrouver)", { exact: true })
      .fill("Mon planning");
    await playerPage
      .getByRole("button", { name: "Créer mon lien privé", exact: true })
      .click();
    const feed = await playerPage
      .getByLabel("Lien privé à conserver", { exact: true })
      .inputValue();
    const response = await anon.request.get(feed);
    expect(response.status()).toBe(200);
    const ics = await response.text();
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics).toContain("UID:" + records[0].id + "@pfm");
    expect(ics).not.toContain("Calendar Player");
    await playerPage
      .getByRole("button", { name: /^Révoquer/ })
      .click();
    await expect
      .poll(async () => (await anon.request.get(feed)).status())
      .toBe(404);
    await page
      .getByRole("button", { name: "Nouvel événement", exact: true })
      .click();
    await page.getByLabel("Titre", { exact: true }).fill("Autre événement");
    await page
      .getByLabel("Début (heure locale)", { exact: true })
      .fill(date + "T19:00");
    await page
      .getByLabel("Fin (heure locale)", { exact: true })
      .fill(date + "T20:00");
    const fresh = page.locator("form").filter({
      has: page.getByRole("button", {
        name: "Enregistrer l’événement",
        exact: true,
      }),
    });
    await fresh.getByRole("combobox", { name: "Lieu", exact: true }).fill("Salle pil");
    await page.locator("li[role=option]").filter({ hasText: /^Salle pilote/ }).click();
    await fresh
      .getByRole("button", { name: "Enregistrer l’événement", exact: true })
      .click();
    await expect(
      page.getByRole("alert").filter({ hasText: "déjà occupé" }),
    ).toHaveCount(1);
    expect(
      (
        await db.query(
          "SELECT id FROM calendar_event WHERE organization_id=$1",
          [org],
        )
      ).rowCount,
    ).toBe(3);
    expect(
      (
        await page.request.post("/api/calendar", {
          headers: { origin: "https://invalid.example" },
          data: {
            action: "feed",
            name: "Wrong",
            teamId: null,
            organizationId: org,
          },
        })
      ).status(),
    ).toBe(403);
    // Sport Easy, step 2: an event already over goes to « Terminés », with its
    // competition and, the match played, its result.
    const over = (await db.query("SELECT id,team_id FROM calendar_event WHERE organization_id=$1 AND status<>'cancelled' ORDER BY starts_at LIMIT 1", [org])).rows[0];
    await db.query("UPDATE calendar_event SET starts_at=starts_at-interval '60 days',ends_at=ends_at-interval '60 days' WHERE id=$1", [over.id]);
    await db.query(
      "INSERT INTO match(organization_id,team_id,opponent,kind,competition,starts_at,calendar_event_id,status,our_score,their_score,created_by) SELECT $1,$2,'Rival','league','Coupe test',starts_at,id,'played',3,1,$3 FROM calendar_event WHERE id=$4",
      [org, team, admin.id, over.id],
    );
    await page.goto("/fr/calendar");
    await page.getByRole("group", { name: "Vue", exact: true }).getByRole("button", { name: "Liste", exact: true }).click();
    const done = page.locator(".planner-block", { has: page.getByRole("heading", { name: /^Terminés/ }) });
    await expect(done.getByText("Victoire 3-1", { exact: true })).toBeVisible();
    await expect(done.getByText(/Coupe test/)).toBeVisible();
    await accessible(page);
  } finally {
    await anon.close();
    await playerContext.close();
    await db.end();
  }
});
