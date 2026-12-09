"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { organizationBilling } from "@/domains/billing/service";
import { formatCents } from "@/domains/dashboard/summary";
import { brusselsDay } from "@/lib/today";
import { organizationBillingCopy } from "./organization-billing-copy";
import { trialCardCopy } from "./trial-card-copy";
import { Card } from "./ui";

type View = Awaited<ReturnType<typeof organizationBilling>>;
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) =>
    v[k] === undefined ? m : String(v[k]),
  );

/** Days from one Brussels day to another, both "YYYY-MM-DD". */
export function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(to.slice(0, 10) + "T12:00:00Z") -
      Date.parse(from.slice(0, 10) + "T12:00:00Z")) /
      86400000,
  );
}

/** The trial still running, or nothing: a subscription that ended or a trial already over shows no card. */
export function runningTrial(
  view: Pick<View, "subscription"> | null,
  today: string,
) {
  const s = view?.subscription;
  if (!s?.trial_ends_on || s.ended_on || s.trial_ends_on < today) return null;
  return {
    endsOn: s.trial_ends_on,
    days: daysBetween(today, s.trial_ends_on),
    amount: s.amount_cents,
    period: s.period,
  };
}

/**
 * Aide intégrée, étape 4 (09/12/2026): « Votre essai », on the home of a
 * club president while the free trial runs. The same figures as Réglages ›
 * Abonnement à la plateforme, read from the same view.
 */
export function TrialCard({ locale }: { locale: Locale }) {
  const t = trialCardCopy[locale];
  const [trial, setTrial] = useState<ReturnType<typeof runningTrial>>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/club/billing", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as View) : null))
      .then((v) => {
        if (live) setTrial(runningTrial(v, brusselsDay()));
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  if (!trial) return null;
  const day = new Intl.DateTimeFormat(tag(locale), {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(trial.endsOn + "T12:00:00Z"));
  return (
    <Card
      title={
        trial.days === 0
          ? t.lastDay
          : fill(trial.days === 1 ? t.titleOne : t.title, { n: trial.days })
      }
      className="trial-card"
    >
      <p>
        {fill(t.text, {
          day,
          price: `${formatCents(trial.amount, locale)} ${organizationBillingCopy[locale].periods[trial.period]}`,
        })}
      </p>
      <p>
        <Link
          className="button secondary"
          href={`/${locale}/settings/subscription`}
        >
          {t.link}
        </Link>
      </p>
    </Card>
  );
}
