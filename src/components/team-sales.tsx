"use client";
import { useCallback } from "react";
import type { Locale } from "@/lib/locale";
import type { teamSalesView } from "@/domains/group-sales/service";
import { formatCents } from "@/domains/dashboard/summary";
import { errors } from "./access-copy";
import { groupSalesCopy } from "./group-sales-copy";
import { useData } from "./use-api";
import { Badge, Card } from "./ui";

type View = Awaited<ReturnType<typeof teamSalesView>>;
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));

/**
 * Finances ASBL, étape 7 (demande d'Alex du 11/12/2026) : sur la fiche d'une
 * équipe, la part des ventes groupées que l'équipe a reçue, en lecture seule.
 * Rien ne s'affiche quand l'équipe n'a aucune part ou qu'on n'a pas le droit.
 */
export function TeamSales({
  locale,
  teamId,
}: {
  locale: Locale;
  teamId: string;
}) {
  const t = groupSalesCopy[locale];
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data } = useData<View>(
    `/api/finance/group-sales?team=${teamId}`,
    failure,
  );
  if (!data?.sales.length) return null;
  const money = (c: number) => formatCents(c, locale);
  const day = (d: string) =>
    new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-BE`, {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(new Date(d + "T12:00:00Z"));
  return (
    <Card
      title={t.teamTitle}
      subtitle={t.teamIntro}
      id="team-sales"
      icon="package"
    >
      <ul className="plain-list group-sale-team">
        {data.sales.map((s) => {
          const given = s.parts.reduce((n, p) => n + p.quantity, 0),
            returned = s.parts.reduce((n, p) => n + p.balance.returned, 0),
            paid = s.parts.reduce((n, p) => n + p.balance.paidCents, 0),
            owed = s.parts.reduce((n, p) => n + p.balance.owedCents, 0);
          return (
            <li key={s.id}>
              <p>
                <strong>{s.name}</strong> · {s.item_label} ·{" "}
                {fill(t.perUnit, { price: money(s.unit_price_cents) })}{" "}
                {s.closed && <Badge tone="neutral">{t.closed}</Badge>}
              </p>
              <p className="small">
                {fill(t.teamLine, { given, returned, paid: money(paid) })}
              </p>
              <p>
                <strong>{fill(t.teamOwed, { amount: money(owed) })}</strong>
              </p>
              {s.parts.some((p) => p.returns.length > 0) && (
                <ul
                  className="plain-list small muted"
                  aria-label={`${t.history} · ${s.name}`}
                >
                  {s.parts
                    .flatMap((p) => p.returns)
                    .map((r) => (
                      <li key={r.id}>
                        {fill(t.returnLine, {
                          date: day(r.occurred_on),
                          returned: r.returned_quantity,
                          paid: money(r.paid_cents),
                          method: r.method === "cash" ? t.cash : t.transfer,
                        })}
                      </li>
                    ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
