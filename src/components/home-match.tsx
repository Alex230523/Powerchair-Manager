"use client";
import Link from "next/link";
import type { NextMatch, TeamForm } from "@/domains/dashboard/summary";
import type { Locale } from "@/lib/locale";
import { matchCopy } from "./home-match-copy";
import { Card } from "./ui";

/**
 * Design overhaul, step 4 (docs/DESIGN.md): the next match in the club's
 * colour, its answers as squares, and the team's form as V / N / D squares.
 * The colour carries text only with the ink computed for it (--on-club).
 */
const fill = (s: string, v: Record<string, string | number>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
const tag = (l: Locale) => (l === "en" ? "en-GB" : `${l}-BE`);
/** Past this, a square per person no longer reads: the sentence stays alone. */
const maxSquares = 24;

export function NextMatchCard({
  locale,
  match,
  club,
}: {
  locale: Locale;
  match: NextMatch;
  club: string;
}) {
  const t = matchCopy[locale];
  const start = new Date(match.startsAt);
  const when = new Intl.DateTimeFormat(tag(locale), {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Brussels",
  }).format(start);
  const kind = [t.kinds[match.kind] ?? match.kind, match.competition]
    .filter(Boolean)
    .join(" · ");
  const a = match.answers;
  const us = match.team ?? club;
  return (
    <section className="match-hero" aria-labelledby="dash-next-match">
      <div className="match-hero-top">
        <h2 className="match-hero-chip" id="dash-next-match">
          {t.nextMatch} · {kind}
        </h2>
        <span>{when}</span>
      </div>
      <p className="match-hero-teams">
        <Link href={`/${locale}/calendar?event=${match.eventId}`}>
          {match.home ? us : match.opponent}
          <span className="match-hero-vs"> {t.against} </span>
          {match.home ? match.opponent : us}
        </Link>
      </p>
      <div className="match-hero-foot">
        {a && a.invited <= maxSquares && (
          <span className="match-hero-squares" aria-hidden="true">
            {Array.from({ length: a.invited }, (_, i) => (
              <span key={i} data-answered={i < a.answered ? "" : undefined} />
            ))}
          </span>
        )}
        <span>
          {a
            ? `${fill(t.answers, a)} · ${fill(t.present, { n: a.present })}`
            : t.noAnswers}
          {` · ${match.home ? t.home : t.away}`}
          {match.place ? ` · ${match.place}` : ""}
        </span>
      </div>
    </section>
  );
}

type Outcome = "win" | "draw" | "loss";
const outcomeOf = (ours: number, theirs: number): Outcome =>
  ours > theirs ? "win" : ours < theirs ? "loss" : "draw";

export function FormCard({ locale, form }: { locale: Locale; form: TeamForm }) {
  const t = matchCopy[locale];
  const last = form.results[0];
  return (
    <Card
      title={fill(t.formOf, { team: form.team })}
      labelledBy="dash-form"
      headingId="dash-form"
    >
      <ul className="form-squares">
        {[...form.results].reverse().map((r) => {
          const o = outcomeOf(r.ours, r.theirs);
          return (
            <li key={r.id} data-outcome={o}>
              <span aria-hidden="true">{t.letters[o]}</span>
              <span className="sr-only">
                {fill(t.result, {
                  word: t.words[o],
                  opponent: r.opponent,
                  ours: r.ours,
                  theirs: r.theirs,
                })}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="form-legend" aria-hidden="true">
        {t.legend}
      </p>
      {last && (
        <p className="form-last">
          <span>{fill(t.last, { opponent: last.opponent })}</span>
          <strong>
            {last.ours}–{last.theirs}
          </strong>
        </p>
      )}
    </Card>
  );
}
