"use client";
import { useCallback, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";
import type { communicationView } from "@/domains/console/communication";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { communicationCopy } from "./communication-copy";

export type Communication = Awaited<ReturnType<typeof communicationView>>;
export const communicationUrl = "/api/console/communication";

/** The data of the three pages and the way to change it, with the hub's error words. */
export function useCommunication(locale: Locale) {
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<Communication>(
    communicationUrl,
    failure,
  );
  const { busy, message, post } = usePost(
    communicationUrl,
    reload,
    setError,
    failure,
  );
  return { data, error, setError, busy, message, post, failure };
}

/** Dutch and English, folded: French alone is enough, the others fall back to it. */
export function OtherLanguages({
  locale,
  children,
}: {
  locale: Locale;
  children: (lang: "nl" | "en") => ReactNode;
}) {
  const t = communicationCopy[locale];
  return (
    <details className="hub-wide">
      <summary>{t.otherLanguages}</summary>
      <p className="muted small">{t.otherLanguagesHelp}</p>
      {(["nl", "en"] as const).map((l) => (
        <fieldset key={l}>
          <legend>{t.languages[l]}</legend>
          {children(l)}
        </fieldset>
      ))}
    </details>
  );
}
type Pair = { title: string; body: string };
const filled = (p: Pair) => p.title.trim() !== "" || p.body.trim() !== "";

/** Hub, step 9: « Annonces ». Counted before it leaves; the count is sent back and checked. */
export function AnnouncementsView({
  locale,
  when,
}: {
  locale: Locale;
  when: (iso: string) => string;
}) {
  const t = communicationCopy[locale],
    a = t.announcements;
  const { data, error, setError, busy, message, post, failure } =
    useCommunication(locale);
  const [scope, setScope] = useState<"all" | "federation" | "country">("all");
  const [federationId, setFederationId] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [preset, setPreset] = useState("everyone");
  const [texts, setTexts] = useState<Record<"fr" | "nl" | "en", Pair>>({
    fr: { title: "", body: "" },
    nl: { title: "", body: "" },
    en: { title: "", body: "" },
  });
  const [email, setEmail] = useState(false);
  const [count, setCount] = useState<{
    recipients: number;
    organizations: number;
  } | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const audience = {
    scope,
    federationId: scope === "federation" ? federationId || null : null,
    countryCode: scope === "country" ? countryCode || null : null,
    preset,
  };
  const complete =
    (scope !== "federation" || !!federationId) &&
    (scope !== "country" || !!countryCode);
  // Any change to the audience asks for a new count before sending.
  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      set(v);
      setCount(null);
    };
  async function check() {
    setError("");
    const r = await fetch(communicationUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "count", audience }),
    });
    const v = (await r.json().catch(() => ({}))) as {
      recipients?: number;
      organizations?: number;
      error?: string;
    };
    if (!r.ok) return setError(failure(v.error ?? ""));
    setCount({
      recipients: v.recipients ?? 0,
      organizations: v.organizations ?? 0,
    });
  }
  const setText = (l: "fr" | "nl" | "en", k: keyof Pair, v: string) =>
    setTexts({ ...texts, [l]: { ...texts[l], [k]: v } });
  const who = (s: Communication["announcements"][number]) =>
    (s.scope === "federation"
      ? (s.federation ?? "")
      : s.scope === "country"
        ? (s.country_code ?? "")
        : a.scopes.all) +
    " · " +
    (a.presets[s.preset] ?? s.preset);
  return (
    <div className="stack">
      <p className="muted">{a.intro}</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!data.canWrite && <p className="muted">{t.readOnly}</p>}
      {data.canWrite && (
        <Card title={a.write}>
          <form
            className="hub-journal-filters"
            onSubmit={(e) => {
              e.preventDefault();
              if (!count) return;
              const body = {
                action: "announce",
                audience,
                email,
                expected: count.recipients,
                texts: {
                  fr: texts.fr,
                  ...(filled(texts.nl) ? { nl: texts.nl } : {}),
                  ...(filled(texts.en) ? { en: texts.en } : {}),
                },
              };
              void post(body, a.sent).then((ok) => {
                if (!ok) return;
                setCount(null);
                setTexts({
                  fr: { title: "", body: "" },
                  nl: { title: "", body: "" },
                  en: { title: "", body: "" },
                });
              });
            }}
          >
            <label>
              {a.scope}
              <select
                name="scope"
                value={scope}
                onChange={(e) =>
                  change(setScope)(e.target.value as typeof scope)
                }
              >
                {(["all", "federation", "country"] as const).map((s) => (
                  <option key={s} value={s}>
                    {a.scopes[s]}
                  </option>
                ))}
              </select>
            </label>
            {scope === "federation" && (
              <label>
                {a.federation}
                <select
                  name="federationId"
                  value={federationId}
                  onChange={(e) => change(setFederationId)(e.target.value)}
                  required
                >
                  <option value="" />
                  {data.federations.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {scope === "country" && (
              <label>
                {a.country}
                <select
                  name="countryCode"
                  value={countryCode}
                  onChange={(e) => change(setCountryCode)(e.target.value)}
                  required
                >
                  <option value="" />
                  {data.countries.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {a.who}
              <select
                name="preset"
                value={preset}
                onChange={(e) => change(setPreset)(e.target.value)}
              >
                {data.presets.map((p) => (
                  <option key={p} value={p}>
                    {a.presets[p] ?? p}
                  </option>
                ))}
              </select>
            </label>
            <label className="hub-wide">
              {a.title}
              <input
                value={texts.fr.title}
                onChange={(e) => setText("fr", "title", e.target.value)}
                minLength={3}
                maxLength={90}
                required
              />
            </label>
            <label className="hub-wide">
              {a.body}
              <textarea
                value={texts.fr.body}
                onChange={(e) => setText("fr", "body", e.target.value)}
                minLength={10}
                maxLength={2000}
                rows={5}
                required
              />
            </label>
            <OtherLanguages locale={locale}>
              {(l) => (
                <>
                  <label>
                    {a.title}
                    <input
                      value={texts[l].title}
                      onChange={(e) => setText(l, "title", e.target.value)}
                      maxLength={90}
                    />
                  </label>
                  <label>
                    {a.body}
                    <textarea
                      value={texts[l].body}
                      onChange={(e) => setText(l, "body", e.target.value)}
                      maxLength={2000}
                      rows={3}
                    />
                  </label>
                </>
              )}
            </OtherLanguages>
            <label className="hub-wide checkbox-line">
              <input
                type="checkbox"
                checked={email}
                onChange={(e) => setEmail(e.target.checked)}
              />{" "}
              {a.email}
            </label>
            <p className="muted small hub-wide">{a.emailHelp}</p>
            <p className="hub-wide">
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !complete}
                onClick={() => void check()}
              >
                {a.check}
              </Button>{" "}
              {count && (
                <Button
                  disabled={busy || count.recipients === 0}
                  data-testid="announce-send"
                >
                  {fill(a.send, { n: count.recipients })}
                </Button>
              )}
            </p>
            {count && (
              <p role="status" className="hub-wide">
                {count.recipients
                  ? fill(a.count, {
                      n: count.recipients,
                      o: count.organizations,
                    })
                  : a.countNone}
              </p>
            )}
          </form>
        </Card>
      )}
      <Card title={a.history}>
        {data.announcements.length ? (
          <ul className="plain-list">
            {data.announcements.map((s) => (
              <li key={s.id}>
                <strong>{s.title}</strong>{" "}
                <Badge tone={s.email ? "info" : "neutral"}>
                  {s.email ? a.withEmail : a.appOnly}
                </Badge>
                <br />
                <span className="muted small">
                  {when(s.sent_at)} ·{" "}
                  {fill(a.line, {
                    who: who(s),
                    n: s.recipients,
                    read: s.read,
                    name: s.sent_by,
                  })}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{a.none}</p>
        )}
      </Card>
    </div>
  );
}
