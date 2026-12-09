"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/locale";
import { accentPresets, accentProperties, accentTokens, normalizeAccent } from "@/lib/accent";
import { tints, type Palette, type Tint } from "@/domains/club/appearance";
import { appearanceCopy } from "./appearance-copy";
import { errors } from "./access-copy";
import { useData, usePost } from "./use-api";
import { Badge, Button, Card, Segmented } from "./ui";

type View = { organization: { id: string; name: string; theme_accent: string | null; theme_tint: Tint }; canEdit: boolean };
type Choice = { accent: string | null; tint: Tint };

/** A palette shown in its own colours: title, button, chip, card (the /design gallery, until step 5). */
export function PaletteSample({ locale, palette }: { locale: Locale; palette: Palette }) {
  const t = appearanceCopy[locale];
  return (
    <span className="palette-sample" data-palette={palette} aria-hidden="true">
      <span className="palette-sample-title">{t.sampleTitle}</span>
      <span className="palette-sample-row">
        <span className="palette-sample-button">{t.sampleButton}</span>
        <Badge tone="primary">{t.sampleChip}</Badge>
      </span>
      <span className="palette-sample-card" />
    </span>
  );
}

const clubProperties = ["--club", "--club-deep", "--on-club", "--club-soft", "--club-ink"];

/** Sets (or clears) the colour's custom properties on one element, through the CSSOM: no style attribute. */
function paint(el: HTMLElement, accent: string | null) {
  for (const p of clubProperties) el.style.removeProperty(p);
  if (accent) for (const [k, v] of Object.entries(accentProperties(accentTokens(accent)))) el.style.setProperty(k, v);
}

/** The live preview on the whole page, "light" being the default tint. */
function apply(choice: Choice) {
  const root = document.documentElement;
  paint(root, choice.accent);
  if (choice.accent) root.dataset.club = "";
  else delete root.dataset.club;
  if (choice.tint === "light") delete root.dataset.tint;
  else root.dataset.tint = choice.tint;
}

/** One colour of the list: a round sample of it. */
function Swatch({ accent }: { accent: string | null }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ref.current) paint(ref.current, accent);
  }, [accent]);
  return <span ref={ref} className="accent-swatch" data-empty={accent ? undefined : ""} aria-hidden="true" />;
}

/** What the colour does: the next match block, the active menu entry, the monogram. */
function Preview({ accent, name, locale }: { accent: string | null; name: string; locale: Locale }) {
  const t = appearanceCopy[locale];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (ref.current) paint(ref.current, accent);
  }, [accent]);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <div ref={ref} className="accent-preview" role="img" aria-label={t.previewColor}>
      <span className="club-monogram">{initials}</span>
      <span className="accent-preview-menu">{t.sampleMenu}</span>
      <span className="accent-preview-match">{t.sampleMatch}</span>
    </div>
  );
}

/**
 * Settings > Identity and appearance (prompt 2.9, design overhaul step 3):
 * ready-made colours or any other, the background tint, a live preview of
 * the page, then "Enregistrer". A colour on which no text would read is
 * nudged, and the card says so (Alex, 06/12/2026: adjusted, never refused).
 */
export function ClubAppearance({ locale }: { locale: Locale }) {
  const t = appearanceCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? "", [locale]);
  const { data, error, setError, reload } = useData<View>("/api/club", failure);
  const { busy, message, post } = usePost("/api/club", reload, setError, failure);
  const [choice, setChoice] = useState<Choice | null>(null);
  const saved: Choice | null = data ? { accent: normalizeAccent(data.organization.theme_accent), tint: data.organization.theme_tint ?? "light" } : null;
  const current = choice ?? saved;
  // Leaving the page without saving puts the organisation's own colour back.
  const savedRef = useRef(saved);
  useEffect(() => {
    savedRef.current = saved;
  });
  useEffect(
    () => () => {
      if (savedRef.current) apply(savedRef.current);
    },
    [],
  );
  if (!data || !current || !data.canEdit) return error ? <p role="alert">{error}</p> : null;
  const pick = (next: Choice) => {
    setChoice(next);
    apply(next);
  };
  const tokens = current.accent ? accentTokens(current.accent) : null;
  const preset = accentPresets.some((p) => p.hex === current.accent);
  const options: { id: string; accent: string | null; label: string }[] = [
    ...accentPresets.map((p) => ({ id: p.id, accent: p.hex, label: t.presets[p.id] })),
    { id: "none", accent: null, label: t.none },
  ];
  return (
    <Card title={t.title} labelledBy="settings-appearance" headingId="settings-appearance" subtitle={t.intro}>
      <fieldset className="accent-choice">
        <legend>{t.color}</legend>
        <div className="accent-grid">
          {options.map((o) => (
            <label key={o.id} className="accent-option" data-checked={current.accent === o.accent || undefined}>
              <input type="radio" name="accent" value={o.accent ?? ""} data-nodirty="" checked={current.accent === o.accent} onChange={() => pick({ ...current, accent: o.accent })} />
              <Swatch accent={o.accent} />
              <span>{o.label}</span>
            </label>
          ))}
          <label className="accent-option" data-checked={(current.accent && !preset) || undefined}>
            <input type="color" data-nodirty="" value={current.accent ?? "#16181b"} onChange={(e) => pick({ ...current, accent: normalizeAccent(e.target.value) })} />
            <span>{t.custom}</span>
          </label>
        </div>
      </fieldset>
      <Preview accent={current.accent} name={data.organization.name} locale={locale} />
      {tokens?.adjusted && <p className="muted small">{t.adjusted.replace("{code}", tokens.club.toUpperCase())}</p>}
      <div className="palette-tint">
        <span>{t.tint}</span>
        <Segmented label={t.tint} value={current.tint} onChange={(v) => pick({ ...current, tint: v as Tint })} items={tints.map((x) => ({ id: x, label: t.tints[x] }))} />
      </div>
      <p className="muted small">{t.preview}</p>
      <Button
        disabled={busy || (current.accent === saved!.accent && current.tint === saved!.tint)}
        onClick={() =>
          void post({ organizationId: data.organization.id, action: "appearance", accent: current.accent, tint: current.tint }, t.saved).then((ok) => {
            if (ok) setChoice(null);
          })
        }
      >
        {t.save}
      </Button>
      {message && <p role="status">{message}</p>}
    </Card>
  );
}
