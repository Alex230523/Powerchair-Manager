"use client";
import Link from "next/link";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { clubSportView } from "@/domains/sports/club";
import { sportName } from "@/domains/sports/catalogue";
import { errors } from "./access-copy";
import { clubSportCopy, fill } from "./club-sport-copy";
import { useData, usePost } from "./use-api";
import { Button, Card } from "./ui";

type View = Awaited<ReturnType<typeof clubSportView>>;

/**
 * Multi-sport, step 6: Settings › Club › « Votre sport ». Shown only when
 * there is something to do: another open sport to move to, or options of the
 * doubt rule. For a powerchair club today, nothing shows.
 */
export function ClubSport({ locale }: { locale: Locale }) {
  const t = clubSportCopy[locale];
  const failure = useCallback((code: string) => t.errors[code] ?? errors[code]?.[locale] ?? t.unavailable, [t, locale]);
  const { data, error, setError, reload } = useData<View>("/api/club/sport", failure);
  const { post, busy, message } = usePost("/api/club/sport", reload, setError, failure);
  const [chosen, setChosen] = useState<string[] | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const others = data.choices.filter((s) => s !== data.sport);
  const canMove = data.canEdit && others.length > 0;
  if (!canMove && !data.offered.length) return null;
  const sport = sportName(data.sport, locale);
  const options = chosen ?? data.options;
  const label = (key: string) => t.options[key] ?? key;
  const adaptHref = (option: string) => `/${locale}/support?category=sport&subject=${encodeURIComponent(fill(t.adaptSubject, { sport, option }))}`;
  return (
    <Card title={t.title} labelledBy="club-sport-title" headingId="club-sport-title">
      {error && <p role="alert">{error}</p>}
      <p role="status">{message}</p>
      <p>{fill(t.current, { sport })}</p>
      {canMove &&
        (data.locked ? (
          <p className="muted small">{data.locked === "hub" ? t.lockedHub : data.locked === "federation" ? t.lockedFederation : t.lockedPlayed}</p>
        ) : (
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              const next = String(new FormData(e.currentTarget).get("sport") ?? "");
              if (!next || !window.confirm(fill(t.confirm, { sport: sportName(next, locale) }))) return;
              void post({ action: "setSport", sport: next, organizationId: data.organization_id }, t.changed);
            }}
          >
            <label>
              {t.change}
              <select name="sport" required aria-describedby="club-sport-help">
                {others.map((s) => (
                  <option key={s} value={s}>
                    {sportName(s, locale)}
                  </option>
                ))}
              </select>
              <span id="club-sport-help" className="field-help">
                {t.changeHelp}
              </span>
            </label>
            <Button type="submit" variant="secondary" disabled={busy}>
              {t.change}
            </Button>
          </form>
        ))}
      {data.offered.length > 0 && (
        <fieldset className="stack-form">
          <legend>{t.optionsTitle}</legend>
          <p className="muted small">{t.optionsIntro}</p>
          <ul className="plain-list">
            {data.offered.map((key) => (
              <li key={key}>
                <label>
                  <input
                    type="checkbox"
                    checked={options.includes(key)}
                    disabled={!data.canEdit}
                    onChange={(e) => setChosen(e.target.checked ? [...options, key] : options.filter((k) => k !== key))}
                  />{" "}
                  {label(key)}
                </label>{" "}
                <Link className="button secondary sm" href={adaptHref(label(key))}>
                  {t.adapt}
                  <span className="sr-only"> : {label(key)}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="console-row-actions">
            {data.canEdit && (
              <Button type="button" disabled={busy} onClick={() => void post({ action: "setOptions", options, organizationId: data.organization_id }, t.saved).then((ok) => ok && setChosen(null))}>
                {t.save}
              </Button>
            )}
            <Link className="button secondary" href={adaptHref(t.adaptAll)}>
              {t.adapt}
            </Link>
          </div>
        </fieldset>
      )}
    </Card>
  );
}
