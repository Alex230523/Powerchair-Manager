import { describe, expect, it } from "vitest";
import { audience, audiencePresets, communicationCommand } from "../src/domains/console/communication";
import { bannerText } from "../src/domains/console/banner";
import { mergeEntries, releaseEntry } from "../src/domains/news/schema";
import { accessOf, defaultAccess } from "../src/domains/console/hub-access";
import { builtin, renderTemplate } from "../src/domains/notifications/templates";
import { communicationCopy } from "../src/components/console/communication-copy";
import { hubEntryOf, hubGroups } from "../src/components/console/hub-nav";

/** Hub, step 9 (11/12/2026, docs/HUB-PLATEFORME.md §3): « Communication ». */
describe("the hub's communication pages", () => {
  it("asks a federation or a country only when the audience needs one", () => {
    expect(audience.safeParse({ scope: "all" }).success).toBe(true);
    expect(audience.safeParse({ scope: "federation" }).success).toBe(false);
    expect(audience.safeParse({ scope: "all", countryCode: "BE" }).success).toBe(false);
    expect(audience.safeParse({ scope: "country", countryCode: "BE", preset: "presidents" }).success).toBe(true);
    expect(audience.safeParse({ scope: "all", preset: "nobody" }).success).toBe(false);
  });
  it("offers presets made of real roles, and an announcement without a count is refused", () => {
    expect(audiencePresets.everyone).toEqual([]);
    expect(audiencePresets.presidents).toEqual(["club_president", "federation_president"]);
    const texts = { fr: { title: "Titre", body: "Un message assez long." } };
    expect(communicationCommand.safeParse({ action: "announce", audience: { scope: "all" }, texts, email: false, expected: 0 }).success).toBe(false);
    expect(communicationCommand.safeParse({ action: "announce", audience: { scope: "all" }, texts, email: false, expected: 12 }).success).toBe(true);
    for (const p of Object.keys(audiencePresets)) for (const l of ["fr", "nl", "en"] as const) expect(communicationCopy[l].announcements.presets[p]).toBeTruthy();
  });
  it("falls back to French when the hub wrote no translation", () => {
    expect(bannerText({ fr: "Maintenance samedi" }, "nl")).toBe("Maintenance samedi");
    expect(bannerText({ fr: "Maintenance samedi", nl: "  " }, "nl")).toBe("Maintenance samedi");
    expect(bannerText({ fr: "Maintenance samedi", en: "Maintenance on Saturday" }, "en")).toBe("Maintenance on Saturday");
    const entry = releaseEntry({ id: "2026-12-11-hub-abcdef12", day: "2026-12-11", roles: ["all"], link: "/", texts: { fr: { title: "Nouveau", text: "Un texte d'au moins vingt caractères." } } });
    expect(entry?.en.title).toBe("Nouveau");
    expect(releaseEntry({ id: "2026-12-11-hub-abcdef12", day: "2026-12-11", roles: ["all"], link: "pas un chemin", texts: { fr: { title: "Nouveau", text: "Un texte d'au moins vingt caractères." } } })).toBeNull();
  });
  it("sorts the hub's notes among the files', newest first", () => {
    const e = (id: string, date: string) => releaseEntry({ id, day: date, roles: ["all"], link: "/", texts: { fr: { title: "Titre", text: "Un texte d'au moins vingt caractères." } } })!;
    expect(mergeEntries([e("2026-12-01-a", "2026-12-01")], [e("2026-12-05-hub-aaaaaa", "2026-12-05")]).map((x) => x.id)).toEqual(["2026-12-05-hub-aaaaaa", "2026-12-01-a"]);
  });
  it("lets the support desk write, finance and read only read", () => {
    expect(defaultAccess.support.communication).toBe("write");
    expect(defaultAccess.finance.communication).toBe("read");
    expect(defaultAccess.readonly.communication).toBe("read");
    expect(accessOf("owner", []).communication).toBe("write");
  });
  it("mails the announcement with the hub's title as subject", () => {
    const out = renderTemplate(builtin.platform_announcement.fr, { name: "Ana", organization: "", url: "https://example.test/fr/notifications", title: "Maintenance", message: "Samedi de 7 h à 8 h." });
    expect(out.subject).toBe("Maintenance");
    expect(out.text).toContain("Samedi de 7 h à 8 h.");
  });
  it("gives the three entries of the menu their own address", () => {
    const items = hubGroups.find((g) => g.id === "communication")!.items;
    expect(items.map((i) => i.href)).toEqual(["/console/announcements", "/console/banner", "/console/releases"]);
    expect(hubEntryOf("/fr/console/banner")).toBe("banner");
  });
});
