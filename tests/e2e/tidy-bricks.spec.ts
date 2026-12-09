import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

/**
 * Navigation, step 2: « Plus d'actions », « Filtrer » and the folding block
 * work with the keyboard, say their state to a screen reader and pass axe
 * (design gallery, both themes).
 */
test("the tidying bricks work with the keyboard and pass axe", async ({ page }) => {
  await page.goto("/fr/design");
  const light = page.getByRole("region", { name: "Thème clair" });

  // « Plus d'actions »: a word next to the icon, Escape gives the focus back.
  const more = light.getByRole("button", { name: "Plus d'actions", exact: true });
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await more.click();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect(light.getByRole("button", { name: "Exporter", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(more).toBeFocused();
  await expect(more).toHaveAttribute("aria-expanded", "false");

  // « Filtrer »: the count follows the chosen filters, « Effacer » resets them.
  const filter = light.getByRole("button", { name: /^Filtrer/ });
  await filter.focus();
  await page.keyboard.press("Enter");
  await expect(filter).toHaveAttribute("aria-expanded", "true");
  const panel = light.getByRole("group", { name: "Filtres", exact: true });
  await panel.getByLabel("Équipe").selectOption({ label: "Équipe A" });
  await panel.getByLabel("Mes joueurs seulement").check();
  await expect(filter).toHaveAccessibleName("Filtrer (2 filtres actifs)");
  await light.getByRole("button", { name: "Effacer les filtres" }).click();
  await expect(filter).toHaveAccessibleName("Filtrer");

  // The folding block: Enter opens it, the count is read folded.
  const fold = light.getByRole("button", { name: /^Absences annoncées/ });
  await expect(fold).toHaveAccessibleName("Absences annoncées 3");
  await expect(light.getByText("Un bloc long et secondaire se replie")).toBeHidden();
  await fold.focus();
  await page.keyboard.press("Enter");
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  await expect(light.getByText("Un bloc long et secondaire se replie")).toBeVisible();
  // An alert is open from the start; health data is not in the page until opened.
  await expect(light.getByRole("button", { name: /^Documents manquants/ })).toHaveAttribute("aria-expanded", "true");
  expect(await light.getByText("Replié, ce contenu n'est pas dans la page.").count()).toBe(0);
  await light.getByRole("button", { name: "Données de santé" }).click();
  await expect(light.getByText("Replié, ce contenu n'est pas dans la page.")).toBeVisible();

  const violations = (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`);
  expect(violations).toEqual([]);
});
