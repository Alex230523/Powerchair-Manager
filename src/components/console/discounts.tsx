"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { discountsView } from "@/domains/billing/hub-money";
import { errors } from "../access-copy";
import { Badge, Button, Card, Field } from "../ui";
import { useData, usePost } from "../use-api";
import { DiscountsCard } from "../console-independent";
import { fill } from "./shared";
import { moneyCopy } from "./money-copy";

type Discounts = Awaited<ReturnType<typeof discountsView>>;
type Post = (body: Record<string, unknown>, done: string) => Promise<boolean>;

/** Hub, step 8: « Remises et essais »: the trials, the solidarity rates, the codes and who took them. */
export function DiscountsView({
  locale,
  day,
}: {
  locale: Locale;
  day: (iso: string) => string;
}) {
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<Discounts>(
    "/api/console/billing?view=discounts",
    failure,
  );
  const { busy, message, post } = usePost(
    "/api/console/billing",
    reload,
    setError,
    failure,
  );
  if (!data) return error ? <p role="alert">{error}</p> : null;
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <TrialsCard
        locale={locale}
        data={data}
        day={day}
        busy={busy}
        post={post}
      />
      <SolidarityCard
        locale={locale}
        data={data}
        day={day}
        busy={busy}
        post={post}
      />
      <DiscountsCard
        locale={locale}
        discounts={data.discounts}
        canBill={data.canBill}
        busy={busy}
        post={post}
        day={day}
      />
      <UsesCard locale={locale} data={data} day={day} />
    </div>
  );
}

