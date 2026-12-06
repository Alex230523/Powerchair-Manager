"use client";
import type { Locale } from "@/lib/locale";

export const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);

export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (v[k] === undefined ? m : String(v[k])));

/** A tile of counts; a third element is the change over 30 days (series A), shown after the label. */
export function Tile({ title, hint, lines, deltaLabel }: { title: string; hint?: string; lines: [number | string, string, (number | string | null)?][]; deltaLabel?: string }) {
  return (
    <li className="console-tile">
      <p className="stat-label">{title}</p>
      {hint && <p className="stat-hint">{hint}</p>}
      <dl className="console-lines">
        {lines.map(([value, label, delta]) => (
          <div key={label}>
            <dt className="num">{value}</dt>
            <dd>
              {label}
              {delta !== undefined && delta !== null && (
                <span className={`console-delta ${typeof delta === "number" && delta < 0 ? "down" : typeof delta === "number" && delta > 0 ? "up" : ""}`}> {typeof delta === "number" ? (delta > 0 ? "+" : "") + delta : delta} {deltaLabel}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export const nextDay = (iso: string) => {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
