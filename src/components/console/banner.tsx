"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { bannerText } from "@/domains/console/banner";
import { Badge, Button, Card } from "../ui";
import { fill } from "./shared";
import { communicationCopy } from "./communication-copy";
import {
  OtherLanguages,
  useCommunication,
  type Communication,
} from "./communication";
import { PlatformNotice } from "../platform-notice";

/** A datetime-local value, in the browser's time, from a moment. */
const local = (d: Date) =>
  new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);

/** Hub, step 9: « Bandeau ». What shows now or later, what showed, and a new one. */
export function BannerView({
  locale,
  when,
}: {
  locale: Locale;
  when: (iso: string) => string;
}) {
  const t = communicationCopy[locale],
    b = t.banner;
  const { data, error, busy, message, post } = useCommunication(locale);
  const [federationId, setFederationId] = useState("");
  const [level, setLevel] = useState<"info" | "warning">("info");
  const [texts, setTexts] = useState({ fr: "", nl: "", en: "" });
  const [starts, setStarts] = useState(() => local(new Date()));
  const [ends, setEnds] = useState(() =>
    local(new Date(Date.now() + 86400000)),
  );
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const running = data.banners.filter((x) => x.running),
    past = data.banners.filter((x) => !x.running);
  const where = (x: Communication["banners"][number]) =>
    x.federation ? fill(b.for, { name: x.federation }) : b.everyone;
  return (
    <div className="stack">
      <p className="muted">{b.intro}</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!data.canWrite && <p className="muted">{t.readOnly}</p>}
      <Card title={b.showing}>
        {running.length ? (
          <ul className="plain-list">
            {running.map((x) => (
              <li key={x.id}>
                <Badge tone={x.showing ? "success" : "neutral"}>
                  {x.showing ? b.showing : b.planned}
                </Badge>{" "}
                <Badge tone={x.level === "warning" ? "warning" : "info"}>
                  {b.levels[x.level]}
                </Badge>{" "}
                {bannerText(x.texts, locale)}
                <br />
                <span className="muted small">
                  {where(x)} ·{" "}
                  {fill(b.from, {
                    from: when(x.starts_at),
                    to: when(x.ends_at),
                  })}{" "}
                  · {x.created_by}
                </span>{" "}
                {data.canWrite && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      void post({ action: "bannerStop", id: x.id }, b.stopped)
                    }
                  >
                    {b.stop}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{b.none}</p>
        )}
      </Card>
      {data.canWrite && (
        <Card title={b.write}>
          <form
            className="hub-journal-filters"
            onSubmit={(e) => {
              e.preventDefault();
              const body = {
                action: "banner",
                federationId: federationId || null,
                level,
                texts: {
                  fr: texts.fr,
                  ...(texts.nl.trim() ? { nl: texts.nl } : {}),
                  ...(texts.en.trim() ? { en: texts.en } : {}),
                },
                startsAt: new Date(starts).toISOString(),
                endsAt: new Date(ends).toISOString(),
              };
              void post(body, b.saved).then(
                (ok) => ok && setTexts({ fr: "", nl: "", en: "" }),
              );
            }}
          >
            <label>
              {b.where}
              <select
                name="federationId"
                value={federationId}
                onChange={(e) => setFederationId(e.target.value)}
              >
                <option value="">{b.everyone}</option>
                {data.federations.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {b.level}
              <select
                name="level"
                value={level}
                onChange={(e) => setLevel(e.target.value as "info" | "warning")}
              >
                <option value="info">{b.levels.info}</option>
                <option value="warning">{b.levels.warning}</option>
              </select>
            </label>
            <label>
              {b.starts}
              <input
                type="datetime-local"
                value={starts}
                onChange={(e) => setStarts(e.target.value)}
                required
              />
            </label>
            <label>
              {b.ends}
              <input
                type="datetime-local"
                value={ends}
                onChange={(e) => setEnds(e.target.value)}
                required
              />
            </label>
            <label className="hub-wide">
              {b.text}
              <input
                value={texts.fr}
                onChange={(e) => setTexts({ ...texts, fr: e.target.value })}
                minLength={5}
                maxLength={200}
                required
              />
            </label>
            <OtherLanguages locale={locale}>
              {(l) => (
                <label>
                  {b.text}
                  <input
                    value={texts[l]}
                    onChange={(e) =>
                      setTexts({ ...texts, [l]: e.target.value })
                    }
                    maxLength={200}
                  />
                </label>
              )}
            </OtherLanguages>
            {texts.fr.trim() && (
              <div className="hub-wide">
                <p className="muted small">{b.preview}</p>
                <PlatformNotice
                  locale={locale}
                  banner={{
                    id: "preview",
                    level,
                    texts: { fr: texts.fr, nl: texts.nl, en: texts.en },
                    ends_at: new Date(ends).toISOString(),
                  }}
                />
              </div>
            )}
            <p>
              <Button disabled={busy || texts.fr.trim().length < 5}>
                {b.save}
              </Button>
            </p>
          </form>
        </Card>
      )}
      {past.length > 0 && (
        <Card title={b.past}>
          <ul className="plain-list">
            {past.map((x) => (
              <li key={x.id}>
                {bannerText(x.texts, locale)}
                <br />
                <span className="muted small">
                  {where(x)} ·{" "}
                  {fill(b.from, {
                    from: when(x.starts_at),
                    to: when(x.stopped_at ?? x.ends_at),
                  })}{" "}
                  · {x.created_by}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
