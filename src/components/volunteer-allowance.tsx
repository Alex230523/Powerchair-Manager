"use client";
import type { FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { LegalValue, CapLevel } from "@/domains/legal-values/values";
import { formatCents } from "@/domains/dashboard/summary";
import { volunteerCopy } from "./volunteer-copy";
import { Badge, Button, Card, DataTable, EmptyState, type Tone } from "./ui";

/**
 * Finances aux normes ASBL, étape 3 : le défraiement des volontaires, vu par
 * le volontaire (son régime, où il en est de ses plafonds) et par la
 * trésorerie (chaque volontaire de l'année, et le choix de son régime).
 */
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));
const levelTone: Record<CapLevel, Tone> = { ok: "success", near: "warning", reached: "danger", unknown: "neutral" };

export type Standing = {
  year: number;
  regime: "flat" | "actual";
  sport: boolean;
  usage: { flatCents: number; carKm: number };
  limits: { daily: LegalValue | null; yearCap: LegalValue | null; carKmCap: LegalValue | null };
  levels: { flat: CapLevel; carKm: CapLevel };
};

function Level({ level, locale }: { level: CapLevel; locale: Locale }) {
  const v = volunteerCopy[locale];
  if (level === "ok") return null;
  return (
    <Badge tone={levelTone[level]} dot>
      {level === "near" ? v.near : level === "reached" ? v.reached : v.unknown}
    </Badge>
  );
}

/** Une valeur légale publiée sous réserve se dit, avec sa source. */
function Provenance({ value, locale }: { value: LegalValue | null; locale: Locale }) {
  const v = volunteerCopy[locale];
  if (!value) return null;
  return (
    <span className="muted small">
      {!value.confirmed && <>{v.unconfirmed} </>}
      <a href={value.source} target="_blank" rel="noopener noreferrer">
        {v.source}
      </a>
    </span>
  );
}

export function VolunteerStanding({ standing, locale }: { standing: Standing; locale: Locale }) {
  const v = volunteerCopy[locale];
  const money = (c: number) => formatCents(c, locale);
  const flat = standing.regime === "flat";
  return (
    <Card title={fill(v.standingTitle, { year: standing.year })} subtitle={flat ? v.regimeHelpFlat : v.regimeHelpActual} icon="shield" id="expense-standing">
      <p>
        <Badge tone="info">{flat ? v.regimeFlat : v.regimeActual}</Badge>
      </p>
      {flat && (
        <ul className="volunteer-caps">
          <li>
            {standing.limits.yearCap ? fill(v.flatUsed, { used: money(standing.usage.flatCents), cap: money(standing.limits.yearCap.value) }) : v.unknown} <Level level={standing.levels.flat} locale={locale} />{" "}
            <Provenance value={standing.limits.yearCap} locale={locale} />
          </li>
          <li>
            {standing.limits.carKmCap ? fill(v.carKmUsed, { used: standing.usage.carKm, cap: standing.limits.carKmCap.value }) : v.unknown} <Level level={standing.levels.carKm} locale={locale} />
          </li>
        </ul>
      )}
    </Card>
  );
}

/** Ce que dit une note de forfait ou de kilomètres, sous son libellé. */
export function ClaimDetail({ claim, locale }: { claim: { kind: string; days: number | null; km: number | null; vehicle: string | null }; locale: Locale }) {
  const v = volunteerCopy[locale];
  if (claim.kind === "flat") return <div className="muted small">{fill(v.detailFlat, { n: claim.days ?? 0 })}</div>;
  if (claim.kind === "mileage") return <div className="muted small">{fill(v.detailMileage, { n: claim.km ?? 0, vehicle: v.vehicles[claim.vehicle === "bike" ? "bike" : "car"] })}</div>;
  return null;
}

