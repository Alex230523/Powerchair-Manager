"use client";
import { useCallback, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { solidarityView } from "@/domains/dues/solidarity";
import { errors } from "./access-copy";
import { solidarityCopy } from "./solidarity-copy";
import { useData } from "./use-api";
import { Badge, Button, Card } from "./ui";

type View = Awaited<ReturnType<typeof solidarityView>>;
const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? v[k] : m));

/**
 * Finances aux normes ASBL, étape 6 : l'aide solidaire. Une famille la
 * demande depuis ses cotisations ; la présidence, seule, la lit et répond.
 * Rien ne s'affiche pour les autres (trésorier, entraîneur).
 */
export function Solidarity({ locale }: { locale: Locale }) {
  const t = solidarityCopy[locale];
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, reload } = useData<View>("/api/dues/solidarity", failure);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const tag = locale === "en" ? "en-GB" : `${locale}-BE`;
  const money = (cents: number) =>
    new Intl.NumberFormat(tag, { style: "currency", currency: "EUR" }).format(
      cents / 100,
    );

  async function send(body: Record<string, unknown>, done: string) {
    if (!data) return false;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const r = await fetch("/api/dues/solidarity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, organizationId: data.organizationId }),
      });
      const out = await r.json();
      if (!r.ok) throw new Error(out.error);
      await reload();
      setMessage(done);
      return true;
    } catch (e) {
      setError(failure(e instanceof Error ? e.message : ""));
      return false;
    } finally {
      setBusy(false);
    }
  }
  if (
    !data ||
    (!data.president && !data.mine.length && !data.requestable.length)
  )
    return null;
  const feeLabel = (r: { person: string; season: string; category: string }) =>
    `${r.person} · ${r.category} · ${r.season}`;

  const ask = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget,
      d = new FormData(form);
    void send(
      {
        action: "request",
        receivableId: String(d.get("receivableId")),
        message: String(d.get("message") ?? ""),
      },
      t.sent,
    ).then((ok) => ok && form.reset());
  };
  const answer = (
    e: FormEvent<HTMLFormElement>,
    id: string,
    grant: boolean,
  ) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const text = String(d.get("answer") ?? "");
    if (!grant)
      return void send({ action: "decline", id, answer: text }, t.declined);
    const cents = Math.round(
      Number(String(d.get("amount") ?? "").replace(",", ".")) * 100,
    );
    void send(
      { action: "grant", id, amountCents: cents, answer: text },
      t.granted,
    );
  };

  return (
    <>
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {data.president && (
        <Card
          title={t.inboxTitle}
          subtitle={t.inboxIntro}
          id="dues-solidarity-inbox"
          icon="lock"
        >
          {data.inbox.length ? (
            <ul className="solidarity-list">
              {data.inbox.map((r) => (
                <li key={r.id}>
                  <p>
                    <strong>{feeLabel(r)}</strong> ·{" "}
                    <span className="muted">
                      {fill(t.left, { amount: money(r.leftCents) })}
                    </span>
                  </p>
                  <blockquote className="solidarity-message">
                    {r.message || <span className="muted">{t.noMessage}</span>}
                  </blockquote>
                  <form
                    className="accounts-step"
                    onSubmit={(e) =>
                      answer(
                        e,
                        r.id,
                        (e.nativeEvent as SubmitEvent).submitter?.getAttribute(
                          "value",
                        ) === "grant",
                      )
                    }
                  >
                    <label>
                      {t.amount}
                      <input
                        name="amount"
                        inputMode="decimal"
                        pattern="[0-9]+([.,][0-9]{1,2})?"
                        defaultValue={(r.leftCents / 100).toFixed(2)}
                      />
                    </label>
                    <label>
                      {t.answer}
                      <input
                        name="answer"
                        maxLength={1000}
                        aria-describedby={`answer-help-${r.id}`}
                      />
                    </label>
                    <Button disabled={busy} name="decision" value="grant">
                      {t.grant}
                    </Button>
                    <Button
                      disabled={busy}
                      variant="secondary"
                      name="decision"
                      value="decline"
                    >
                      {t.decline}
                    </Button>
                    <p id={`answer-help-${r.id}`} className="muted small">
                      {t.answerHelp}
                    </p>
                  </form>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{t.empty}</p>
          )}
          {data.granted.count > 0 && (
            <p className="muted small">
              {fill(t.summary, {
                count: String(data.granted.count),
                amount: money(data.granted.cents),
              })}
            </p>
          )}
        </Card>
      )}
      {(data.mine.length > 0 || data.requestable.length > 0) && (
        <Card
          title={data.mine.length ? t.mineTitle : t.askTitle}
          subtitle={t.askIntro}
          id="dues-solidarity"
        >
          {data.mine.length > 0 && (
            <ul className="solidarity-list">
              {data.mine.map((r) => (
                <li key={r.id}>
                  <p>
                    <strong>{feeLabel(r)}</strong>{" "}
                    <Badge
                      tone={
                        r.status === "granted"
                          ? "success"
                          : r.status === "open"
                            ? "info"
                            : "neutral"
                      }
                    >
                      {t.status[r.status]}
                    </Badge>
                  </p>
                  {r.status === "granted" && r.grantedCents && (
                    <p className="small">
                      {fill(t.grantedOf, { amount: money(r.grantedCents) })}
                    </p>
                  )}
                  {r.answer && (
                    <blockquote className="solidarity-message">
                      {r.answer}
                    </blockquote>
                  )}
                  {r.status === "open" && (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={busy}
                      onClick={() =>
                        void send({ action: "withdraw", id: r.id }, t.withdrawn)
                      }
                    >
                      {t.withdraw}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {data.requestable.length > 0 && (
            <form className="accounts-step" onSubmit={ask}>
              <label>
                {t.fee}
                <select name="receivableId" className="select" required>
                  {data.requestable.map((r) => (
                    <option key={r.id} value={r.id}>
                      {feeLabel(r)} · {money(r.left_cents)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {t.message}
                <textarea
                  name="message"
                  maxLength={1000}
                  rows={2}
                  aria-describedby="solidarity-help"
                />
              </label>
              <Button disabled={busy}>{t.send}</Button>
              <p id="solidarity-help" className="muted small">
                {t.messageHelp}
              </p>
            </form>
          )}
        </Card>
      )}
    </>
  );
}
