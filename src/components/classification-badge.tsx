"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locale";
import { defaultTexts, shownClass, type ClassificationTexts } from "@/domains/classification/schema";
import { classLabelOf, DEFAULT_SPORT, pointsRangeOf } from "@/domains/sports/catalogue";
import { classificationCopy } from "./classification-copy";
import { Badge } from "./ui";
import { Tip } from "./tip";

/** One request per page for the federation's texts; the defaults until it answers or when it fails. */
type Loaded = { texts: ClassificationTexts; sport: string };
const fallback: Loaded = { texts: defaultTexts, sport: DEFAULT_SPORT };
let cached: Promise<Loaded> | null = null;
function loadTexts() {
  cached ??= fetch("/api/classification/texts", { cache: "no-store" })
    .then(async (r) => {
      if (!r.ok) return fallback;
      const v = (await r.json()) as Partial<Loaded>;
      return { texts: v.texts ?? defaultTexts, sport: v.sport ?? DEFAULT_SPORT };
    })
    .catch(() => fallback);
  return cached;
}
/** Forget the cached texts (after the federation saves new ones). */
export function refreshClassificationTexts() {
  cached = null;
}
function useLoaded() {
  const [loaded, setLoaded] = useState<Loaded>(fallback);
  useEffect(() => {
    let live = true;
    void loadTexts().then((t) => live && setLoaded(t));
    return () => {
      live = false;
    };
  }, []);
  return loaded;
}
export function useClassificationTexts() {
  return useLoaded().texts;
}

/**
 * Wave 17 (J4): a classification everywhere it is shown. PF1 and PF2 carry
 * a tip with the federation's text (hover or keyboard focus, Escape closes);
 * « En attente » and « Non définie » are plain badges.
 */
export function ClassificationBadge({ locale, value }: { locale: Locale; value: string | null | undefined }) {
  const { texts, sport } = useLoaded();
  // Multi-sport, step 8b: the classes of the member's sport (points for hockey).
  const c = shownClass(value, sport);
  const label = (classificationCopy[locale].classes as Record<string, string>)[c] ?? classLabelOf(sport, c, locale);
  const range = c !== "pending" && c !== "not_classified" ? pointsRangeOf(sport, locale) : null;
  if (range)
    return (
      <Tip label={label} tone="info">
        {fill(classificationCopy[locale].pointsTip, { value: label, ...range })}
      </Tip>
    );
  if (c === "PF1" || c === "PF2")
    return (
      <Tip label={label} tone="info">
        <strong>{c}</strong>{locale === "fr" ? " : " : ": "}{texts[c][locale]}
      </Tip>
    );
  return <Badge tone={c === "pending" ? "warning" : "neutral"}>{label}</Badge>;
}

const fill = (x: string, v: Record<string, string>) => x.replace(/\{(\w+)\}/g, (k, n: string) => v[n] ?? k);