function TrialsCard({
  locale,
  data,
  day,
  busy,
  post,
}: {
  locale: Locale;
  data: Discounts;
  day: (iso: string) => string;
  busy: boolean;
  post: Post;
}) {
  const t = moneyCopy[locale].trials;
  const [moving, setMoving] = useState<string | null>(null);
  return (
    <Card title={t.title} subtitle={t.intro}>
      {data.trials.length ? (
        <ul className="plain-list">
          {data.trials.map((s) => (
            <li key={s.id}>
              <Link
                href={`/${locale}/console/organizations/${s.organization_id}`}
              >
                {s.name}
              </Link>{" "}
              · {s.plan} · {fill(t.endsOn, { day: day(s.trial_ends_on) })}{" "}
              <Badge tone={s.days_past > 0 ? "warning" : "neutral"}>
                {s.days_past > 0
                  ? fill(t.over, { n: s.days_past })
                  : fill(t.left, { n: -s.days_past })}
              </Badge>{" "}
              <span className="muted small">
                {s.auto_invoice ? t.auto : t.manual}
              </span>{" "}
              {data.canBill && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  aria-expanded={moving === s.id}
                  onClick={() => setMoving(moving === s.id ? null : s.id)}
                >
                  {t.move}
                  <span className="sr-only"> : {s.name}</span>
                </Button>
              )}
              {moving === s.id && (
                <form
                  className="hub-journal-filters"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    void post(
                      {
                        action: "trial",
                        subscriptionId: s.id,
                        endsOn: String(f.get("endsOn") ?? ""),
                        reason: String(f.get("reason") ?? ""),
                      },
                      t.saved,
                    ).then((ok) => ok && setMoving(null));
                  }}
                >
                  <label>
                    {t.newEnd}
                    <input
                      name="endsOn"
                      type="date"
                      required
                      min={data.today}
                      defaultValue={
                        s.trial_ends_on < data.today
                          ? data.today
                          : s.trial_ends_on
                      }
                    />
                  </label>
                  <label className="hub-wide">
                    {t.reason}
                    <input
                      name="reason"
                      required
                      minLength={5}
                      maxLength={500}
                    />
                  </label>
                  <Button type="submit" size="sm" disabled={busy}>
                    {t.save}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.none}</p>
      )}
    </Card>
  );
}

function SolidarityCard({
  locale,
  data,
  day,
  busy,
  post,
}: {
  locale: Locale;
  data: Discounts;
  day: (iso: string) => string;
  busy: boolean;
  post: Post;
}) {
  const t = moneyCopy[locale].solidarity;
  const [adding, setAdding] = useState(false);
  const [stopping, setStopping] = useState<string | null>(null);
  return (
    <Card
      title={t.title}
      subtitle={t.intro}
      actions={
        data.canBill ? (
          <Button
            type="button"
            icon="plus"
            size="sm"
            aria-expanded={adding}
            onClick={() => setAdding(!adding)}
          >
            {t.add}
          </Button>
        ) : undefined
      }
    >
      {adding && (
        <form
          className="hub-journal-filters"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void post(
              {
                action: "solidarity",
                organizationId: String(f.get("organizationId") ?? ""),
                percent: Number(f.get("percent")),
                startsOn: String(f.get("startsOn") ?? ""),
                endsOn: String(f.get("endsOn") ?? ""),
                reason: String(f.get("reason") ?? ""),
              },
              t.saved,
            ).then((ok) => ok && setAdding(false));
          }}
        >
          <label>
            {t.organization}
            <select name="organizationId" required defaultValue="">
              <option value="" disabled>
                …
              </option>
              {data.organizations.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
          <Field
            id="solidarity-percent"
            label={t.percent}
            help={t.percentHelp}
            required
          >
            <input
              id="solidarity-percent"
              name="percent"
              type="number"
              min={10}
              max={100}
              step={5}
              required
              defaultValue={50}
              aria-describedby="solidarity-percent-help"
            />
          </Field>
          <label>
            {t.from}
            <input
              name="startsOn"
              type="date"
              required
              defaultValue={data.today}
            />
          </label>
          <label>
            {t.to}
            <input name="endsOn" type="date" required min={data.today} />
          </label>
          <label className="hub-wide">
            {t.reason}
            <input name="reason" required minLength={5} maxLength={500} />
          </label>
          <Button type="submit" size="sm" disabled={busy}>
            {t.save}
          </Button>
        </form>
      )}
      {data.solidarity.length ? (
        <ul className="plain-list">
          {data.solidarity.map((s) => (
            <li key={s.id}>
              <Link
                href={`/${locale}/console/organizations/${s.organization_id}`}
              >
                {s.name}
              </Link>{" "}
              ·{" "}
              {fill(t.line, {
                percent: s.percent,
                from: day(s.starts_on),
                to: day(s.ends_on),
              })}{" "}
              <Badge tone={s.running ? "success" : "neutral"}>
                {s.running ? t.running : t.ended}
              </Badge>{" "}
              · {s.reason} ·{" "}
              <span className="muted small">
                {fill(t.by, { name: s.created_by })}
              </span>{" "}
              {data.canBill && s.running && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  aria-expanded={stopping === s.id}
                  onClick={() => setStopping(stopping === s.id ? null : s.id)}
                >
                  {t.stop}
                  <span className="sr-only"> : {s.name}</span>
                </Button>
              )}
              {stopping === s.id && (
                <form
                  className="hub-journal-filters"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void post(
                      {
                        action: "solidarityStop",
                        id: s.id,
                        reason: String(
                          new FormData(e.currentTarget).get("reason") ?? "",
                        ),
                      },
                      t.stopped,
                    ).then((ok) => ok && setStopping(null));
                  }}
                >
                  <label className="hub-wide">
                    {t.stopReason}
                    <input
                      name="reason"
                      required
                      minLength={5}
                      maxLength={500}
                    />
                  </label>
                  <Button type="submit" size="sm" disabled={busy}>
                    {t.stop}
                  </Button>
                </form>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.none}</p>
      )}
    </Card>
  );
}

function UsesCard({
  locale,
  data,
  day,
}: {
  locale: Locale;
  data: Discounts;
  day: (iso: string) => string;
}) {
  const t = moneyCopy[locale].uses;
  const codes = new Map(data.discounts.map((d) => [d.id, d.code]));
  return (
    <Card title={t.title}>
      {data.uses.length ? (
        <ul className="plain-list">
          {data.uses.map((u, i) => (
            <li key={`${u.discount_id}-${u.organization_id}-${i}`}>
              <code>{codes.get(u.discount_id) ?? "…"}</code> ·{" "}
              <Link
                href={`/${locale}/console/organizations/${u.organization_id}`}
              >
                {u.organization}
              </Link>{" "}
              · {u.person ?? t.unknown} · {t.via[u.via]} ·{" "}
              {day(u.used_at.slice(0, 10))}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.none}</p>
      )}
    </Card>
  );
}
