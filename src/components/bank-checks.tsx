"use client";
import type { Locale } from "@/lib/locale";
import type { Freshness, Twin } from "@/domains/bank/checks";
import { bankChecksCopy } from "./bank-checks-copy";
import { Badge } from "./ui";

const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? v[k] : m));

/** L'âge du dernier relevé lu d'un compte (étape 5) ; signalé au-delà de trente jours ou s'il n'y en a jamais eu. */
export function AccountFreshness({
  locale,
  fresh,
  day,
}: {
  locale: Locale;
  fresh: Freshness | undefined;
  day: (d: string) => string;
}) {
  if (!fresh) return null;
  const t = bankChecksCopy[locale];
  const text =
    fresh.days === null
      ? t.neverRead
      : fresh.days === 0
        ? t.readToday
        : fill(t.read, { days: String(fresh.days) });
  return (
    <p className="small bank-freshness" data-stale={fresh.stale || undefined}>
      <span className={fresh.stale ? undefined : "muted"}>{text}</span>
      {fresh.lastBooked && (
        <span className="muted">
          {" "}
          · {fill(t.lastLine, { date: day(fresh.lastBooked) })}
        </span>
      )}{" "}
      {fresh.stale && (
        <Badge tone="warning" dot>
          {t.stale}
        </Badge>
      )}
    </p>
  );
}

/** Le double probable d'une ligne à rapprocher : signalé, jamais écarté d'office. */
export function TwinNote({
  locale,
  twin,
  day,
}: {
  locale: Locale;
  twin: Twin | undefined;
  day: (d: string) => string;
}) {
  if (!twin) return null;
  const t = bankChecksCopy[locale];
  return (
    <p role="note" className="bank-twin small">
      <Badge tone="warning" dot>
        {t.check}
      </Badge>{" "}
      {twin.kind === "line"
        ? fill(t.twinLine, { date: day(twin.booked_on) })
        : fill(t.twinLedger, {
            entry: String(twin.entry_no),
            label: twin.label,
          })}{" "}
      <span className="muted">{t.twinHelp}</span>
    </p>
  );
}
