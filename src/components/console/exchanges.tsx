"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { contactStatuses, exchangeKinds } from "@/domains/console/contacts-shared";
import { brusselsDay } from "@/lib/today";
import { Button, Card } from "../ui";
import { contactsCopy } from "./contacts-copy";
import { fill } from "./shared";

type Exchange = { id: string; kind: string; happened_on: string; summary: string; operator: string | null };
type Post = (body: Record<string, unknown>, done: string) => Promise<boolean>;

/**
 * Hub, step 3 (06/12/2026): the exchanges of a card (call, e-mail, meeting,
 * note), newest first; on a client's page, they attach to its organisation.
 */
export function ExchangesCard({ locale, exchanges, canWrite, busy, day, target, post }: { locale: Locale; exchanges: Exchange[]; canWrite: boolean; busy: boolean; day: (iso: string) => string; target: { contactId: string } | { organizationId: string }; post: Post }) {
  const k = contactsCopy[locale];
  const [summary, setSummary] = useState("");
  return (
    <Card title={k.exchanges} id="hub-exchanges">
      {canWrite && (
        <form
          className="stack-form"
          onSubmit={(e) => {
            e.preventDefault();
            const d = new FormData(e.currentTarget);
            void post({ action: "exchange", ...target, kind: d.get("kind"), happenedOn: d.get("happenedOn"), summary }, k.exchangeSaved).then((ok) => ok && setSummary(""));
          }}
        >
          <fieldset className="choice-group">
            <legend>{k.addExchange}</legend>
            <label>
              {k.exchangeKind}
              <select name="kind" defaultValue="call">
                {exchangeKinds.map((x) => (
                  <option key={x} value={x}>
                    {k.exchangeKinds[x]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {k.exchangeOn}
              <input name="happenedOn" type="date" defaultValue={brusselsDay()} required />
            </label>
            <label>
              {k.exchangeSummary}
              <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} maxLength={2000} required />
            </label>
          </fieldset>
          <p className="actions">
            <Button type="submit" disabled={busy || !summary.trim()}>
              {k.addExchange}
            </Button>
          </p>
        </form>
      )}
      {exchanges.length ? (
        <ol className="plain-list">
          {exchanges.map((x) => (
            <li key={x.id}>
              <span className="muted small">
                {day(x.happened_on)} · {k.exchangeKinds[x.kind as keyof typeof k.exchangeKinds] ?? x.kind}
                {x.operator && ` · ${fill(k.by, { name: x.operator })}`}
              </span>
              <br />
              {x.summary}
              {canWrite && (
                <>
                  {" "}
                  <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void post({ action: "deleteExchange", id: x.id }, k.exchangeRemoved)}>
                    {k.exchangeDelete}
                  </Button>
                </>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">{k.noExchanges}</p>
      )}
    </Card>
  );
}

/** On a client's page: its state, next action and note in the book, then its exchanges. */
export function FollowUpCard({
  locale,
  organizationId,
  followUp,
  canWrite,
  busy,
  day,
  post,
}: {
  locale: Locale;
  organizationId: string;
  followUp: { status: string; next_action: string; next_action_on: string | null; note: string; exchanges: Exchange[] };
  canWrite: boolean;
  busy: boolean;
  day: (iso: string) => string;
  post: Post;
}) {
  const k = contactsCopy[locale];
  return (
    <>
      <Card title={k.followUp} id="hub-follow-up">
        {canWrite ? (
          <form
            className="stack-form"
            key={`${followUp.status}${followUp.next_action}${followUp.next_action_on}${followUp.note}`}
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget),
                s = (n: string) => String(d.get(n) ?? "").trim();
              void post({ action: "follow", organizationId, status: s("status"), nextAction: s("nextAction"), nextActionOn: s("nextActionOn"), note: s("note") }, k.followSaved);
            }}
          >
            <label>
              {k.status}
              <select name="status" defaultValue={followUp.status}>
                {contactStatuses.map((x) => (
                  <option key={x} value={x}>
                    {k.statuses[x]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {k.fields.nextAction}
              <input name="nextAction" maxLength={200} defaultValue={followUp.next_action} />
            </label>
            <label>
              {k.fields.nextActionOn}
              <input name="nextActionOn" type="date" defaultValue={followUp.next_action_on ?? ""} />
            </label>
            <label>
              {k.fields.note}
              <textarea name="note" rows={2} maxLength={2000} defaultValue={followUp.note} />
            </label>
            <p className="actions">
              <Button type="submit" variant="secondary" disabled={busy}>
                {k.save}
              </Button>
            </p>
          </form>
        ) : (
          <p>
            {k.statuses[followUp.status as keyof typeof k.statuses] ?? followUp.status}
            {followUp.next_action && ` · ${followUp.next_action}`}
            {followUp.next_action_on && ` · ${day(followUp.next_action_on)}`}
          </p>
        )}
      </Card>
      <ExchangesCard locale={locale} exchanges={followUp.exchanges} canWrite={canWrite} busy={busy} day={day} target={{ organizationId }} post={post} />
    </>
  );
}
