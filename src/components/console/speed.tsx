"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleSpeed } from "@/domains/console/speed";
import { Button } from "../ui";
import { Fold } from "../fold";
import { speedCopy } from "./speed-copy";

type Speed = Awaited<ReturnType<typeof consoleSpeed>>;

/**
 * Performance (13/12/2026, docs/PERFORMANCE.md §« Mesurer en ligne »): where the
 * seconds go online. Measured on demand only: the check opens a connection of its own.
 */
export function SpeedCard({ locale, failure }: { locale: Locale; failure: (code: string) => string }) {
  const t = speedCopy[locale];
  const [data, setData] = useState<Speed | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function measure() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/console/technical?view=speed", { cache: "no-store" });
      const body = await r.json();
      if (!r.ok) setError(failure(body.error ?? "ERROR"));
      else setData(body as Speed);
    } catch {
      setError(failure("ERROR"));
    } finally {
      setBusy(false);
    }
  }
  const ms = (n: number | null | undefined) => (n === null || n === undefined ? "—" : `${n} ms`);
  return (
    <Fold
      title={t.title}
      icon="clock"
      actions={
        <Button type="button" size="sm" variant="secondary" loading={busy} disabled={busy} onClick={() => void measure()}>
          {t.measure}
        </Button>
      }
    >
      <p className="muted">{t.intro}</p>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <dl className="hub-speed">
            <dt>{t.region}</dt>
            <dd>{data.region}</dd>
            <dt>{t.database}</dt>
            <dd>
              {data.database} {data.pooled ? t.pooled : t.direct}
            </dd>
            <dt>{t.trip}</dt>
            <dd>
              {ms(data.trip.median)} ({t.worst} {ms(data.trip.p90)})
            </dd>
            <dt>{t.fresh}</dt>
            <dd>{data.newConnection ? `${ms(data.newConnection.connectMs)} + ${ms(data.newConnection.firstQueryMs)}` : "—"}</dd>
            <dt>{t.instance}</dt>
            <dd>{t.instanceLine(data.instance.ageSeconds, data.instance.served)}</dd>
            <dt>{t.day}</dt>
            <dd>{t.dayLine(data.last24h)}</dd>
          </dl>
          {data.routes.length ? (
            <div className="table-scroll" tabIndex={0}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">{t.columns.route}</th>
                    <th scope="col" className="num">
                      {t.columns.reads}
                    </th>
                    <th scope="col" className="num">
                      {t.columns.total}
                    </th>
                    <th scope="col" className="num">
                      {t.columns.p90}
                    </th>
                    <th scope="col" className="num">
                      {t.columns.db}
                    </th>
                    <th scope="col" className="num">
                      {t.columns.queries}
                    </th>
                    <th scope="col" className="num">
                      {t.columns.cold}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.routes.map((r) => (
                    <tr key={r.route}>
                      <th scope="row">{r.route}</th>
                      <td className="num">{r.reads}</td>
                      <td className="num">{ms(r.total)}</td>
                      <td className="num">{ms(r.total_p90)}</td>
                      <td className="num">{ms(r.db)}</td>
                      <td className="num">{r.queries}</td>
                      <td className="num">{r.cold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">{t.none}</p>
          )}
        </>
      )}
    </Fold>
  );
}
