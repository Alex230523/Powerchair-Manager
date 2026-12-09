"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import type { accountCard, accountsSearch } from "@/domains/console/accounts";
import { Modal } from "../modal";
import { errors } from "../access-copy";
import { Badge, Button, Card, EmptyState } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { supportCopy } from "./support-copy";

type Results = Awaited<ReturnType<typeof accountsSearch>>;
type AccountView = Awaited<ReturnType<typeof accountCard>>;

/** Hub, step 5 (09/12/2026): « Support › Comptes », the search. The address keeps the query. */
export function AccountsView({ locale, q, when }: { locale: Locale; q: string; when: (iso: string) => string }) {
  const t = supportCopy[locale].accounts;
  const router = useRouter();
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [term, setTerm] = useState(q);
  const { data, error } = useData<Results>(`/api/console/accounts?q=${encodeURIComponent(q)}`, failure);
  return (
    <>
      <p>{t.intro}</p>
      <form
        className="hub-search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/${locale}/console/accounts?q=${encodeURIComponent(term.trim())}`);
        }}
      >
        <input type="search" aria-label={t.search} placeholder={t.search} value={term} onChange={(e) => setTerm(e.target.value)} minLength={3} maxLength={200} />
        <Button disabled={term.trim().length < 3}>{t.find}</Button>
      </form>
      <p className="muted">{t.searchHelp}</p>
      {error && <p role="alert">{error}</p>}
      {data && q.trim().length >= 3 && (
        <Card title={t.search}>
          {data.rows.length ? (
            <ul className="plain-list">
              {data.rows.map((r) => (
                <li key={r.id}>
                  <Link href={`/${locale}/console/accounts/${encodeURIComponent(r.id)}`}>{r.name}</Link> · {r.email} <Badge tone={r.active ? "success" : "danger"}>{r.active ? t.active : t.inactive}</Badge>{" "}
                  <span className="muted">
                    {t.lastSession} : {r.lastSession ? when(String(r.lastSession)) : t.never}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t.none} />
          )}
        </Card>
      )}
    </>
  );
}

type Act = "deactivate" | "reactivate";
/** One account: its state, its organisations, what the platform did, and the four actions. */
export function AccountView({ locale, id, when, day }: { locale: Locale; id: string; when: (iso: string) => string; day: (iso: string) => string }) {
  const t = supportCopy[locale].accounts;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<AccountView>(`/api/console/accounts?id=${encodeURIComponent(id)}`, failure);
  const { busy, message, post } = usePost("/api/console/accounts", reload, setError, failure);
  const [act, setAct] = useState<Act | null>(null);
  const [reason, setReason] = useState("");
  if (!data)
    return (
      <>
        <p>
          <Link className="button secondary sm" href={`/${locale}/console/accounts`}>
            {t.back}
          </Link>
        </p>
        {error && <p role="alert">{error}</p>}
      </>
    );
  const a = data.account;
  const may = data.canWrite && !data.operator;
  return (
    <>
      <p>
        <Link className="button secondary sm" href={`/${locale}/console/accounts`}>
            {t.back}
          </Link>
      </p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <Card title={a.name}>
        <p>
          {a.email} <Badge tone={a.active ? "success" : "danger"}>{a.active ? t.active : t.inactive}</Badge> {data.lock.locked && <Badge tone="warning">{t.locked}</Badge>}
        </p>
        {data.lock.locked && data.lock.until && <p>{fill(t.lockedUntil, { time: when(data.lock.until) })}</p>}
        <dl className="facts">
          <dt>{t.lastSession}</dt>
          <dd>{a.lastSession ? when(String(a.lastSession)) : t.never}</dd>
          <dt>{t.created}</dt>
          <dd>{day(String(a.createdAt))}</dd>
          <dt>{t.sessions}</dt>
          <dd>{a.openSessions}</dd>
        </dl>
        {data.operator && <p className="muted">{t.operator}</p>}
        {!data.canWrite && <p className="muted">{t.readOnly}</p>}
        {may && (
          <p className="actions">
            {a.active && (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => void post({ action: "reset", userId: a.id }, t.resetDone)}>
                {t.reset}
              </Button>
            )}
            {data.lock.failures > 0 && (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => void post({ action: "unlock", userId: a.id }, t.unlockDone)}>
                {t.unlock}
              </Button>
            )}
            <Button type="button" variant={a.active ? "danger" : "secondary"} disabled={busy} onClick={() => setAct(a.active ? "deactivate" : "reactivate")}>
              {a.active ? t.deactivate : t.reactivate}
            </Button>
          </p>
        )}
        {may && a.active && <p className="muted">{t.resetHelp}</p>}
      </Card>
      <Card title={t.organizations}>
        {data.organizations.length ? (
          <ul className="plain-list">
            {data.organizations.map((o) => (
              <li key={o.id}>
                <Link href={`/${locale}/console/organizations/${o.id}`}>{o.name}</Link> {o.roles.length ? `· ${o.roles.join(", ")}` : ""} {!o.active && <span className="muted">· {t.formerMember}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.noOrganization}</p>
        )}
      </Card>
      <Card title={t.history}>
        {data.history.length ? (
          <ul className="plain-list">
            {data.history.map((h, i) => (
              <li key={i}>
                {when(String(h.created_at))} · {t.kinds[h.kind] ?? h.kind} · {h.operator}
                {h.reason && ` · ${h.reason}`}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.historyNone}</p>
        )}
      </Card>
      {act && (
        <Modal title={act === "deactivate" ? t.deactivate : t.reactivate} close={() => setAct(null)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void post({ action: act, userId: a.id, reason }, act === "deactivate" ? t.deactivateDone : t.reactivateDone).then((ok) => {
                if (ok) {
                  setAct(null);
                  setReason("");
                }
              });
            }}
          >
            <p>{act === "deactivate" ? t.deactivateHelp : t.reactivateHelp}</p>
            <label>
              {t.reason}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={500} required />
            </label>
            <p className="actions">
              <Button variant={act === "deactivate" ? "danger" : "primary"} disabled={busy || reason.trim().length < 5}>
                {act === "deactivate" ? t.deactivate : t.reactivate}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setAct(null)}>
                {t.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </>
  );
}
