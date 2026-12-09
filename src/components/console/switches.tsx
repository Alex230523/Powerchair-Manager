"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/locale";
import type { consoleSwitches } from "@/domains/console/technical";
import { errors } from "../access-copy";
import { governanceCopy } from "../governance-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { technicalCopy } from "./technical-copy";

type Switches = Awaited<ReturnType<typeof consoleSwitches>>;

/**
 * Hub, step 7: « Interrupteurs ». A module cut for everyone, or for one
 * organisation (a federation: all its clubs). The club's own choice stays its
 * own; what the platform cuts, the club sees and cannot switch back on.
 */
export function SwitchesView({ locale, when }: { locale: Locale; when: (iso: string) => string }) {
  const t = technicalCopy[locale].switches,
    names = governanceCopy[locale].optional;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Switches>("/api/console/technical?view=switches", failure);
  const { busy, message, post } = usePost("/api/console/technical", reload, setError, failure);
  const [module, setModule] = useState("finance");
  const [scope, setScope] = useState("all");
  const [reason, setReason] = useState("");
  if (!data) return error ? <p role="alert">{error}</p> : null;
  // Switching back on needs no new reason: the journal keeps the word itself, and the cut's reason stays with it.
  const restore = (body: Record<string, unknown>) => void post({ ...body, off: false, reason: t.restore }, t.restored);
  return (
    <div className="stack">
      <p className="muted">{t.intro}</p>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {!data.canWrite && <p className="muted">{t.readOnly}</p>}
      <Card title={t.all}>
        {data.all.length ? (
          <ul className="plain-list">
            {data.all.map((s) => (
              <li key={s.module}>
                <Badge tone="danger">{names[s.module] ?? s.module}</Badge> {s.reason} · {fill(t.by, { name: s.operator })} · {when(s.updated_at)}{" "}
                {data.canWrite && (
                  <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => restore({ action: "switchAll", module: s.module })}>
                    {t.restore}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.allNone}</p>
        )}
      </Card>
      <Card title={t.organizations}>
        {data.organizations.length ? (
          <ul className="plain-list">
            {data.organizations.map((o) => (
              <li key={o.id}>
                <Link href={`/${locale}/console/organizations/${o.id}`}>{o.name}</Link>
                {o.kind === "federation" && <span className="muted small"> · {t.federationNote}</span>}
                <ul className="plain-list">
                  {o.modules.map((m) => (
                    <li key={m}>
                      <Badge tone="danger">{names[m] ?? m}</Badge> {o.reasons.find((r) => r.module === m)?.reason ?? ""}{" "}
                      {data.canWrite && (
                        <Button type="button" size="sm" variant="secondary" disabled={busy} onClick={() => restore({ action: "switchOrganization", organizationId: o.id, module: m })}>
                          {t.restore}
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.organizationsNone}</p>
        )}
      </Card>
      {data.canWrite && (
        <Card title={t.cut}>
          <form
            className="hub-journal-filters"
            onSubmit={(e) => {
              e.preventDefault();
              void post(scope === "all" ? { action: "switchAll", module, off: true, reason } : { action: "switchOrganization", organizationId: scope, module, off: true, reason }, t.saved).then((ok) => ok && setReason(""));
            }}
          >
            <label>
              {t.module}
              <select value={module} onChange={(e) => setModule(e.target.value)}>
                {data.modules.map((m) => (
                  <option key={m} value={m}>
                    {names[m] ?? m}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.scope}
              <select value={scope} onChange={(e) => setScope(e.target.value)}>
                <option value="all">{t.everyone}</option>
                {data.choices.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="hub-wide">
              {t.reason}
              <input value={reason} onChange={(e) => setReason(e.target.value)} minLength={5} maxLength={500} required />
            </label>
            <p>
              <Button disabled={busy || reason.trim().length < 5}>{t.save}</Button>
            </p>
          </form>
        </Card>
      )}
    </div>
  );
}
