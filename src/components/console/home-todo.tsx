"use client";
import Link from "next/link";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import {
  isSnoozed,
  nextMonday,
  addDays,
  SNOOZE_MAX_DAYS,
} from "@/domains/console/home-rules";
import { consoleCopy } from "../console-copy";
import { Badge, Button, Card, Segmented } from "../ui";
import { Fold } from "../fold";
import { homeCopy } from "./home-copy";
import { fill } from "./shared";

type Todo = {
  key: string;
  count: number;
  organizations: { id: string; name: string; href?: string }[];
};
type State = {
  key: string;
  assignedTo: string | null;
  assignedName: string | null;
  snoozedUntil: string | null;
};
export type TodoProps = {
  locale: Locale;
  todos: Todo[];
  states: State[];
  assignees: { id: string; name: string }[];
  me: string;
  today: string;
  canPlan: boolean;
  busy: boolean;
  open: (id: string) => void;
  day: (iso: string) => string;
  plan: (
    body: {
      key: string;
      assignedTo: string | null;
      snoozedUntil: string | null;
    },
    done: string,
  ) => void;
};

/**
 * Hub, step 6: « À faire aujourd'hui ». The rules still compute each line; an
 * operator can take a line or give it to someone, and put it off to a day
 * (« me le rappeler lundi »). A line put off comes back on its day, folded below
 * until then.
 */
export function TodoCard(props: TodoProps) {
  const { locale, todos, states, me, today } = props;
  const t = consoleCopy[locale],
    h = homeCopy[locale].todo;
  const [mine, setMine] = useState("all");
  const stateOf = (key: string) => states.find((s) => s.key === key) ?? null;
  const lines = todos
    .filter((x) => x.count)
    .filter((x) => mine === "all" || stateOf(x.key)?.assignedTo === me);
  const now = lines.filter(
    (x) => !isSnoozed(today, stateOf(x.key)?.snoozedUntil ?? null),
  );
  const later = lines.filter((x) =>
    isSnoozed(today, stateOf(x.key)?.snoozedUntil ?? null),
  );
  return (
    <>
      <Card
        title={t.todo}
        actions={
          <Segmented
            label={h.filter}
            value={mine}
            onChange={setMine}
            items={[
              { id: "all", label: h.all },
              { id: "mine", label: h.mine },
            ]}
          />
        }
      >
        {now.length ? (
          <ul className="console-todos">
            {now.map((x) => (
              <TodoLine
                key={x.key}
                todo={x}
                state={stateOf(x.key)}
                {...props}
              />
            ))}
          </ul>
        ) : (
          <p className="muted">{mine === "mine" ? h.noneMine : t.todoNone}</p>
        )}
      </Card>
      {later.length > 0 && (
        <Fold title={fill(h.snoozedCount, { n: later.length })} level={3}>
          <ul className="console-todos">
            {later.map((x) => (
              <TodoLine
                key={x.key}
                todo={x}
                state={stateOf(x.key)}
                {...props}
              />
            ))}
          </ul>
        </Fold>
      )}
    </>
  );
}

function TodoLine({
  todo: x,
  state,
  locale,
  assignees,
  today,
  canPlan,
  busy,
  open,
  day,
  plan,
}: TodoProps & { todo: Todo; state: State | null }) {
  const t = consoleCopy[locale],
    h = homeCopy[locale].todo;
  const [picking, setPicking] = useState(false);
  const [until, setUntil] = useState(nextMonday(today));
  const assigned = state?.assignedTo ?? null,
    snoozed =
      state?.snoozedUntil && isSnoozed(today, state.snoozedUntil)
        ? state.snoozedUntil
        : null;
  const label = t.todoKeys[x.key as keyof typeof t.todoKeys] ?? x.key;
  return (
    <li className="hub-todo">
      <p>
        <Badge tone="warning">{x.count}</Badge> {label}
        {assigned && (
          <span className="muted small">
            {" "}
            · {fill(h.takenBy, { name: state?.assignedName ?? "" })}
          </span>
        )}
        {snoozed && (
          <span className="muted small">
            {" "}
            · {fill(h.snoozedUntil, { day: day(snoozed) })}
          </span>
        )}
      </p>
      <p className="console-orgs">
        {x.organizations.map((org) =>
          org.href ? (
            <Link
              key={org.id}
              href={`/${locale}${org.href}`}
              className="name-link"
            >
              {org.name}
            </Link>
          ) : (
            <button
              key={org.id}
              type="button"
              className="text-button name-link"
              onClick={() => open(org.id)}
            >
              {org.name}
            </button>
          ),
        )}
        {x.count > x.organizations.length && (
          <span className="muted small">
            {fill(t.more, { n: x.count - x.organizations.length })}
          </span>
        )}
      </p>
      {canPlan && (
        <div className="hub-todo-actions">
          <select
            value={assigned ?? ""}
            disabled={busy}
            aria-label={`${h.assign} · ${label}`}
            onChange={(e) =>
              plan(
                {
                  key: x.key,
                  assignedTo: e.target.value || null,
                  snoozedUntil: snoozed,
                },
                h.assigned,
              )
            }
          >
            <option value="">
              {h.assign} : {h.nobody}
            </option>
            {assignees.map((a) => (
              <option key={a.id} value={a.id}>
                {h.assign} : {a.name}
              </option>
            ))}
          </select>
          {snoozed ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() =>
                plan(
                  { key: x.key, assignedTo: assigned, snoozedUntil: null },
                  h.woken,
                )
              }
            >
              {h.wake}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={busy}
                onClick={() =>
                  plan(
                    {
                      key: x.key,
                      assignedTo: assigned,
                      snoozedUntil: nextMonday(today),
                    },
                    fill(h.snoozed, { day: day(nextMonday(today)) }),
                  )
                }
              >
                {h.monday}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-expanded={picking}
                onClick={() => setPicking((v) => !v)}
              >
                {h.later}
              </Button>
            </>
          )}
          {picking && !snoozed && (
            <span className="hub-todo-later">
              <label>
                {h.laterDay}{" "}
                <input
                  type="date"
                  value={until}
                  min={addDays(today, 1)}
                  max={addDays(today, SNOOZE_MAX_DAYS)}
                  onChange={(e) => setUntil(e.target.value)}
                />
              </label>
              <Button
                type="button"
                size="sm"
                disabled={busy || !until}
                onClick={() => {
                  setPicking(false);
                  plan(
                    { key: x.key, assignedTo: assigned, snoozedUntil: until },
                    fill(h.snoozed, { day: day(until) }),
                  );
                }}
              >
                {h.laterSave}
              </Button>
            </span>
          )}
        </div>
      )}
    </li>
  );
}
