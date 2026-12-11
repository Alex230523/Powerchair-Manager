"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { Badge, Button, Card } from "../ui";
import { fill } from "./shared";
import { communicationCopy } from "./communication-copy";
import { OtherLanguages, useCommunication } from "./communication";

type Pair = { title: string; text: string };
const empty = () => ({
  fr: { title: "", text: "" },
  nl: { title: "", text: "" },
  en: { title: "", text: "" },
});
const filled = (p: Pair) => p.title.trim() !== "" || p.text.trim() !== "";

/** Hub, step 9: « Nouveautés ». A draft, then « Publier »; « Retirer » takes it off everyone's page. */
export function ReleasesView({
  locale,
  day,
}: {
  locale: Locale;
  day: (iso: string) => string;
}) {
  const t = communicationCopy[locale],
    r = t.releases;
  const { data, error, busy, message, post } = useCommunication(locale);
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(
      new Date(),
    ),
  );
  const [roles, setRoles] = useState<string[]>(["all"]);
  const [link, setLink] = useState("/");
  const [texts, setTexts] = useState<Record<"fr" | "nl" | "en", Pair>>(empty);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const setText = (l: "fr" | "nl" | "en", k: keyof Pair, v: string) =>
    setTexts({ ...texts, [l]: { ...texts[l], [k]: v } });
  const toggle = (role: string, on: boolean) =>
    setRoles(on ? [...roles, role] : roles.filter((x) => x !== role));
  return (
    <div className="stack">
      <p className="muted">{r.intro}</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!data.canWrite && <p className="muted">{t.readOnly}</p>}
      <Card title={r.list}>
        {data.releases.length ? (
          <ul className="plain-list">
            {data.releases.map((x) => {
              const state = x.withdrawn_at
                ? "withdrawn"
                : x.published_at
                  ? "published"
                  : "draft";
              return (
                <li key={x.id}>
                  <Badge
                    tone={
                      state === "published"
                        ? "success"
                        : state === "withdrawn"
                          ? "neutral"
                          : "warning"
                    }
                  >
                    {r[state]}
                  </Badge>{" "}
                  <strong>{(x.texts[locale] ?? x.texts.fr).title}</strong>
                  <br />
                  <span className="muted small">
                    {day(x.day)} ·{" "}
                    {x.roles.map((y) => r.roleNames[y] ?? y).join(", ")} ·{" "}
                    {x.link} · {x.created_by}
                    {state === "published" && (
                      <> · {fill(r.read, { n: x.read })}</>
                    )}
                  </span>
                  <br />
                  <span className="small">
                    {(x.texts[locale] ?? x.texts.fr).text}
                  </span>{" "}
                  {data.canWrite && state === "draft" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        void post(
                          { action: "releasePublish", id: x.id },
                          r.publishedDone,
                        )
                      }
                    >
                      {r.publish}
                    </Button>
                  )}{" "}
                  {data.canWrite && state !== "withdrawn" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() =>
                        void post(
                          { action: "releaseWithdraw", id: x.id },
                          r.withdrawnDone,
                        )
                      }
                    >
                      {r.withdraw}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted">{r.none}</p>
        )}
        <p className="muted small">{r.files}</p>
      </Card>
      {data.canWrite && (
        <Card title={r.write}>
          <form
            className="hub-journal-filters"
            onSubmit={(e) => {
              e.preventDefault();
              const body = {
                action: "release",
                day: date,
                roles,
                link,
                texts: {
                  fr: texts.fr,
                  ...(filled(texts.nl) ? { nl: texts.nl } : {}),
                  ...(filled(texts.en) ? { en: texts.en } : {}),
                },
              };
              void post(body, r.saved).then((ok) => ok && setTexts(empty()));
            }}
          >
            <label>
              {r.day}
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </label>
            <label>
              {r.link}
              <input
                value={link}
                onChange={(e) => setLink(e.target.value)}
                pattern="/[a-z0-9/_\-]*"
                maxLength={80}
                required
                aria-describedby="release-link-help"
              />
              <span id="release-link-help" className="muted small">
                {r.linkHelp}
              </span>
            </label>
            <fieldset className="hub-wide">
              <legend>{r.roles}</legend>
              {Object.keys(r.roleNames).map((role) => (
                <label key={role} className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={roles.includes(role)}
                    onChange={(e) => toggle(role, e.target.checked)}
                  />{" "}
                  {r.roleNames[role] ?? role}
                </label>
              ))}
            </fieldset>
            <label className="hub-wide">
              {r.title}
              <input
                value={texts.fr.title}
                onChange={(e) => setText("fr", "title", e.target.value)}
                minLength={3}
                maxLength={90}
                required
              />
            </label>
            <label className="hub-wide">
              {r.text}
              <textarea
                value={texts.fr.text}
                onChange={(e) => setText("fr", "text", e.target.value)}
                minLength={20}
                maxLength={400}
                rows={3}
                required
              />
            </label>
            <OtherLanguages locale={locale}>
              {(l) => (
                <>
                  <label>
                    {r.title}
                    <input
                      value={texts[l].title}
                      onChange={(e) => setText(l, "title", e.target.value)}
                      maxLength={90}
                    />
                  </label>
                  <label>
                    {r.text}
                    <textarea
                      value={texts[l].text}
                      onChange={(e) => setText(l, "text", e.target.value)}
                      maxLength={400}
                      rows={2}
                    />
                  </label>
                </>
              )}
            </OtherLanguages>
            <p>
              <Button disabled={busy || roles.length === 0}>{r.save}</Button>
            </p>
          </form>
        </Card>
      )}
    </div>
  );
}
