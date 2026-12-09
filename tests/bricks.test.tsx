import { describe, it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Fold } from "../src/components/fold";
import { Filters } from "../src/components/filters";
import { PageHeader, Button, ExportButton } from "../src/components/ui";
import { bricksCopy } from "../src/components/bricks-copy";

/** Navigation, step 2: the shared tidying bricks (docs/NAVIGATION.md, rules 5 to 8). */
const html = (node: React.ReactElement) => renderToStaticMarkup(node);

describe("Fold", () => {
  it("folds by default, keeps its count readable and its actions outside the toggle", () => {
    const out = html(
      <Fold title="Absences" icon="calendar" badge={3} actions={<Button size="sm">Ajouter</Button>}>
        <p>Corps</p>
      </Fold>,
    );
    expect(out).toMatch(/<h2 class="fold-title"><button type="button" class="fold-toggle" aria-expanded="false"/);
    expect(out).toContain('<span class="tab-count fold-badge">3</span>');
    // The action is a sibling of the heading, never inside the toggle button.
    expect(out).toMatch(/<\/h2><div class="fold-actions"><button class="button sm">Ajouter<\/button><\/div>/);
    // Folded, the content stays in the page (a form keeps what was typed) but hidden.
    expect(out).toMatch(/class="card-body fold-body" hidden="">\s*<p>Corps<\/p>/);
  });

  it("opens by itself for an alert", () => {
    const out = html(
      <Fold title="Documents manquants" badge={2} defaultOpen>
        <p>Corps</p>
      </Fold>,
    );
    expect(out).toContain('aria-expanded="true"');
    expect(out).not.toContain(" hidden=");
  });

  it("leaves health data out of the page while folded", () => {
    const out = html(
      <Fold title="Santé" sensitive level={3}>
        <p>Allergie</p>
      </Fold>,
    );
    expect(out).toContain('<h3 class="fold-title">');
    expect(out).not.toContain("Allergie");
    expect(out).not.toContain("aria-controls");
  });

  it("keeps the « Modifier » of health data until it is opened, and its dashed frame", () => {
    const out = html(
      <Fold title="Handicap et santé" sensitive tone="confidential" actions={<button>Modifier</button>}>
        <p>Notes</p>
      </Fold>,
    );
    expect(out).toContain('data-tone="confidential"');
    expect(out).not.toContain("Modifier");
  });
});

describe("Filters", () => {
  it("says « Filtrer » and how many filters are active", () => {
    const out = html(
      <Filters locale="fr" active={2} onClear={() => undefined}>
        <label>Équipe</label>
      </Filters>,
    );
    expect(out).toContain("Filtrer");
    expect(out).toContain('<span class="sr-only">(2 filtres actifs)</span>');
    expect(out).toContain("Effacer les filtres");
    expect(out).toContain('role="group" aria-label="Filtres" hidden=""');
  });

  it("shows no count and no clear button when nothing is filtered", () => {
    const out = html(
      <Filters locale="nl" active={0} onClear={() => undefined}>
        <label>Team</label>
      </Filters>,
    );
    expect(out).toContain("Filteren");
    expect(out).not.toContain("tab-count");
    expect(out).not.toContain("Filters wissen");
  });

  it("has the same words in the three languages", () => {
    for (const t of Object.values(bricksCopy)) {
      expect(t.more && t.filter && t.filters && t.clear).toBeTruthy();
      expect(t.active(1)).not.toBe(t.active(2));
    }
  });
});

describe("PageHeader « Plus d'actions »", () => {
  it("puts the other actions behind a button with an icon and a word, before the primary one", () => {
    const out = html(<PageHeader title="Joueurs" more={{ label: "Plus d'actions", items: [{ label: "Exporter", run: () => undefined }] }} actions={<Button>Ajouter</Button>} />);
    expect(out).toMatch(/<div class="page-actions" data-tour="page-actions"><div class="more-menu page-more"><button type="button" class="button secondary" aria-expanded="false">/);
    expect(out).toContain("Plus d&#x27;actions</button>");
    expect(out.indexOf("Plus d&#x27;actions")).toBeLessThan(out.indexOf(">Ajouter<"));
  });

  it("shows nothing when every other action is hidden", () => {
    const out = html(<PageHeader title="Joueurs" more={{ label: "Plus d'actions", items: [{ label: "Exporter", run: () => undefined, hidden: true }] }} />);
    expect(out).not.toContain("more-menu");
  });
});

describe("ExportButton opened from « Plus d'actions »", () => {
  const props = { locale: "fr" as const, organizationId: "o", dataset: "matches" as const, subject: "Matchs", rows: [], columns: [] };
  it("keeps its own button when the page does not drive it", () => {
    expect(html(<ExportButton {...props} />)).toContain("Exporter en Excel</button>");
  });
  it("has no button of its own when the page drives it (navigation, step 5)", () => {
    expect(html(<ExportButton {...props} open={false} onClose={() => undefined} />)).toBe("");
  });
});
