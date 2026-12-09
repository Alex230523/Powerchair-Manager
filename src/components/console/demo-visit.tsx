"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { errors } from "../access-copy";
import { Button, Card } from "../ui";
import { homeCopy } from "./home-copy";
import { supportCopy } from "./support-copy";

const send = async (url: string, body: Record<string, unknown>) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const v = (await r.json().catch(() => ({}))) as { error?: string; mandateId?: string };
  if (!r.ok) throw new Error(v.error ?? "");
  return v;
};

/**
 * « Visiter la démo » (09/12/2026): the hub opens a demonstration club or
 * federation in one click, through the usual support access, read only, for an
 * hour. The journal, the banner and the end of the access are the same as for
 * a real organisation; only the reason is written for the manager.
 */
export function DemoVisitCard({ locale, organizations }: { locale: Locale; organizations: { id: string; name: string; kind: "club" | "federation" }[] }) {
  const t = homeCopy[locale].demo,
    b = supportCopy[locale].borrow;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [target, setTarget] = useState("");
  async function visit(id: string) {
    setBusy(true);
    setError("");
    setTarget(id);
    try {
      if (code !== null) await send("/api/console/security", { action: "verify", code });
      const opened = await send("/api/console", { action: "borrow", organizationId: id, reason: t.reason, minutes: 60, write: false, writeReason: "" });
      await send("/api/workspace", { action: "context", mandateId: opened.mandateId });
      // A full load: the whole shell (menu, banner, rights) takes the organisation's context.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${locale}`);
    } catch (e) {
      const c = e instanceof Error ? e.message : "";
      if (c === "SECOND_FACTOR_RECENT") setCode("");
      else setError(errors[c]?.[locale] ?? c);
      setBusy(false);
    }
  }
  return (
    <Card title={t.title}>
      <p className="muted">{t.intro}</p>
      {error && <p role="alert">{error}</p>}
      {organizations.length ? (
        <p className="actions">
          {organizations.map((o) => (
            <Button key={o.id} type="button" variant="secondary" disabled={busy || (code !== null && code.trim().length < 6)} onClick={() => void visit(o.id)}>
              {t.visit.replace("{name}", o.name)}
            </Button>
          ))}
        </p>
      ) : (
        <p className="muted">{t.none}</p>
      )}
      {code !== null && (
        <form
          className="stack-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (target) void visit(target);
          }}
        >
          <p>{b.codeHelp}</p>
          <label>
            {b.code}
            <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={20} required autoFocus />
          </label>
          <p>
            <Button disabled={busy || code.trim().length < 6}>{b.codeConfirm}</Button>
          </p>
        </form>
      )}
    </Card>
  );
}
