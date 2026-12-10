"use client";
import Link from "next/link";
import { useState } from "react";
import { useData } from "./use-api";
import type { Locale } from "@/lib/locale";
import { Badge, Button } from "./ui";
import { showToast } from "./toast";
import { eventSheetCopy, meetChoices } from "./event-sheet-copy";
import { errors } from "./access-copy";
import { todoCopy } from "./todo-copy";

/**
 * Sport Easy, step 1 (docs/SPORT-EASY.md): what a player looks for first on
 * an event sheet, kept apart from the 1 500 lines of the calendar.
 */

const timeFmt = (iso: string, minutesBefore = 0) =>
  new Intl.DateTimeFormat("fr-BE", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Brussels",
  }).format(new Date(Date.parse(iso) - minutesBefore * 60000));

/** The meeting time, from the start and the minutes before it. */
export function meetTime(
  startsAt: string,
  minutesBefore: number | null | undefined,
) {
  return minutesBefore ? timeFmt(startsAt, minutesBefore) : null;
}

export const mapHref = (q: string) =>
  `https://www.openstreetmap.org/search?query=${encodeURIComponent(q)}`;

/** « 3 présents · 4 en attente », in big figures at the top of the sheet. */
export function EventCounts({
  locale,
  attendance,
}: {
  locale: Locale;
  attendance: { response: string }[];
}) {
  const c = eventSheetCopy[locale];
  if (!attendance.length) return null;
  const n = (r: string) => attendance.filter((a) => a.response === r).length;
  const items = [
    { label: c.coming, value: n("present"), tone: "success" },
    { label: c.waiting, value: n("none") + n("uncertain"), tone: "warning" },
    { label: c.absent, value: n("absent"), tone: "neutral" },
  ];
  return (
    <dl className="event-counts" aria-label={c.counts}>
      {items.map((i) => (
        <div key={i.label} data-tone={i.tone}>
          <dd>{i.value}</dd>
          <dt>{i.label}</dt>
        </div>
      ))}
    </dl>
  );
}

/** The editor's field: none, or a number of minutes before the start. */
export function MeetField({
  locale,
  value,
}: {
  locale: Locale;
  value: number | null | undefined;
}) {
  const c = eventSheetCopy[locale];
  const choices: number[] = [...meetChoices];
  if (value && !choices.includes(value)) choices.push(value);
  return (
    <div className="field">
      <label htmlFor="event-meet">{c.meetField}</label>
      <select
        id="event-meet"
        name="meet"
        defaultValue={value ? String(value) : ""}
        aria-describedby="event-meet-hint"
      >
        <option value="">{c.meetNone}</option>
        {choices
          .sort((a, b) => a - b)
          .map((m) => (
            <option key={m} value={m}>
              {c.meetBefore(m)}
            </option>
          ))}
      </select>
      <p id="event-meet-hint" className="muted small">
        {c.meetHint}
      </p>
    </div>
  );
}

const quiet = () => "";

type EventTask = {
  id: string;
  title: string;
  status: string;
  due_on: string | null;
  mine: boolean;
  people: string[];
};

/** The tasks of the event: who brings what. A planner adds one in two fields. */
export function EventTasks({
  locale,
  eventId,
  day,
  teamId,
  people,
}: {
  locale: Locale;
  eventId: string;
  day: string;
  teamId: string | null;
  people: { id: string; name: string }[];
}) {
  const c = eventSheetCopy[locale];
  // A failure (a federation, no right) leaves the section out: the sheet stays whole.
  const { data, reload } = useData<{
    organization_id: string;
    canCreate: boolean;
    tasks: EventTask[];
  }>(`/api/tasks?event=${eventId}`, quiet);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!data || (!data.tasks.length && !data.canCreate)) return null;
  return (
    <section aria-labelledby="event-sheet-tasks">
      <h3 id="event-sheet-tasks">{c.tasks}</h3>
      {data.tasks.length ? (
        <ul className="plain-list event-tasks">
          {data.tasks.map((t) => (
            <li key={t.id}>
              <strong>{t.title}</strong>
              <span className="muted small">
                {" "}
                · {t.people.length ? t.people.join(", ") : c.nobody}
              </span>{" "}
              {t.status === "done" && <Badge tone="success">{c.done}</Badge>}{" "}
              {t.mine && t.status !== "done" && (
                <Badge tone="info">{c.mine}</Badge>
              )}{" "}
              <Link href={`/${locale}/tasks?task=${t.id}`}>{c.open}</Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{c.noTasks}</p>
      )}
      {data.canCreate && (
        <form
          className="event-task-form"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const d = new FormData(form);
            setBusy(true);
            setError("");
            try {
              const r = await fetch("/api/tasks", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "create",
                  category: "events",
                  title: String(d.get("title") ?? ""),
                  dueOn: day,
                  teamId,
                  eventId,
                  assignees: d.getAll("who").map(String),
                  organizationId: data.organization_id,
                }),
              });
              const b = await r.json();
              if (!r.ok) throw new Error(b.error ?? "ERROR");
              form.reset();
              showToast({ message: c.added, icon: "check" });
              await reload();
            } catch (x) {
              const code = (x as Error).message;
              setError(errors[code]?.[locale] ?? todoCopy[locale].unavailable);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="muted small">{c.tasksIntro}</p>
          <div className="field">
            <label htmlFor="event-task-title">{c.taskTitle}</label>
            <input
              id="event-task-title"
              name="title"
              required
              minLength={2}
              maxLength={200}
            />
          </div>
          {people.length > 0 && (
            <fieldset className="event-task-people">
              <legend>{c.forWhom}</legend>
              {people.map((p) => (
                <label key={p.id} className="check">
                  <input type="checkbox" name="who" value={p.id} /> {p.name}
                </label>
              ))}
            </fieldset>
          )}
          {error && (
            <p className="notice" role="alert">
              {error}
            </p>
          )}
          <Button size="sm" type="submit" icon="plus" disabled={busy}>
            {c.add}
          </Button>
        </form>
      )}
    </section>
  );
}
