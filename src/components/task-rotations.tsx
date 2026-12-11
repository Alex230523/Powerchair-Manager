"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { rotationsView } from "@/domains/tasks/rotation";
import { eventKinds } from "@/domains/tasks/rotation-kinds";
import { rotationsCopy } from "./task-rotations-copy";
import { kindLabels } from "./calendar-copy";
import { errors } from "./access-copy";
import { Button } from "./ui";
import { Fold } from "./fold";
import { Modal } from "./modal";
import { useData } from "./use-api";

/**
 * Sport Easy, step 5 (docs/SPORT-EASY.md): the rotating tasks, under the
 * club's task list. Each one shows its next turns and « who did what » (the
 * turns each person had, and ticked), and gives out the coming weeks.
 */
type View = Awaited<ReturnType<typeof rotationsView>>;
type Rotation = View["rotations"][number];
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);

export function TaskRotations({ locale }: { locale: Locale }) {
  const t = rotationsCopy[locale];
  const failure = useCallback(
    (code: string) => t.errors[code] ?? errors[code]?.[locale] ?? code,
    [t, locale],
  );
  const { data, error, setError, reload } = useData<View>(
    "/api/tasks/rotations",
    failure,
  );
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [editing, setEditing] = useState<Rotation | "new" | null>(null);
  async function send(
    body: Record<string, unknown>,
    done: (out: { created: number }) => string,
  ) {
    if (!data) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/tasks/rotations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, organizationId: data.organization_id }),
      });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error);
      await reload();
      // The task list above reads the new tasks again.
      window.dispatchEvent(new Event("pfm-changed"));
      setMessage(done(out));
      return true;
    } catch (e) {
      setError(failure(e instanceof Error ? e.message : ""));
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const day = (d: string) =>
    new Intl.DateTimeFormat(tag(locale), {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }).format(new Date(d + "T12:00:00Z"));
  return (
    <>
      <Fold
        title={t.title}
        icon="clipboardList"
        badge={
          data.rotations.length ? String(data.rotations.length) : undefined
        }
        defaultOpen={data.rotations.length > 0}
        className="task-rotations"
        actions={
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setEditing("new")}
          >
            {t.add}
          </Button>
        }
      >
        <p className="muted">{t.intro}</p>
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        {!data.rotations.length && <p className="muted">{t.empty}</p>}
        {data.rotations.map((r) => (
          <section
            key={r.id}
            className="task-rotation"
            aria-labelledby={`rotation-${r.id}`}
          >
            <h3 id={`rotation-${r.id}`}>
              {r.title} <span className="muted">· {r.team}</span>
            </h3>
            <p className="muted small">
              {t.each(r.per_event)} ·{" "}
              {r.event_kinds.length
                ? r.event_kinds
                    .map(
                      (k) =>
                        kindLabels[locale][
                          k as keyof (typeof kindLabels)["fr"]
                        ] ?? k,
                    )
                    .join(", ")
                : t.allKinds}
            </p>
            <h4>{t.next}</h4>
            {r.next.length ? (
              <ul className="records">
                {r.next.map((n) => (
                  <li key={n.id}>
                    <strong>{day(n.due_on)}</strong>
                    {n.event ? ` · ${n.event}` : ""} · {n.people.join(", ")}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">{t.noNext}</p>
            )}
            <h4>{t.turns}</h4>
            <div
              className="data-table table-scroll sticky-first"
              role="region"
              aria-label={`${t.turns} · ${r.title}`}
              tabIndex={0}
            >
              <table role="table">
                <thead>
                  <tr>
                    <th scope="col">{t.member}</th>
                    <th scope="col" className="num">
                      {t.given}
                    </th>
                    <th scope="col" className="num">
                      {t.done}
                    </th>
                    <th scope="col">{t.last}</th>
                  </tr>
                </thead>
                <tbody>
                  {r.members.map((m) => (
                    <tr key={m.id}>
                      <th scope="row">{m.name}</th>
                      <td className="num">{m.turns}</td>
                      <td className="num">{m.done}</td>
                      <td>{m.last ? day(m.last) : "–"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="muted small">{t.legend}</p>
            <p className="actions">
              <Button
                size="sm"
                disabled={busy}
                onClick={() =>
                  void send({ action: "distribute", id: r.id, weeks: 8 }, (o) =>
                    t.distributed(o.created),
                  )
                }
              >
                {t.distribute}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setEditing(r)}
              >
                {t.edit}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() =>
                  void send({ action: "archive", id: r.id }, () => t.archived)
                }
              >
                {t.archive}
              </Button>
            </p>
          </section>
        ))}
      </Fold>
      {editing && (
        <RotationForm
          locale={locale}
          teams={data.teams}
          rotation={editing === "new" ? null : editing}
          busy={busy}
          close={() => setEditing(null)}
          save={async (body) => {
            if (
              await send({ action: "save", ...body }, (o) => t.saved(o.created))
            )
              setEditing(null);
          }}
        />
      )}
    </>
  );
}

function RotationForm({
  locale,
  teams,
  rotation,
  busy,
  close,
  save,
}: {
  locale: Locale;
  teams: View["teams"];
  rotation: Rotation | null;
  busy: boolean;
  close: () => void;
  save: (body: Record<string, unknown>) => Promise<void>;
}) {
  const t = rotationsCopy[locale];
  const [team, setTeam] = useState(rotation?.team_id ?? teams[0]?.id ?? "");
  const people = teams.find((x) => x.id === team)?.people ?? [];
  // Editing: the list as it was; new: the whole team, ticked.
  const ticked = new Set(
    rotation && rotation.team_id === team
      ? rotation.members.map((m) => m.id)
      : people.map((p) => p.id),
  );
  return (
    <Modal
      title={rotation ? fill(t.editOf, { name: rotation.title }) : t.add}
      close={close}
    >
      <form
        className="form-grid"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save({
            id: rotation?.id ?? null,
            teamId: team,
            title: String(f.get("title") ?? ""),
            eventKinds: f.getAll("kinds").map(String),
            perEvent: Number(f.get("perEvent") ?? 1),
            members: f.getAll("members").map(String),
          });
        }}
      >
        <label htmlFor="rotation-title">
          {t.name}
          <input
            id="rotation-title"
            name="title"
            required
            minLength={2}
            maxLength={120}
            list="rotation-suggestions"
            defaultValue={rotation?.title ?? ""}
          />
        </label>
        <datalist id="rotation-suggestions">
          {t.suggestions.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
        <label htmlFor="rotation-team">
          {t.team}
          <select
            id="rotation-team"
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            required
          >
            {teams.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend>{t.kinds}</legend>
          {eventKinds.map((k) => (
            <label key={k} className="check">
              <input
                type="checkbox"
                name="kinds"
                value={k}
                defaultChecked={rotation?.event_kinds.includes(k) ?? false}
              />{" "}
              {kindLabels[locale][k]}
            </label>
          ))}
          <p className="muted small">{t.kindsHint}</p>
        </fieldset>
        <label htmlFor="rotation-per-event">
          {t.perEvent}
          <select
            id="rotation-per-event"
            name="perEvent"
            defaultValue={rotation?.per_event ?? 1}
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <fieldset key={team}>
          <legend>{t.people}</legend>
          {people.length ? (
            people.map((p) => (
              <label key={p.id} className="check">
                <input
                  type="checkbox"
                  name="members"
                  value={p.id}
                  defaultChecked={ticked.has(p.id)}
                />{" "}
                {p.full_name}
              </label>
            ))
          ) : (
            <p className="muted">{t.noPeople}</p>
          )}
        </fieldset>
        <div className="actions">
          <Button disabled={busy || !people.length}>{t.save}</Button>
          <Button type="button" variant="secondary" onClick={close}>
            {t.cancel}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
