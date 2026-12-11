"use client";
import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { registryView } from "@/domains/competitions/registry";
import { matchKinds } from "@/domains/competitions/schema";
import { matchBookCopy } from "./match-book-copy";
import { errors } from "./access-copy";
import { Button } from "./ui";
import { Fold } from "./fold";
import { Modal } from "./modal";
import { useData } from "./use-api";

/**
 * Sport Easy, step 6 (docs/SPORT-EASY.md): the club's book of opponents and
 * its competitions, under the list of matches. A match form finds them by
 * name; here they get a place, a contact, a rename that follows every match,
 * and a merge for the same club written twice.
 */
type View = Awaited<ReturnType<typeof registryView>>;
type Opponent = View["opponents"][number];
type Competition = View["competitions"][number];
type Target = "opponent" | "competition";
const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => v[k] ?? m);
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);
const RECORD = ["P", "W", "D", "L", "GF", "GA"] as const;
const record = (r: Opponent | Competition) => [
  r.played,
  r.won,
  r.drawn,
  r.lost,
  r.goals_for,
  r.goals_against,
];

export function MatchBook({
  locale,
  stamp,
  onChanged,
}: {
  locale: Locale;
  stamp: unknown;
  onChanged: () => void;
}) {
  const t = matchBookCopy[locale];
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<View>(
    "/api/matches/registry",
    failure,
  );
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [editing, setEditing] = useState<
      | { target: "opponent"; row: Opponent }
      | { target: "competition"; row: Competition }
      | null
    >(null);
  // A match saved above may have filed a new opponent or competition.
  useEffect(() => {
    void reload().catch(() => undefined);
  }, [stamp, reload]);
  async function send(body: Record<string, unknown>, done: string) {
    if (!data) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/matches/registry", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, organizationId: data.organization_id }),
      });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error);
      await reload();
      onChanged();
      setMessage(done);
      return true;
    } catch (e) {
      setError(failure(e instanceof Error ? e.message : ""));
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const day = (d: string | null) =>
    d
      ? new Intl.DateTimeFormat(tag(locale), {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }).format(new Date(d + "T12:00:00Z"))
      : "–";
  const head = (
    <>
      {RECORD.map((k) => (
        <th key={k} scope="col" className="num">
          <abbr title={t.legend[k]}>{t.short[k]}</abbr>
        </th>
      ))}
    </>
  );
  const legend = (
    <dl className="column-legend" aria-label={t.legendTitle}>
      {RECORD.map((k) => (
        <div key={k}>
          <dt>{t.short[k]}</dt>
          <dd>{t.legend[k]}</dd>
        </div>
      ))}
    </dl>
  );
  const actions = (target: Target, row: Opponent | Competition) => (
    <td className="actions">
      <Button
        size="sm"
        variant="secondary"
        disabled={busy}
        onClick={() => setEditing({ target, row } as typeof editing)}
      >
        {t.edit}
        <span className="sr-only"> : {row.name}</span>
      </Button>
      <Button
        size="sm"
        variant="ghost"
        disabled={busy}
        onClick={() =>
          void send(
            { action: "archive", target, id: row.id, archived: !row.archived },
            t.saved,
          )
        }
      >
        {row.archived ? t.restore : t.archive}
        <span className="sr-only"> : {row.name}</span>
      </Button>
    </td>
  );
  return (
    <>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <Fold
        title={t.opponents}
        icon="handshake"
        badge={
          data.opponents.length ? String(data.opponents.length) : undefined
        }
        className="match-book"
      >
        <p className="muted">{t.opponentsIntro}</p>
        {!data.opponents.length ? (
          <p className="muted">{t.emptyOpponents}</p>
        ) : (
          <>
            <div
              className="data-table table-scroll sticky-first"
              role="region"
              aria-label={t.opponents}
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t.name}</th>
                    <th scope="col">{t.contact}</th>
                    {head}
                    <th scope="col">{t.last}</th>
                    <th scope="col">{t.next}</th>
                    <th scope="col">
                      <span className="sr-only">{t.edit}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.opponents.map((o) => (
                    <tr key={o.id} data-archived={o.archived || undefined}>
                      <th scope="row">
                        {o.name}
                        {o.city && (
                          <span className="muted small"> · {o.city}</span>
                        )}
                        {o.archived && (
                          <span className="muted small"> ({t.archived})</span>
                        )}
                      </th>
                      <td>
                        {[o.contact_name, o.contact_phone]
                          .filter(Boolean)
                          .join(" · ")}
                        {o.contact_email && (
                          <>
                            {" "}
                            <a href={`mailto:${o.contact_email}`}>
                              {o.contact_email}
                            </a>
                          </>
                        )}
                      </td>
                      {record(o).map((v, i) => (
                        <td key={RECORD[i]} className="num">
                          {v}
                        </td>
                      ))}
                      <td>{day(o.last_played)}</td>
                      <td>{day(o.next_match)}</td>
                      {actions("opponent", o)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {legend}
          </>
        )}
      </Fold>
      <Fold
        title={t.competitions}
        icon="trophy"
        badge={
          data.competitions.length
            ? String(data.competitions.length)
            : undefined
        }
        className="match-book"
      >
        <p className="muted">{t.competitionsIntro}</p>
        {!data.competitions.length ? (
          <p className="muted">{t.emptyCompetitions}</p>
        ) : (
          <>
            <div
              className="data-table table-scroll sticky-first"
              role="region"
              aria-label={t.competitions}
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">{t.name}</th>
                    <th scope="col">{t.kind}</th>
                    <th scope="col" className="num">
                      {t.matches}
                    </th>
                    {head}
                    <th scope="col">{t.lastMatchday}</th>
                    <th scope="col">
                      <span className="sr-only">{t.edit}</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.competitions.map((k) => (
                    <tr key={k.id} data-archived={k.archived || undefined}>
                      <th scope="row">
                        {k.name}
                        {k.archived && (
                          <span className="muted small"> ({t.archived})</span>
                        )}
                      </th>
                      <td>
                        {t.kinds[k.kind as keyof typeof t.kinds] ?? k.kind}
                      </td>
                      <td className="num">{k.matches}</td>
                      {record(k).map((v, i) => (
                        <td key={RECORD[i]} className="num">
                          {v}
                        </td>
                      ))}
                      <td>{k.last_matchday ?? "–"}</td>
                      {actions("competition", k)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {legend}
          </>
        )}
      </Fold>
      {editing && (
        <Modal
          title={fill(t.editOf, { name: editing.row.name })}
          close={() => setEditing(null)}
        >
          <form
            className="finance-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const v = (k: string) => String(f.get(k) ?? "").trim();
              const into = v("into");
              const done = (ok: boolean) => ok && setEditing(null);
              if (into)
                void send(
                  {
                    action: "merge",
                    target: editing.target,
                    from: editing.row.id,
                    into,
                  },
                  t.merged,
                ).then(done);
              else if (editing.target === "opponent")
                void send(
                  {
                    action: "opponent",
                    id: editing.row.id,
                    name: v("name"),
                    city: v("city"),
                    contactName: v("contactName"),
                    contactEmail: v("contactEmail"),
                    contactPhone: v("contactPhone"),
                    notes: v("notes"),
                  },
                  t.saved,
                ).then(done);
              else
                void send(
                  {
                    action: "competition",
                    id: editing.row.id,
                    name: v("name"),
                    kind: v("kind"),
                  },
                  t.saved,
                ).then(done);
            }}
          >
            <label htmlFor="book-name">
              {t.name}
              <input
                id="book-name"
                name="name"
                required
                minLength={2}
                maxLength={120}
                defaultValue={editing.row.name}
              />
            </label>
            {editing.target === "opponent" ? (
              <>
                <label htmlFor="book-city">
                  {t.city}
                  <input
                    id="book-city"
                    name="city"
                    maxLength={120}
                    defaultValue={editing.row.city}
                  />
                </label>
                <div className="form-pair">
                  <label htmlFor="book-contact">
                    {t.contactName}
                    <input
                      id="book-contact"
                      name="contactName"
                      maxLength={120}
                      defaultValue={editing.row.contact_name}
                    />
                  </label>
                  <label htmlFor="book-phone">
                    {t.phone}
                    <input
                      id="book-phone"
                      name="contactPhone"
                      type="tel"
                      maxLength={40}
                      defaultValue={editing.row.contact_phone}
                    />
                  </label>
                </div>
                <label htmlFor="book-email">
                  {t.email}
                  <input
                    id="book-email"
                    name="contactEmail"
                    type="email"
                    maxLength={200}
                    defaultValue={editing.row.contact_email}
                  />
                </label>
                <label htmlFor="book-notes">
                  {t.notes}
                  <textarea
                    id="book-notes"
                    name="notes"
                    maxLength={1000}
                    rows={3}
                    defaultValue={editing.row.notes}
                  />
                </label>
              </>
            ) : (
              <label htmlFor="book-kind">
                {t.kind}
                <select
                  id="book-kind"
                  name="kind"
                  defaultValue={editing.row.kind}
                >
                  {matchKinds.map((k) => (
                    <option key={k} value={k}>
                      {t.kinds[k]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label htmlFor="book-merge">
              {t.merge}
              <select
                id="book-merge"
                name="into"
                defaultValue=""
                aria-describedby="book-merge-hint"
              >
                <option value="">{t.mergeNone}</option>
                {(editing.target === "opponent"
                  ? data.opponents
                  : data.competitions
                )
                  .filter((x) => x.id !== editing.row.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
              </select>
            </label>
            <p id="book-merge-hint" className="muted small">
              {t.mergeHint}
            </p>
            <button className="button" disabled={busy}>
              {t.save}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
