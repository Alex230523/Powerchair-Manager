"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleErrors } from "@/domains/console/technical";
import { errors as errorCopy } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { Fold } from "../fold";
import { useData, usePost } from "../use-api";
import { technicalCopy } from "./technical-copy";
import { SpeedCard } from "./speed";

type Errors = Awaited<ReturnType<typeof consoleErrors>>;

/** Hub, step 7: « Erreurs et mails ». */
export function ErrorsView({ locale, when }: { locale: Locale; when: (iso: string) => string }) {
  const t = technicalCopy[locale];
  const failure = useCallback((code: string) => errorCopy[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Errors>("/api/console/technical", failure);
  const { busy, message, post } = usePost("/api/console/technical", reload, setError, failure);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <Card title={t.errors.title} subtitle={t.errors.intro}>
        {data.errors.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.errors.columns.place}</th>
                  <th scope="col">{t.errors.columns.error}</th>
                  <th scope="col" className="num">
                    {t.errors.columns.count}
                  </th>
                  <th scope="col">{t.errors.columns.first}</th>
                  <th scope="col">{t.errors.columns.last}</th>
                  <th scope="col">{t.errors.columns.state}</th>
                </tr>
              </thead>
              <tbody>
                {data.errors.map((e) => (
                  <tr key={e.fingerprint}>
                    <th scope="row">{e.place}</th>
                    <td>
                      {e.name}
                      {e.message ? ` : ${e.message}` : ""}
                    </td>
                    <td className="num">{e.count}</td>
                    <td>{when(e.first_seen)}</td>
                    <td>{when(e.last_seen)}</td>
                    <td>
                      {e.resolved_at ? (
                        <Badge tone="success">{t.errors.resolved}</Badge>
                      ) : (
                        <>
                          <Badge tone="warning">{t.errors.open}</Badge>{" "}
                          {data.canWrite && (
                            <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => void post({ action: "resolveError", fingerprint: e.fingerprint }, t.errors.resolvedDone)}>
                              {t.errors.resolve}
                            </Button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t.errors.none}</p>
        )}
      </Card>
      <Card title={t.mails.title}>
        <p>
          <strong>{t.mails.week}</strong> :{" "}
          {data.mails.length ? data.mails.map((m) => `${t.mails.states[m.state] ?? m.state} ${m.n}`).join(" · ") : "0"}
        </p>
        <h3>{t.mails.failed}</h3>
        {data.failed.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{t.mails.columns.at}</th>
                  <th scope="col">{t.mails.columns.kind}</th>
                  <th scope="col">{t.mails.columns.organization}</th>
                  <th scope="col">{t.mails.columns.error}</th>
                  <th scope="col" className="num">
                    {t.mails.columns.attempts}
                  </th>
                  <th scope="col">
                    <span className="sr-only">{t.mails.retry}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.failed.map((m) => (
                  <tr key={m.id}>
                    <td>{when(m.created_at)}</td>
                    <td>{m.kind}</td>
                    <td>{m.organization ?? ""}</td>
                    <td>{m.error_code ?? ""}</td>
                    <td className="num">{m.attempts}</td>
                    <td>
                      {m.state === "uncertain" ? (
                        <span className="muted small">{t.mails.uncertain}</span>
                      ) : (
                        data.canWrite && (
                          <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => void post({ action: "retryMail", id: m.id }, t.mails.retried)}>
                            {t.mails.retry}
                          </Button>
                        )
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{t.mails.failedNone}</p>
        )}
      </Card>
      <MailPreview locale={locale} kinds={data.kinds} />
      <SpeedCard locale={locale} failure={failure} />
    </div>
  );
}

function MailPreview({ locale, kinds }: { locale: Locale; kinds: string[] }) {
  const t = technicalCopy[locale].mails;
  const [kind, setKind] = useState(kinds[0] ?? "");
  const [language, setLanguage] = useState<"fr" | "nl" | "en">(locale);
  const [shown, setShown] = useState<{ subject: string; text: string } | null>(null);
  const [error, setError] = useState("");
  async function show() {
    setError("");
    const r = await fetch(`/api/console/technical?view=preview&kind=${encodeURIComponent(kind)}&locale=${language}`, { cache: "no-store" });
    const v = await r.json();
    if (!r.ok) setError(errorCopy[v.error]?.[locale] ?? v.error);
    else setShown(v);
  }
  return (
    <Fold title={t.preview}>
      <p className="muted">{t.previewIntro}</p>
      <form
        className="hub-journal-filters"
        onSubmit={(e) => {
          e.preventDefault();
          void show();
        }}
      >
        <label>
          {t.kind}
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.language}
          <select value={language} onChange={(e) => setLanguage(e.target.value as "fr" | "nl" | "en")}>
            <option value="fr">FR</option>
            <option value="nl">NL</option>
            <option value="en">EN</option>
          </select>
        </label>
        <p>
          <Button>{t.show}</Button>
        </p>
      </form>
      {error && <p role="alert">{error}</p>}
      {shown && (
        <div className="hub-mail-preview">
          <p>
            <strong>{t.subject}</strong> : {shown.subject}
          </p>
          <pre>{shown.text}</pre>
        </div>
      )}
    </Fold>
  );
}