export function VolunteerRegimes({
  year,
  volunteers,
  members,
  manage,
  busy,
  locale,
  onSave,
}: {
  year: number;
  volunteers: (Standing & { id: string; name: string })[];
  members: { id: string; name: string }[];
  manage: boolean;
  busy: boolean;
  locale: Locale;
  onSave: (body: { action: "setRegime"; userId: string; year: number; regime: "flat" | "actual"; sport: boolean }) => void;
}) {
  const v = volunteerCopy[locale];
  const money = (c: number) => formatCents(c, locale);
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    onSave({ action: "setRegime", userId: String(d.get("userId")), year, regime: d.get("regime") === "flat" ? "flat" : "actual", sport: d.get("sport") === "on" });
  };
  return (
    <Card title={fill(v.volunteersTitle, { year })} subtitle={v.volunteersHelp} icon="players" id="expenses-volunteers">
      {volunteers.length === 0 ? (
        <EmptyState icon="players" title={v.volunteersEmpty} />
      ) : (
        <DataTable label={fill(v.volunteersTitle, { year })}>
          <thead>
            <tr>
              <th scope="col">{v.colVolunteer}</th>
              <th scope="col">{v.colRegime}</th>
              <th scope="col">{v.colFlat}</th>
              <th scope="col">{v.colCarKm}</th>
            </tr>
          </thead>
          <tbody>
            {volunteers.map((p) => (
              <tr key={p.id}>
                <td>{p.name}</td>
                <td>
                  {p.regime === "flat" ? v.regimeFlat : v.regimeActual}
                  {p.sport && <div className="muted small">{v.sportCap}</div>}
                </td>
                <td>
                  {p.regime === "flat" ? (
                    <>
                      {money(p.usage.flatCents)}
                      {p.limits.yearCap && <> / {money(p.limits.yearCap.value)}</>} <Level level={p.levels.flat} locale={locale} />
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  {p.usage.carKm} km
                  {p.regime === "flat" && p.limits.carKmCap && <> / {p.limits.carKmCap.value} km</>} <Level level={p.levels.carKm} locale={locale} />
                </td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
      {manage && (
        <form className="form-grid volunteer-regime" onSubmit={save} aria-label={v.setRegimeTitle}>
          <label>
            {v.person}
            <select name="userId" required>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {fill(v.regime, { year })}
            <select name="regime" defaultValue="actual">
              <option value="actual">{v.regimeActual}</option>
              <option value="flat">{v.regimeFlat}</option>
            </select>
          </label>
          <label className="wide check">
            <input type="checkbox" name="sport" /> {v.sport}
            <span className="muted small">{v.sportHelp}</span>
          </label>
          <div className="wide">
            <Button disabled={busy} variant="secondary" icon="check">
              {v.save}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

type Signals = {
  size: { level: CapLevel; receiptsCents: number; threshold: LegalValue | null };
  vat: { level: CapLevel | "none"; sponsorCents: number; threshold: LegalValue | null };
};

/** Comptes annuels : les seuils de la comptabilité simplifiée et la TVA sur le sponsoring, à vérifier avec un comptable. */
export function LegalSignals({ signals, locale }: { signals: Signals; locale: Locale }) {
  const v = volunteerCopy[locale];
  const money = (c: number) => formatCents(c, locale);
  const size = signals.size.threshold
    ? fill(signals.size.level === "reached" ? v.sizeReached : signals.size.level === "near" ? v.sizeNear : v.sizeOk, { receipts: money(signals.size.receiptsCents), threshold: money(signals.size.threshold.value) })
    : v.unknown;
  const vat =
    signals.vat.level === "none"
      ? v.vatNone
      : signals.vat.threshold
        ? fill(signals.vat.level === "reached" ? v.vatReached : signals.vat.level === "near" ? v.vatNear : v.vatOk, { sponsor: money(signals.vat.sponsorCents), threshold: money(signals.vat.threshold.value) })
        : v.unknown;
  const sizeState = signals.size.level;
  // Du sponsoring sous la franchise reste un point à vérifier.
  const vatState = signals.vat.level === "none" ? "ok" : signals.vat.level === "ok" ? "check" : signals.vat.level;
  const tone: Record<string, Tone> = { ok: "success", check: "info", near: "warning", reached: "danger", unknown: "neutral" };
  return (
    <Card title={v.signalsTitle} subtitle={v.signalsNote} id="accounts-signals" icon="landmark" className="no-print">
      <ul className="accounts-checks">
        <li>
          <Badge tone={tone[sizeState]} dot>
            {v.states[sizeState]}
          </Badge>{" "}
          {size} <Provenance value={signals.size.threshold} locale={locale} />
        </li>
        <li>
          <Badge tone={tone[vatState]} dot>
            {v.states[vatState]}
          </Badge>{" "}
          {vat} {signals.vat.level !== "none" && <Provenance value={signals.vat.threshold} locale={locale} />}
        </li>
      </ul>
    </Card>
  );
}
