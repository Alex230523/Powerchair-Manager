"use client";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { myHealthAccess } from "@/domains/privacy/service";
import { governanceCopy } from "./governance-copy";
import { healthAccessCopy } from "./health-access-copy";
import { Card, EmptyState } from "./ui";

type View = Awaited<ReturnType<typeof myHealthAccess>>;
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);

/**
 * Chiffrement, étape 4b : « qui a consulté mon dossier » (RGPD, article 15).
 * Montré seulement à qui a un dossier à suivre : un joueur majeur ou un
 * représentant légal ; les autres ne voient pas la carte.
 */
export function HealthAccess({ locale }: { locale: Locale }) {
  const t = healthAccessCopy[locale];
  const [data, setData] = useState<View | null>(null),
    [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/privacy/mine/health", { cache: "no-store" })
      .then(async (r) => {
        const v = await r.json();
        if (!r.ok) throw new Error(v.error);
        setData(v);
      })
      .catch(() => setError(t.failed));
  }, [t.failed]);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  if (!data.files && !data.rows.length) return null;
  const when = (d: string) => new Intl.DateTimeFormat(tag(locale), { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Brussels" }).format(new Date(d));
  const kinds = governanceCopy[locale].healthKinds;
  return (
    <Card title={t.title} subtitle={t.intro} labelledBy="my-health-access" headingId="my-health-access">
      {data.rows.length ? (
        <ul className="plain-list">
          {data.rows.map((r) => (
            <li key={r.id}>
              {when(r.created_at)} · <strong>{r.actor}</strong>
              {r.platform && <span className="muted"> ({t.platform})</span>} · {kinds[r.kind] ?? r.kind} · {r.own ? t.mine : r.person} · <span className="muted">{r.club}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t.none} />
      )}
    </Card>
  );
}
