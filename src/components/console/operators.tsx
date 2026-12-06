"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { consoleOperators } from "@/domains/console/service";
import type { mcpKeys } from "@/domains/mcp/service";
import type { sylasKeys } from "@/domains/sylas/service";
import type { alertPrefView } from "@/domains/console/metrics";
import { operatorRoles } from "@/domains/console/schema";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { tag, fill } from "./shared";

type Operators = Awaited<ReturnType<typeof consoleOperators>>;
type Keys = Awaited<ReturnType<typeof mcpKeys>>;
type SylasKeysView = Awaited<ReturnType<typeof sylasKeys>>;
type Alerts = Awaited<ReturnType<typeof alertPrefView>>;

export function OperatorsView({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    o = t.operators;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Operators>("/api/console?view=operators", failure);
  const { busy, message, post } = usePost("/api/console", reload, setError, failure);
  const keys = usePost("/api/console/mcp-keys", reload, setError, failure);
  const when = (iso: string) => new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).format(new Date(iso));
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const owner = data.me.role === "owner";
  return (
    <div className="stack">
      <p className="muted">{o.intro}</p>
      {data.fromEnvironment > 0 && <p className="muted small">{fill(o.fromEnvironment, { n: data.fromEnvironment })}</p>}
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {data.operators.length ? (
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{o.columns.name}</th>
                <th scope="col">{o.columns.email}</th>
                <th scope="col">{o.columns.role}</th>
                <th scope="col">{o.columns.since}</th>
                {owner && <th scope="col"></th>}
              </tr>
            </thead>
            <tbody>
              {data.operators.map((x) => (
                <tr key={x.user_id}>
                  <th scope="row">{x.name}</th>
                  <td>{x.email}</td>
                  <td>
                    {t.roles[x.role]} {x.revoked_at && <Badge tone="neutral">{o.revokedBadge}</Badge>}
                  </td>
                  <td>{day(x.created_at)}</td>
                  {owner && (
                    <td>
                      {!x.revoked_at && x.user_id !== data.me.userId && (
                        <Button variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "revokeOperator", userId: x.user_id }, o.revoked)}>
                          {o.revoke}
                          <span className="sr-only"> : {x.name}</span>
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">{o.none}</p>
      )}
      {owner ? (
        <form
          className="stack-form panel"
          aria-label={o.add}
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget),
              form = e.currentTarget;
            void post({ action: "addOperator", email: String(d.get("email") ?? ""), role: String(d.get("role") ?? "support") }, o.saved).then((ok) => ok && form.reset());
          }}
        >
          <h3>{o.add}</h3>
          <div className="form-grid">
            <label>
              {o.email}
              <input name="email" type="email" required maxLength={200} />
            </label>
            <label>
              {o.role}
              <select name="role" defaultValue="support">
                {operatorRoles.map((r) => (
                  <option key={r} value={r}>
                    {t.roles[r]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p>
            <Button disabled={busy}>{o.save}</Button>
          </p>
        </form>
      ) : (
        <p className="muted small">{o.ownerOnly}</p>
      )}
      <AlertPrefs locale={locale} day={day} />
      <McpKeys locale={locale} day={day} />
      {owner && <SylasKeys locale={locale} day={day} />}
      {/* Series D: the sessions' journal and the review of the keys. */}
      <Card title={o.sessions} id="console-sessions">
        <p className="muted small">
          {fill(o.sessionsIntro, { h: data.sessionHours })}
          {owner ? ` ${o.sessionsAll}` : ""}
        </p>
        {data.sessions.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  {owner && <th scope="col">{o.sessionColumns.operator}</th>}
                  <th scope="col">{o.sessionColumns.started}</th>
                  <th scope="col">{o.sessionColumns.last}</th>
                  <th scope="col">{o.sessionColumns.ip}</th>
                  <th scope="col">{o.sessionColumns.browser}</th>
                  <th scope="col" className="num">{o.sessionColumns.calls}</th>
                </tr>
              </thead>
              <tbody>
                {data.sessions.map((x) => (
                  <tr key={x.session_id}>
                    {owner && <th scope="row">{x.operator}</th>}
                    <td>
                      {when(x.started_at)} <Badge tone={x.alive ? "success" : "neutral"}>{x.alive ? o.sessionAlive : o.sessionGone}</Badge>
                    </td>
                    <td>{when(x.last_console_at)}</td>
                    <td>{x.ip || "·"}</td>
                    <td>{x.user_agent || "·"}</td>
                    <td className="num">{x.calls}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{o.sessionsNone}</p>
        )}
      </Card>
      <Card title={o.keysReview} id="console-keys-review">
        <p className="muted small">{o.keysReviewIntro}</p>
        {data.keys.length ? (
          <ul className="plain-list">
            {data.keys.map((k) => (
              <li key={k.id} className="console-plan">
                <span>
                  {fill(o.keyLine, { operator: k.operator, name: k.name, scopes: k.scopes.map((sc) => t.mcp.scopeNames[sc as keyof typeof t.mcp.scopeNames] ?? sc).join(", ") })} · {fill(t.mcp.calls, { n: k.calls })} ·{" "}
                  {k.last_used_at ? fill(t.mcp.lastUsed, { day: day(k.last_used_at) }) : t.mcp.never}{" "}
                  <Badge tone={k.review ? "warning" : "success"}>{k.review ? fill(t.mcp.review, { why: o.keyReasons[k.review] }) : o.keyOk}</Badge>
                </span>
                {owner && (
                  <Button variant="secondary" size="sm" disabled={keys.busy} onClick={() => void keys.post({ action: "revokeKey", id: k.id }, t.mcp.revoked)}>
                    {t.mcp.revoke}
                    <span className="sr-only"> : {k.operator}, {k.name}</span>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{o.keysReviewNone}</p>
        )}
      </Card>
      <p>
        <Link className="button secondary" href={`/${locale}`}>{t.backToApp}</Link>
      </p>
    </div>
  );
}

/** Series A: the operator's daily alert, its rules and hour, and what it would hold now. */
function AlertPrefs({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    a = t.alerts;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Alerts>("/api/console/alerts", failure);
  const { busy, message, post } = usePost("/api/console/alerts", reload, setError, failure);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  return (
    <Card title={a.title} id="console-alerts">
      <p className="muted">{a.intro}</p>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <form
        key={`${data.email}-${data.hour}-${data.rules.join(",")}`}
        className="stack-form"
        aria-label={a.title}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          void post({ action: "alertPref", email: d.get("email") === "on", hour: Number(d.get("hour")), rules: d.getAll("rule").map(String) }, a.saved);
        }}
      >
        <label className="check">
          <input type="checkbox" name="email" defaultChecked={data.email} /> {a.email}
        </label>
        <label>
          {a.hour}
          <input name="hour" type="number" min={0} max={23} defaultValue={data.hour} required />
        </label>
        <fieldset className="policy-group">
          <legend>{a.rules}</legend>
          {data.allRules.map((r) => (
            <label key={r} className="check">
              <input type="checkbox" name="rule" value={r} defaultChecked={data.rules.includes(r)} /> {a.ruleNames[r]}
            </label>
          ))}
        </fieldset>
        <p>
          <Button disabled={busy}>{a.save}</Button>
        </p>
      </form>
      <h3>{a.now}</h3>
      {data.now.length ? (
        <ul className="plain-list">
          {data.now.map((i) => (
            <li key={i.rule}>
              <Badge tone="warning">{i.count}</Badge> {a.ruleNames[i.rule]}
              {i.detail ? ` · ${i.detail}` : ""}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{a.nowNone}</p>
      )}
      <p className="muted small">{data.last ? fill(a.last, { day: day(data.last.day) }) : a.lastNone}</p>
    </Card>
  );
}

/** Console, step 6 (06/11/2026): an operator's keys for the MCP server, the secret shown once. */
function McpKeys({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    m = t.mcp;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Keys>("/api/console/mcp-keys", failure);
  const { busy, message, post, postFor } = usePost("/api/console/mcp-keys", reload, setError, failure);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const url = typeof window === "undefined" ? data.endpoint : `${window.location.origin}${data.endpoint}`;
  return (
    <Card title={m.title} id="console-mcp">
      <p className="muted">{m.intro}</p>
      <p>
        <code>{fill(m.endpoint, { url })}</code>
      </p>
      <p className="muted small">{m.howTo}</p>
      <p className="muted small">{m.tools}</p>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {secret && (
        <div className="panel mcp-secret" role="group" aria-label={m.secretOnce}>
          <p>
            <strong>{m.secretOnce}</strong>
          </p>
          <p>
            <code>{secret}</code>
          </p>
          <p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                void navigator.clipboard?.writeText(secret).then(() => setCopied(true));
              }}
            >
              {copied ? m.copied : m.copy}
            </Button>
          </p>
        </div>
      )}
      <h3>{m.keys}</h3>
      {data.keys.length ? (
        <ul className="plain-list">
          {data.keys.map((k) => (
            <li key={k.id} className="console-plan">
              <span>
                <strong>{k.name}</strong> <code>pfmop_{k.prefix}_…</code> · {k.scopes.map((sc) => m.scopeNames[sc] ?? sc).join(", ")} · {fill(m.calls, { n: k.calls })} · {k.last_used_at ? fill(m.lastUsed, { day: day(k.last_used_at) }) : m.never}{" "}
                {k.revoked_at && <Badge tone="neutral">{m.revokedBadge}</Badge>}
                {k.review && <Badge tone="warning">{fill(m.review, { why: t.operators.keyReasons[k.review] })}</Badge>}
              </span>
              {!k.revoked_at && (
                <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "revokeKey", id: k.id }, m.revoked)}>
                  {m.revoke}
                  <span className="sr-only"> : {k.name}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{m.keysNone}</p>
      )}
      <form
        className="stack-form"
        aria-label={m.create}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget),
            form = e.currentTarget;
          void postFor({ action: "createKey", name: String(d.get("name") ?? ""), scopes: d.getAll("scope").map(String) }, m.created).then((r) => {
            const key = (r as { key?: string } | null)?.key;
            if (key) {
              setSecret(key);
              setCopied(false);
              form.reset();
            }
          });
        }}
      >
        <label>
          {m.name}
          <input name="name" required minLength={2} maxLength={80} />
        </label>
        <fieldset className="policy-group">
          <legend>{m.scopes}</legend>
          {data.scopes.map((sc) => (
            <label key={sc} className="check">
              <input type="checkbox" name="scope" value={sc} defaultChecked={sc.endsWith(":read")} /> {m.scopeNames[sc] ?? sc}
            </label>
          ))}
        </fieldset>
        <p>
          <Button disabled={busy}>{m.create}</Button>
        </p>
      </form>
    </Card>
  );
}

/**
 * 02/12/2026: the keys of SYLAS, the owner's personal system, which reads the
 * « À faire », the tickets and the figures (src/domains/sylas). Owners only;
 * the secret shown once, like the MCP keys.
 */
function SylasKeys({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const t = consoleCopy[locale],
    m = t.sylas;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<SylasKeysView>("/api/console/sylas-keys", failure);
  const { busy, message, post, postFor } = usePost("/api/console/sylas-keys", reload, setError, failure);
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const url = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <Card title={m.title} id="console-sylas">
      <p className="muted">{m.intro}</p>
      <p>
        <code>{fill(m.endpoint, { url })}</code>
      </p>
      <p className="muted small">{m.howTo}</p>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {secret && (
        <div className="panel sylas-secret" role="group" aria-label={m.secretOnce}>
          <p>
            <strong>{m.secretOnce}</strong>
          </p>
          <p>
            <code>{secret}</code>
          </p>
          <p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                void navigator.clipboard?.writeText(secret).then(() => setCopied(true));
              }}
            >
              {copied ? m.copied : m.copy}
            </Button>
          </p>
        </div>
      )}
      <h3>{m.keys}</h3>
      {data.keys.length ? (
        <ul className="plain-list">
          {data.keys.map((k) => (
            <li key={k.id} className="console-plan">
              <span>
                <strong>{k.name}</strong> <code>sylas_app_…</code> · {fill(m.madeBy, { name: k.made_by })} · {fill(m.calls, { n: k.calls })} · {k.last_used_at ? fill(m.lastUsed, { day: day(k.last_used_at) }) : m.never}{" "}
                {k.revoked_at && <Badge tone="neutral">{m.revokedBadge}</Badge>}
                {k.review && <Badge tone="warning">{fill(m.review, { why: t.operators.keyReasons[k.review] })}</Badge>}
              </span>
              {!k.revoked_at && (
                <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "revokeKey", id: k.id }, m.revoked)}>
                  {m.revoke}
                  <span className="sr-only"> : {k.name}</span>
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{m.keysNone}</p>
      )}
      <form
        className="stack-form"
        aria-label={m.create}
        onSubmit={(e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget),
            form = e.currentTarget;
          void postFor({ action: "createKey", name: String(d.get("name") ?? "") }, m.created).then((r) => {
            const key = (r as { key?: string } | null)?.key;
            if (key) {
              setSecret(key);
              setCopied(false);
              form.reset();
            }
          });
        }}
      >
        <label>
          {m.name}
          <input name="name" required minLength={2} maxLength={80} />
        </label>
        <p>
          <Button disabled={busy}>{m.create}</Button>
        </p>
      </form>
    </Card>
  );
}
