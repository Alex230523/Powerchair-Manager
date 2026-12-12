"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { mergeView } from "@/domains/console/merge";
import { Modal } from "../modal";
import { errors } from "../access-copy";
import { Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { mergeCopy } from "./merge-copy";

type View = Awaited<ReturnType<typeof mergeView>>;
type ExportState = { status: string; ready_at: string | null; fresh: boolean } | null;
type Preview = {
  absorbed: string;
  target: string;
  counts: Record<"people" | "newPeople" | "linked" | "duplicates" | "accounts" | "presidency" | "teamCoaches" | "seasons" | "teams" | "transactions" | "invoices", number>;
  warnings: string[];
  exports: { absorbed: ExportState; target: ExportState };
};
const url = "/api/console/merge";

/**
 * Hub, step 10b: merge this club into another of the same sport. A preview
 * with the counts first, both exports ready, then the merge: agreement of both
 * presidencies (box and date), a reason, the absorbed club's name typed again.
 */
export function MergeCard({ locale, id, day, onChanged }: { locale: Locale; id: string; day: (iso: string) => string; onChanged: () => Promise<void> }) {
  const t = mergeCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<View>(`${url}?organizationId=${id}`, failure);
  const both = useCallback(async () => {
    await reload();
    await onChanged();
  }, [reload, onChanged]);
  const { busy, message, postFor } = usePost(url, both, setError, failure);
  const exportsPost = usePost("/api/console/archive", reload, setError, failure);
  const [target, setTarget] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [agreedOn, setAgreedOn] = useState("");
  const [reason, setReason] = useState("");
  const [name, setName] = useState("");
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const look = async (into = target) => {
    const r = await postFor({ action: "preview", absorbedId: id, targetId: into }, "");
    setPreview(r ? (r as unknown as Preview) : null);
  };
  const state = (x: ExportState) => (x?.fresh ? t.exportReady : x?.status === "pending" ? t.exportPending : t.exportMissing);
  const prepare = async () => {
    if (!preview) return;
    for (const [org, x] of [
      [id, preview.exports.absorbed],
      [target, preview.exports.target],
    ] as const)
      if (!x?.fresh && x?.status !== "pending") await exportsPost.postFor({ action: "prepareExport", organizationId: org }, t.prepared);
    await look();
  };
  const ready = !!preview?.exports.absorbed?.fresh && !!preview?.exports.target?.fresh;
  const absorbedLine = data.merges.find((m) => m.absorbed_id === id);
  return (
    <Card title={t.title} id="console-merge">
      {(error || exportsPost.message) && <p role={error ? "alert" : "status"}>{error || exportsPost.message}</p>}
      {message && <p role="status">{message}</p>}
      {data.merges.map((m) => (
        <p key={m.id}>{m.absorbed_id === id ? fill(t.mergedInto, { target: m.target, date: day(m.merged_at), agreed: day(m.agreed_on) }) : fill(t.mergedFrom, { absorbed: m.absorbed, date: day(m.merged_at), agreed: day(m.agreed_on) })}</p>
      ))}
      {!absorbedLine && data.mergeable && (
        <>
          <p className="muted">{t.intro}</p>
          {!data.canAct ? (
            <p className="muted">{t.ownersOnly}</p>
          ) : (
            <>
              <p className="actions">
                <label>
                  {t.into}
                  <select
                    className="select"
                    value={target}
                    onChange={(e) => {
                      setTarget(e.target.value);
                      setPreview(null);
                    }}
                  >
                    <option value="">{t.choose}</option>
                    {data.targets.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <Button type="button" variant="secondary" disabled={busy || !target} onClick={() => void look()}>
                  {t.preview}
                </Button>
              </p>
              {preview && (
                <>
                  <h3>{fill(t.moves, { target: preview.target })}</h3>
                  <ul className="plain-list">
                    <li>{fill(t.people, { n: preview.counts.newPeople })}</li>
                    <li>{fill(t.linked, { n: preview.counts.linked })}</li>
                    <li>{fill(t.duplicates, { n: preview.counts.duplicates })}</li>
                    <li>{fill(t.accounts, { n: preview.counts.accounts })}</li>
                  </ul>
                  <h3>{fill(t.stays, { absorbed: preview.absorbed })}</h3>
                  <p>{fill(t.history, { seasons: preview.counts.seasons, teams: preview.counts.teams, transactions: preview.counts.transactions, invoices: preview.counts.invoices })}</p>
                  <p className="muted small">{fill(t.notCarried, { presidency: preview.counts.presidency, coaches: preview.counts.teamCoaches })}</p>
                  {preview.warnings.includes("federation") && <p className="muted">{t.warnFederation}</p>}
                  {preview.warnings.includes("noPresidency") && <p className="muted">{t.warnNoPresidency}</p>}
                  <p>{t.exports}</p>
                  <p className="muted small">
                    {fill(t.exportOf, { club: preview.absorbed, state: state(preview.exports.absorbed) })}
                    <br />
                    {fill(t.exportOf, { club: preview.target, state: state(preview.exports.target) })}
                  </p>
                  <p className="actions">
                    {!ready && (
                      <Button type="button" variant="secondary" disabled={busy || exportsPost.busy} onClick={() => void prepare()}>
                        {t.prepare}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="danger"
                      disabled={busy || !ready}
                      onClick={() => {
                        setAgreed(false);
                        setAgreedOn("");
                        setReason("");
                        setName("");
                        setOpen(true);
                      }}
                    >
                      {t.merge}
                    </Button>
                  </p>
                </>
              )}
            </>
          )}
        </>
      )}
      {open && preview && (
        <Modal title={t.merge} close={() => setOpen(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              void postFor({ action: "merge", absorbedId: id, targetId: target, reason, confirmName: name, agreedOn, expectedPeople: preview.counts.people }, t.merged).then((ok) => {
                if (ok) {
                  setOpen(false);
                  setPreview(null);
                }
              });
            }}
          >
            <p>{t.confirm}</p>
            <label className="check">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
              {t.agreed}
            </label>
            <label>
              {t.agreedOn}
              <input type="date" value={agreedOn} onChange={(e) => setAgreedOn(e.target.value)} required />
            </label>
            <label>
              {t.reason}
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={400} required />
            </label>
            <label>
              {fill(t.typeName, { name: data.name })}
              <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
            </label>
            <p className="actions">
              <Button variant="danger" disabled={busy || !agreed || !agreedOn || reason.trim().length < 5 || name.trim().toLocaleLowerCase("fr") !== data.name.trim().toLocaleLowerCase("fr")}>
                {t.merge}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                {t.close}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </Card>
  );
}
