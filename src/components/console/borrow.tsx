"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleOrganization } from "@/domains/console/service";
import { Modal } from "../modal";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { fill } from "./shared";
import { supportCopy } from "./support-copy";

type Organization = Awaited<ReturnType<typeof consoleOrganization>>;
const send = async (url: string, body: Record<string, unknown>) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const v = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(v.error ?? "");
  return v;
};

/**
 * Hub, step 5 (09/12/2026): the support access of an organisation's page.
 * Read only unless « Modifier » is ticked with a second reason; when the last
 * code is older than 15 minutes, the window asks a new one and goes on.
 */
export function BorrowCard({ locale, id, data, when, reload }: { locale: Locale; id: string; data: Organization; when: (iso: string) => string; reload: () => Promise<void> }) {
  const t = supportCopy[locale].borrow;
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [minutes, setMinutes] = useState(30);
  const [write, setWrite] = useState(false);
  const [writeReason, setWriteReason] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const say = (e: unknown) => {
    const c = e instanceof Error ? e.message : "";
    setError(errors[c]?.[locale] ?? c);
  };
  async function borrow() {
    setBusy(true);
    setError("");
    try {
      if (code !== null) await send("/api/console/security", { action: "verify", code });
      await send("/api/console", { action: "borrow", organizationId: id, reason, minutes, write, writeReason: write ? writeReason : "" });
      setOpen(false);
      setCode(null);
      setMessage(t.done);
      await reload();
    } catch (e) {
      if (e instanceof Error && e.message === "SECOND_FACTOR_RECENT") setCode("");
      else say(e);
    } finally {
      setBusy(false);
    }
  }
  async function end(borrowId: string) {
    setBusy(true);
    setError("");
    try {
      await send("/api/console", { action: "borrowEnd", id: borrowId });
      setMessage(t.ended);
      await reload();
    } catch (e) {
      say(e);
    } finally {
      setBusy(false);
    }
  }
  const ready = reason.trim().length >= 5 && (!write || writeReason.trim().length >= 5) && (code === null || code.trim().length >= 6);
  return (
    <Card title={t.card}>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {data.myBorrow ? (
        <p className="actions">
          <span>{fill(t.openUntil, { time: when(data.myBorrow.expiresAt) })}</span>
          <Badge tone={data.myBorrow.write ? "danger" : "info"}>{data.myBorrow.write ? t.writing : t.readOnly}</Badge>
          <Button
            type="button"
            size="sm"
            onClick={() => {
              void fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "context", mandateId: data.myBorrow!.mandateId }) }).then((r) => {
                // A full load: the whole shell (menu, banner, rights) takes the organisation's context.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                if (r.ok) window.location.assign(`/${locale}`);
              });
            }}
          >
            {t.go}
          </Button>
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void end(data.myBorrow!.id)}>
            {t.end}
          </Button>
        </p>
      ) : (
        data.canBorrow && (
          <p className="actions">
            <Button type="button" variant="secondary" disabled={busy} onClick={() => setOpen(true)}>
              {t.open}
            </Button>
          </p>
        )
      )}
      {data.borrows.length ? (
        <ul className="plain-list">
          {data.borrows.map((b) => (
            <li key={b.id}>
              {fill(t.line, { operator: b.operator, start: when(b.started_at), reason: b.reason })} <Badge tone={b.write ? "danger" : "neutral"}>{b.write ? t.writing : t.readOnly}</Badge>{" "}
              {b.active && <Badge tone="warning">{t.active}</Badge>}
              {b.actions !== null && <span className="muted"> · {fill(t.actions, { n: String(b.actions) })}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t.none}</p>
      )}
      {open && (
        <Modal title={t.title} close={() => setOpen(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void borrow();
            }}
          >
            <p>{t.intro}</p>
            <ul>
              {t.rules.map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
            <label>
              {t.reason}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={500} required />
            </label>
            <label>
              {t.minutes}
              <input type="number" min={5} max={120} value={minutes} onChange={(e) => setMinutes(Number(e.target.value) || 30)} required />
            </label>
            <label className="check">
              <input type="checkbox" checked={write} onChange={(e) => setWrite(e.target.checked)} />
              {t.write}
            </label>
            <p className="muted">{t.writeHelp}</p>
            {write && (
              <label>
                {t.writeReason}
                <textarea value={writeReason} onChange={(e) => setWriteReason(e.target.value)} rows={2} minLength={5} maxLength={500} required />
              </label>
            )}
            {code !== null && (
              <fieldset>
                <legend>{t.codeTitle}</legend>
                <p>{t.codeHelp}</p>
                <label>
                  {t.code}
                  <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={20} required autoFocus />
                </label>
              </fieldset>
            )}
            {error && <p role="alert">{error}</p>}
            <p className="actions">
              <Button disabled={busy || !ready}>{code !== null ? t.codeConfirm : t.confirm}</Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                {supportCopy[locale].accounts.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </Card>
  );
}
