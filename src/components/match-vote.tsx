"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { matchVoteView } from "@/domains/competitions/match-vote";
import { matchVoteCopy } from "./match-vote-copy";
import { errors } from "./access-copy";
import { Badge, Button, Card } from "./ui";
import { useData } from "./use-api";

/**
 * Sport Easy, step 4 (docs/SPORT-EASY.md): on a played match, the vote for
 * the man of the match (players of the line-up, or a parent for his child)
 * and the coach's marks. Nothing shows before the match is played.
 */
type View = Awaited<ReturnType<typeof matchVoteView>>;
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? String(v[k]) : m));
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);

export function MatchVote({
  locale,
  matchId,
}: {
  locale: Locale;
  matchId: string;
}) {
  const t = matchVoteCopy[locale];
  const failure = useCallback(
    (code: string) => t.errors[code] ?? errors[code]?.[locale] ?? code,
    [t, locale],
  );
  const { data, error, setError, reload } = useData<View>(
    `/api/matches/vote?id=${matchId}`,
    failure,
  );
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  async function send(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/matches/vote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, matchId }),
      });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error);
      await reload();
      setMessage(done);
    } catch (e) {
      setError(failure(e instanceof Error ? e.message : ""));
    } finally {
      setBusy(false);
    }
  }
  if (!data?.played) return null;
  const names = new Map(
    data.candidates.map((c) => [c.profile_id, c.full_name]),
  );
  const until = new Intl.DateTimeFormat(tag(locale), {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Brussels",
  }).format(new Date(data.closesAt));
  return (
    <>
      <Card
        title={t.title}
        subtitle={data.open ? fill(t.openUntil, { date: until }) : t.closed}
        id="match-vote"
      >
        {data.open &&
          data.voters.map((v) => (
            <form
              key={v.profile_id}
              className="form-grid"
              onSubmit={(e) => {
                e.preventDefault();
                const votedId = new FormData(e.currentTarget).get("voted");
                if (votedId)
                  void send(
                    { action: "vote", voterId: v.profile_id, votedId },
                    t.sent,
                  );
              }}
            >
              <label htmlFor={`vote-${v.profile_id}`}>
                {data.voters.length > 1
                  ? fill(t.voteOf, { name: v.full_name })
                  : t.voteFor}
                <select
                  id={`vote-${v.profile_id}`}
                  name="voted"
                  required
                  defaultValue={v.voted ?? ""}
                >
                  <option value="" disabled>
                    {t.choose}
                  </option>
                  {data.candidates
                    .filter((c) => c.profile_id !== v.profile_id)
                    .map((c) => (
                      <option key={c.profile_id} value={c.profile_id}>
                        {c.full_name}
                      </option>
                    ))}
                </select>
              </label>
              {v.voted && (
                <p className="muted small">
                  {fill(t.yourVote, { name: names.get(v.voted) ?? "" })}
                </p>
              )}
              <p>
                <Button disabled={busy}>{t.send}</Button>
              </p>
            </form>
          ))}
        {data.open && !data.voters.length && !data.manage && (
          <p className="muted">{t.noVoter}</p>
        )}
        {data.results ? (
          <>
            <h3>{t.results}</h3>
            {data.results.length ? (
              <ol className="records match-vote-results">
                {data.results.map((r) => (
                  <li key={r.profile_id}>
                    {r.full_name} · {t.votes(r.votes)}{" "}
                    {data.mvp.includes(r.profile_id) && (
                      <Badge tone="success">{t.mvp}</Badge>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="muted">{t.noVote}</p>
            )}
          </>
        ) : (
          <p className="muted">
            {t.later} {t.cast(data.cast)}
          </p>
        )}
        {!data.manage &&
          data.ratings
            .filter((r) => r.rating != null)
            .map((r) => (
              <p key={r.profile_id}>
                <strong>
                  {fill(t.yourMark, {
                    name: r.full_name,
                    mark: r.rating as number,
                  })}
                </strong>
              </p>
            ))}
        {error && <p role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
      </Card>
      {data.manage && data.ratings.length > 0 && (
        <Marks
          key={data.ratings.map((r) => r.rating).join()}
          locale={locale}
          lines={data.ratings}
          busy={busy}
          save={(ratings) => send({ action: "rate", ratings }, t.marksSaved)}
        />
      )}
    </>
  );
}

function Marks({
  locale,
  lines,
  busy,
  save,
}: {
  locale: Locale;
  lines: View["ratings"];
  busy: boolean;
  save: (r: { profileId: string; rating: number | null }[]) => void;
}) {
  const t = matchVoteCopy[locale];
  return (
    <Card title={t.marks} subtitle={t.marksIntro} id="match-marks">
      <form
        className="match-marks"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save(
            lines.map((l) => ({
              profileId: l.profile_id,
              rating: f.get(l.profile_id) ? Number(f.get(l.profile_id)) : null,
            })),
          );
        }}
      >
        {lines.map((l) => (
          <label key={l.profile_id} htmlFor={`mark-${l.profile_id}`}>
            <span>{l.full_name}</span>
            <select
              id={`mark-${l.profile_id}`}
              name={l.profile_id}
              aria-label={fill(t.markOf, { name: l.full_name })}
              defaultValue={l.rating ?? ""}
            >
              <option value="">{t.noMark}</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}/10
                </option>
              ))}
            </select>
          </label>
        ))}
        <p>
          <Button disabled={busy}>{t.saveMarks}</Button>
        </p>
      </form>
    </Card>
  );
}
