"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { archiveView } from "@/domains/console/archive";
import { formatBytes as bytes } from "@/domains/storage/summary";
import { Modal } from "../modal";
import { errors } from "../access-copy";
import { Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { archiveCopy } from "./archive-copy";

type View = Awaited<ReturnType<typeof archiveView>>;
const url = "/api/console/archive";

/**
 * Hub, step 10: the archive card of a club's page. Export first, then the
 * archive (reason, name typed again), then cancel or, after 90 days, erase.
 */
export function ArchiveCard({ locale, id, day, onChanged }: { locale: Locale; id: string; day: (iso: string) => string; onChanged: () => Promise<void> }) {
  const t = archiveCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<View>(`${url}?organizationId=${id}`, failure);
  const both = useCallback(async () => {
    await reload();
    await onChanged();
  }, [reload, onChanged]);
  const { busy, message, post } = usePost(url, both, setError, failure);
  const [open, setOpen] = useState<"archive" | "cancel" | "erase" | null>(null);
  const [reason, setReason] = useState("");
  const [name, setName] = useState("");
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const a = data.archive,
    running = a && !a.cancelled_at && !a.erased_at ? a : null,
    x = data.export;
  const fresh = data.exportFresh;
  const show = (k: "archive" | "cancel" | "erase") => {
    setReason("");
    setName("");
    setOpen(k);
  };
  const done = (ok: boolean) => ok && setOpen(null);
  return (
    <Card title={t.title} id="console-archive">
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {a?.erased_at ? (
        <p>{fill(t.erasedLine, { date: day(a.erased_at) })}</p>
      ) : running ? (
        <>
          <p>{fill(t.running, { date: day(running.archived_at), name: running.archived_by, until: day(running.until), reason: running.reason })}</p>
          {data.erasable && <p className="muted">{t.due}</p>}
          {data.canAct && (
            <p className="actions">
              {!data.merged && (
                <Button type="button" variant="secondary" disabled={busy} onClick={() => show("cancel")}>
                  {t.cancel}
                </Button>
              )}
              {data.erasable && (
                <Button type="button" variant="danger" disabled={busy} onClick={() => show("erase")}>
                  {t.erase}
                </Button>
              )}
            </p>
          )}
        </>
      ) : data.kind !== "club" ? (
        <p className="muted">{t.notClub}</p>
      ) : data.demo ? (
        <p className="muted">{t.demo}</p>
      ) : (
        <>
          <p className="muted">{t.intro}</p>
          {a?.cancelled_at && <p className="muted small">{fill(t.cancelledLine, { date: day(a.cancelled_at), reason: a.cancel_reason })}</p>}
          {!data.canAct ? (
            <p className="muted">{t.ownersOnly}</p>
          ) : (
            <>
              <p>
                {!x
                  ? t.exportNone
                  : x.status === "pending"
                    ? t.exportPending
                    : x.status === "failed"
                      ? t.exportFailed
                      : fresh
                        ? fill(t.exportReady, { date: day(x.ready_at!), size: bytes(x.size_bytes ?? 0, locale) })
                        : t.exportOld}
              </p>
              <p className="actions">
                {!fresh && x?.status !== "pending" && (
                  <Button type="button" variant="secondary" disabled={busy} onClick={() => void post({ action: "prepareExport", organizationId: id }, t.prepared)}>
                    {t.prepare}
                  </Button>
                )}
                <Button type="button" variant="danger" disabled={busy || !fresh} onClick={() => show("archive")}>
                  {t.archive}
                </Button>
              </p>
            </>
          )}
        </>
      )}
      {open && (
        <Modal title={open === "archive" ? t.archive : open === "cancel" ? t.cancel : t.erase} close={() => setOpen(null)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              if (open === "archive") void post({ action: "archive", organizationId: id, reason, confirmName: name }, t.archived).then(done);
              else if (open === "cancel") void post({ action: "cancel", id: running!.id, reason }, t.cancelled).then(done);
              else void post({ action: "erase", id: running!.id, confirmName: name }, t.erased).then(done);
            }}
          >
            {open !== "cancel" && <p>{open === "archive" ? t.archiveConfirm : t.eraseConfirm}</p>}
            {open !== "erase" && (
              <label>
                {open === "archive" ? t.reason : t.cancelReason}
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} minLength={5} maxLength={open === "archive" ? 400 : 500} required aria-describedby={open === "archive" ? "archive-reason-help" : undefined} />
                {open === "archive" && (
                  <span id="archive-reason-help" className="muted small">
                    {t.reasonHelp}
                  </span>
                )}
              </label>
            )}
            {open !== "cancel" && (
              <label>
                {fill(t.typeName, { name: data.name })}
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" required />
              </label>
            )}
            <p className="actions">
              <Button variant={open === "cancel" ? "primary" : "danger"} disabled={busy || (open !== "erase" && reason.trim().length < 5) || (open !== "cancel" && name.trim().toLocaleLowerCase("fr") !== data.name.trim().toLocaleLowerCase("fr"))}>
                {open === "archive" ? t.archive : open === "cancel" ? t.cancel : t.erase}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(null)}>
                {t.close}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </Card>
  );
}
