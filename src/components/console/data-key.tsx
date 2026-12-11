"use client";
import type { Locale } from "@/lib/locale";
import type { consoleSupervision } from "@/domains/console/service";
import { dataKeyCopy } from "./data-key-copy";
import { Badge, Card } from "../ui";

type DataKey = Awaited<ReturnType<typeof consoleSupervision>>["dataKey"];

/** Chiffrement, étape 5 : où en est la clé des données, sans jamais l'afficher. */
export function DataKeyCard({ locale, data, when }: { locale: Locale; data: DataKey; when: (iso: string) => string }) {
  const t = dataKeyCopy[locale];
  const label = (k: string) => t.labels[k] ?? (k === data.current ? `${k} ✓` : k);
  const counts = Object.entries(data.counts).sort(([a], [b]) => a.localeCompare(b));
  return (
    <Card title={t.title}>
      {data.unknown.length > 0 && <p role="alert">{t.unknown(data.unknown.join(", "))}</p>}
      <dl className="facts">
        <dt>{t.current}</dt>
        <dd>{data.current ? <code>{data.current}</code> : <Badge tone="danger">{t.none}</Badge>}</dd>
        <dt>{t.previous}</dt>
        <dd>{data.previous ? <code>{data.previous}</code> : t.noPrevious}</dd>
        <dt>{t.lastRekey}</dt>
        <dd>
          {data.lastRekey ? (
            <>
              {when(data.lastRekey.finishedAt)} · {t.resealed(data.lastRekey.resealed)} {!data.lastRekey.ok || !data.lastRekey.done ? <Badge tone="warning">{t.partial}</Badge> : null}
            </>
          ) : (
            t.neverRun
          )}
        </dd>
      </dl>
      {counts.length > 0 && (
        <>
          <h3>{t.counts}</h3>
          <ul className="plain-list">
            {counts.map(([k, n]) => (
              <li key={k}>
                {label(k)} : {n}
              </li>
            ))}
          </ul>
        </>
      )}
      <p>{data.previousLeft === 0 ? t.done : data.pending > 0 ? t.pending(data.pending) : t.ok}</p>
      <p className="muted small">{t.howTo}</p>
    </Card>
  );
}
