"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";
import type { NewsItem } from "@/domains/console/home";
import { thresholdKeys, type Thresholds } from "@/domains/console/home-rules";
import { Badge, Button } from "../ui";
import { Fold } from "../fold";
import { homeCopy } from "./home-copy";

/** Hub, step 6: a tile of the home, its main figure, its lines, and the screen it leads to. */
export function HomeTile({
  title,
  value,
  lines,
  href,
  alert,
  locale,
  hint,
}: {
  title: string;
  value: ReactNode;
  lines: ReactNode[];
  href: string | null;
  alert: boolean;
  locale: Locale;
  hint?: string;
}) {
  const t = homeCopy[locale].tiles;
  return (
    <li className={`console-tile hub-tile${alert ? " alert" : ""}`}>
      <p className="stat-label">
        {href ? <Link href={href}>{title}</Link> : title}
      </p>
      <p className="hub-tile-value num">{value}</p>
      {alert && <Badge tone="warning">{t.alert}</Badge>}
      <ul className="hub-tile-lines">
        {lines.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
      {hint && <p className="stat-hint">{hint}</p>}
    </li>
  );
}

/** « Ce qui s'est passé »: the last 30 days, folded. */
export function NewsFold({
  locale,
  items,
  when,
}: {
  locale: Locale;
  items: NewsItem[];
  when: (iso: string) => string;
}) {
  const t = homeCopy[locale].news;
  const target = (x: NewsItem) =>
    x.kind === "paid"
      ? `/${locale}/console/billing`
      : x.kind === "ticket"
        ? `/${locale}/console/support?ticket=${x.ref}`
        : x.organizationId
          ? `/${locale}/console/organizations/${x.organizationId}`
          : null;
  return (
    <Fold title={t.title} badge={items.length || undefined}>
      {items.length ? (
        <ul className="plain-list hub-news">
          {items.map((x, i) => {
            const href = target(x);
            const what = [
              t.kinds[x.kind],
              x.organization ?? t.noOrganization,
              x.kind === "paid" || x.kind === "borrow" ? x.ref : null,
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <li key={`${x.kind}-${x.at}-${i}`}>
                <span className="muted small">{when(x.at)}</span>{" "}
                {href ? <Link href={href}>{what}</Link> : what}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="muted">{t.none}</p>
      )}
    </Fold>
  );
}

/** The alert thresholds: read by every operator, changed by an owner. */
export function ThresholdsFold({
  locale,
  values,
  canEdit,
  busy,
  save,
}: {
  locale: Locale;
  values: Thresholds;
  canEdit: boolean;
  busy: boolean;
  save: (v: Thresholds, done: string) => void;
}) {
  const t = homeCopy[locale].thresholds;
  const [draft, setDraft] = useState<Thresholds>(values);
  return (
    <Fold title={t.title} level={2}>
      <p className="muted">
        {t.intro} {t.zero}
      </p>
      {!canEdit && <p className="muted">{t.ownerOnly}</p>}
      <form
        className="hub-thresholds"
        onSubmit={(e) => {
          e.preventDefault();
          save(draft, t.saved);
        }}
      >
        {thresholdKeys.map((k) => (
          <label key={k}>
            <span>{t.keys[k]}</span>
            <input
              type="number"
              min={0}
              max={100000}
              step={1}
              inputMode="numeric"
              value={draft[k]}
              disabled={!canEdit}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  [k]: Math.max(0, Math.floor(Number(e.target.value) || 0)),
                })
              }
            />
          </label>
        ))}
        {canEdit && (
          <p>
            <Button type="submit" disabled={busy}>
              {t.save}
            </Button>
          </p>
        )}
      </form>
    </Fold>
  );
}
