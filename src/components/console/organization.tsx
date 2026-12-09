"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleOrganization } from "@/domains/console/service";
import { formatCents } from "@/domains/dashboard/summary";
import { formatBytes as bytes } from "@/domains/storage/summary";
import { Modal } from "../modal";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { brusselsDay } from "@/lib/today";
import { fill } from "./shared";
import { PresidencyCard } from "./presidency";
import { FollowUpCard } from "./exchanges";
import { OrganizationSportCard } from "./sports";

type Organization = Awaited<ReturnType<typeof consoleOrganization>>;

export function OrganizationView({ locale, id, back, day, when }: { locale: Locale; id: string; back: () => void; day: (iso: string) => string; when: (iso: string) => string }) {
  const t = consoleCopy[locale],
    o = t.organization;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Organization>(`/api/console?view=organization&id=${id}`, failure);
  const { busy, message, post } = usePost("/api/console", reload, setError, failure);
  const bill = usePost("/api/console/billing", reload, setError, failure);
  const book = usePost("/api/console/contacts", reload, setError, failure);
  const [note, setNote] = useState("");
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState("");
  const [borrowing, setBorrowing] = useState(false);
  const [borrowReason, setBorrowReason] = useState("");
  const [borrowMinutes, setBorrowMinutes] = useState(30);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const x = data.organization;
  const facts: [string, string | number][] = [
    [o.members, x.members],
    [o.players, x.players],
    [o.coaches, x.coaches],
    [o.teams, x.teams],
    ...(x.kind === "federation" ? ([[o.clubs, x.clubs]] as [string, number][]) : []),
    [o.created, day(x.created_at)],
    [o.lastActivity, x.last_activity ? when(x.last_activity) : t.organizations.never],
    [o.actions30, x.actions30],
    [o.storage, bytes(x.storage_bytes, locale)],
    [o.disabledModules, (x.disabled_modules as string[]).join(", ") || "0"],
    [o.dataRequestsOpen, x.data_requests_open],
    [o.apiKeys, x.api_keys],
    [o.mcpKeys, x.mcp_keys],
  ];
  return (
    <div className="stack">
      <p>
        <button type="button" className="text-button" onClick={back}>
          ← {o.back}
        </button>
      </p>
      <div className="console-org-head">
        <h2>{x.name}</h2>
        <p className="muted">{[x.kind === "federation" ? t.organizations.federation : t.organizations.club, x.country, x.federation].filter(Boolean).join(" · ")}</p>
      </div>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message || bill.message || book.message}
      </p>
      <Card title={o.facts}>
        <dl className="console-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <p className="badge-row">
          {x.suspended_at && <Badge tone="danger">{o.suspended}</Badge>}
          {x.dpa_accepted_at ? <Badge tone="success">{`${o.dpa} ${day(x.dpa_accepted_at)}`}</Badge> : x.kind === "club" ? <Badge tone="warning">{o.dpaNone}</Badge> : null}
          {x.termination_on && <Badge tone="danger">{`${o.termination} ${day(x.termination_on)}`}</Badge>}
        </p>
        {x.suspended_at && <p className="muted small">{fill(o.suspendedSince, { day: day(x.suspended_at), reason: x.suspended_reason })}</p>}
        {data.canWrite && (
          <p className="actions">
            {x.suspended_at ? (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => void post({ action: "reinstate", organizationId: id }, o.reinstateDone)}>
                {o.reinstate}
              </Button>
            ) : (
              <Button type="button" variant="secondary" disabled={busy} onClick={() => setSuspending(true)}>
                {o.suspend}
              </Button>
            )}
          </p>
        )}
      </Card>
      {/* Multi-sport, step 7: the sport, and its change with a reason. */}
      <OrganizationSportCard locale={locale} id={id} onChanged={reload} />
      <Card title={o.borrows}>
        {data.myBorrow ? (
          <p className="actions">
            <span>{fill(o.borrowOpen, { time: when(data.myBorrow.expiresAt) })}</span>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                void fetch("/api/workspace", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "context", mandateId: data.myBorrow!.mandateId }) }).then((r) => {
                  if (r.ok) window.location.assign(`/${locale}`);
                });
              }}
            >
              {o.borrowGo}
            </Button>
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "borrowEnd", id: data.myBorrow!.id }, o.borrowEnded)}>
              {o.borrowEnd}
            </Button>
          </p>
        ) : (
          data.canWrite && (
            <p className="actions">
              <Button type="button" variant="secondary" disabled={busy} onClick={() => setBorrowing(true)}>
                {o.borrow}
              </Button>
            </p>
          )
        )}
        {data.borrows.length ? (
          <ul className="plain-list">
            {data.borrows.map((b) => (
              <li key={b.id}>
                {fill(o.borrowLine, { operator: b.operator, start: when(b.started_at), reason: b.reason })} {b.active && <Badge tone="warning">{o.borrowActive}</Badge>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{o.borrowsNone}</p>
        )}
      </Card>
      {/* Series D: the first steps, the probable duplicates, the timeline. */}
      <Card title={o.onboarding} id="console-onboarding">
        <p className="muted small">{fill(o.onboardingDone, { done: data.onboarding.done, total: data.onboarding.total })}</p>
        <ul className="plain-list">
          {data.onboarding.steps.map((st) => (
            <li key={st.key}>
              <Badge tone={st.done ? "success" : "neutral"}>{st.done ? "✓" : "·"}</Badge> {o.onboardingSteps[st.key]}
            </li>
          ))}
        </ul>
      </Card>
      <Card title={o.duplicates} id="console-duplicates">
        <p className="muted small">{o.duplicatesIntro}</p>
        {data.duplicates.count ? (
          <div className="console-plan">
            <span>
              <strong>{fill(o.duplicatesCount, { n: data.duplicates.count })}</strong>
              {data.duplicates.notified_at && <span className="muted small"> · {fill(o.duplicatesLast, { day: day(data.duplicates.notified_at) })}</span>}
            </span>
            {data.canWrite && (
              <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={() => void post({ action: "duplicatesNotify", organizationId: id }, o.duplicatesNotified)}>
                {o.duplicatesNotify}
              </Button>
            )}
          </div>
        ) : (
          <p className="muted">{o.duplicatesNone}</p>
        )}
      </Card>
      <Card title={o.timeline} id="console-timeline">
        {data.timeline.length ? (
          <ol className="plain-list">
            {data.timeline.map((e, i) => (
              <li key={i}>
                <span className="muted small">{when(e.at)}</span> · {fill(o.timelineKinds[e.kind] ?? e.kind, { label: e.label })}
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">{o.timelineNone}</p>
        )}
      </Card>
      {borrowing && (
        <Modal title={o.borrow} close={() => setBorrowing(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void post({ action: "borrow", organizationId: id, reason: borrowReason, minutes: borrowMinutes }, o.borrowDone).then((ok) => ok && setBorrowing(false));
            }}
          >
            <p>{o.borrowIntro}</p>
            <label>
              {o.borrowReason}
              <textarea value={borrowReason} onChange={(e) => setBorrowReason(e.target.value)} rows={3} minLength={5} maxLength={500} required />
            </label>
            <label>
              {o.borrowMinutes}
              <input type="number" min={5} max={120} value={borrowMinutes} onChange={(e) => setBorrowMinutes(Number(e.target.value) || 30)} required />
            </label>
            <p className="actions">
              <Button disabled={busy || borrowReason.trim().length < 5}>{o.borrowConfirm}</Button>
              <Button type="button" variant="secondary" onClick={() => setBorrowing(false)}>
                {t.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
      <Card title={o.subscription}>
        {data.subscription ? (
          <>
            <p>
              <strong>{data.subscription.plan}</strong> · {formatCents(data.subscription.amount_cents, locale)} {t.billing.periods[data.subscription.period].toLowerCase()} · {t.billing.bases[data.subscription.basis].toLowerCase()} · {o.startedOn.toLowerCase()} {day(data.subscription.started_on)}
              {data.subscription.note ? ` · ${data.subscription.note}` : ""}
            </p>
            {data.canBill && (
              <p className="actions">
                <Button type="button" variant="secondary" disabled={bill.busy} onClick={() => void bill.post({ action: "unsubscribe", id: data.subscription!.id, endedOn: brusselsDay() }, o.unsubscribed)}>
                  {o.unsubscribe}
                </Button>
              </p>
            )}
          </>
        ) : (
          <p className="muted">{o.subscriptionNone}</p>
        )}
        {!data.subscription && data.canBill && data.plans.length > 0 && (
          <form
            className="stack-form"
            aria-label={o.subscribe}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              void bill.post({ action: "subscribe", organizationId: id, planId: String(d.get("plan")), startedOn: String(d.get("startedOn")), note: String(d.get("note") ?? "") }, o.subscribed);
            }}
          >
            <div className="form-grid">
              <label>
                {o.plan}
                <select name="plan" required defaultValue={data.plans[0].id}>
                  {data.plans.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name} · {formatCents(pl.amount_cents, locale)} {t.billing.periods[pl.period].toLowerCase()}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {o.startedOn}
                <input name="startedOn" type="date" required defaultValue={brusselsDay()} />
              </label>
              <label>
                {o.note}
                <input name="note" maxLength={500} />
              </label>
            </div>
            <p>
              <Button disabled={bill.busy}>{o.subscribe}</Button>
            </p>
          </form>
        )}
      </Card>
      {suspending && (
        <Modal title={o.suspend} close={() => setSuspending(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void post({ action: "suspend", organizationId: id, reason }, o.suspendDone).then((ok) => ok && setSuspending(false));
            }}
          >
            <p>{o.suspendConfirm}</p>
            <label>
              {o.suspendReason}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={500} required />
            </label>
            <p className="actions">
              <Button disabled={busy || reason.trim().length < 5}>{o.suspend}</Button>
              <Button type="button" variant="secondary" onClick={() => setSuspending(false)}>
                {t.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
      <Card title={o.officers}>
        {data.officers.length ? (
          <ul className="plain-list">
            {data.officers.map((f, i) => (
              <li key={i}>
                {f.name} · {o.officerRoles[f.role] ?? f.role}
                {f.email ? ` · ${f.email}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{o.officersNone}</p>
        )}
      </Card>
      <PresidencyCard locale={locale} organizationId={id} invitations={data.invitations} canWrite={data.canWrite} canInvite={data.canInvitePresident} busy={busy} post={post} day={day} />
      <FollowUpCard locale={locale} organizationId={id} followUp={data.followUp} canWrite={data.canWrite} busy={book.busy} day={day} post={book.post} />
      <Card title={o.notes}>
        {data.notes.length ? (
          <ul className="plain-list">
            {data.notes.map((n) => (
              <li key={n.id}>
                <span className="muted small">
                  {when(n.created_at)} · {n.operator}
                </span>
                <br />
                {n.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{o.notesNone}</p>
        )}
        {data.canWrite ? (
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void post({ action: "note", organizationId: id, text: note }, o.noteSaved).then((ok) => ok && setNote(""));
            }}
          >
            <label>
              {o.noteAdd}
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={2000} required />
            </label>
            <p>
              <Button disabled={busy || !note.trim()}>{o.noteSave}</Button>
            </p>
          </form>
        ) : (
          <p className="muted small">{o.readOnly}</p>
        )}
      </Card>
      <Card title={o.interventions}>
        {data.actions.length ? (
          <ul className="plain-list">
            {data.actions.map((a) => (
              <li key={a.id}>
                {when(a.created_at)} · {t.actionKinds[a.kind] ?? a.kind} · {a.operator}
                {a.reason ? ` · ${a.reason}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{o.interventionsNone}</p>
        )}
      </Card>
    </div>
  );
}
