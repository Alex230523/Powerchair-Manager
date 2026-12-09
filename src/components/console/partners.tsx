"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { Partner, partnersView } from "@/domains/console/contacts";
import { partnerPeriods } from "@/domains/console/contacts-shared";
import { formatCents } from "@/domains/dashboard/summary";
import { brusselsDay } from "@/lib/today";
import { externalHref } from "@/lib/html";
import { Modal } from "../modal";
import { errors } from "../access-copy";
import { Badge, Button } from "../ui";
import { useData, usePost } from "../use-api";
import { contactsCopy } from "./contacts-copy";
import { fill } from "./shared";

type Partners = Awaited<ReturnType<typeof partnersView>>;

/**
 * Hub, step 3 (06/12/2026): the platform's providers. The notice before a
 * renewal arrives in « À faire aujourd'hui » on its day (contract end minus
 * the notice); those who touch the data are the GDPR processors.
 */
export function PartnersView({ locale, day }: { locale: Locale; day: (iso: string) => string }) {
  const k = contactsCopy[locale],
    p = k.partners;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Partners>("/api/console/partners", failure);
  const { busy, message, post } = usePost("/api/console/partners", reload, setError, failure);
  const [editing, setEditing] = useState<Partner | "new" | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const today = brusselsDay();
  const e = editing && editing !== "new" ? editing : null;
  return (
    <div className="stack">
      <p className="muted">{p.intro}</p>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {data.canEdit ? (
        <p className="actions">
          <Button type="button" onClick={() => setEditing("new")}>
            {p.add}
          </Button>
        </p>
      ) : (
        <p className="muted small">{p.readonly}</p>
      )}
      {data.partners.length ? (
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{p.name}</th>
                <th scope="col">{p.service}</th>
                <th scope="col">{p.cost}</th>
                <th scope="col">{p.until}</th>
                <th scope="col">{p.touchesData}</th>
                {data.canEdit && <th scope="col"><span className="sr-only">{k.edit}</span></th>}
              </tr>
            </thead>
            <tbody>
              {data.partners.map((x) => (
                <tr key={x.id}>
                  <th scope="row">
                    {externalHref(x.website) ? (
                      <a href={externalHref(x.website)} rel="noreferrer noopener" target="_blank">
                        {x.name}
                      </a>
                    ) : (
                      x.name
                    )}
                    {x.ended_on && (
                      <>
                        {" "}
                        <Badge tone="neutral">{fill(p.ended, { day: day(x.ended_on) })}</Badge>
                      </>
                    )}
                  </th>
                  <td>{x.service}</td>
                  <td>{x.cost_cents != null ? `${formatCents(x.cost_cents, locale)} · ${p.periods[x.period]}` : p.periods[x.period]}</td>
                  <td>
                    {x.contract_until ? day(x.contract_until) : ""}
                    {x.notice_on && !x.ended_on && (
                      <>
                        {" "}
                        <Badge tone={x.notice_on <= today ? "danger" : "neutral"}>{x.notice_on <= today ? p.noticeLate : fill(p.noticeOn, { day: day(x.notice_on) })}</Badge>
                      </>
                    )}
                  </td>
                  <td>
                    {x.touches_data ? <Badge tone="warning">{p.yes}</Badge> : p.no}
                    {x.data_note && <span className="muted small"> · {x.data_note}</span>}
                  </td>
                  {data.canEdit && (
                    <td>
                      <span className="actions">
                        <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(x)}>
                          {k.edit}
                          <span className="sr-only"> : {x.name}</span>
                        </Button>
                        <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void post(x.ended_on ? { action: "reopen", id: x.id } : { action: "end", id: x.id, endedOn: today }, p.saved)}>
                          {x.ended_on ? p.reopen : p.end}
                          <span className="sr-only"> : {x.name}</span>
                        </Button>
                      </span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">{p.none}</p>
      )}
      {editing && (
        <Modal title={e ? `${k.edit} : ${e.name}` : p.add} close={() => setEditing(null)}>
          <form
            className="stack-form"
            onSubmit={(ev) => {
              ev.preventDefault();
              const d = new FormData(ev.currentTarget),
                s = (n: string) => String(d.get(n) ?? "").trim(),
                cost = s("cost").replace(",", ".");
              void post(
                {
                  action: "save",
                  id: e?.id ?? null,
                  name: s("name"),
                  service: s("service"),
                  costCents: cost ? Math.round(Number(cost) * 100) : null,
                  period: s("period"),
                  contractUntil: s("until"),
                  noticeDays: Number(s("notice")) || 0,
                  touchesData: d.get("touchesData") === "on",
                  dataNote: s("dataNote"),
                  website: s("website"),
                  note: s("note"),
                },
                p.saved,
              ).then((ok) => ok && setEditing(null));
            }}
          >
            <label>
              {p.name}
              <input name="name" required maxLength={120} defaultValue={e?.name ?? ""} />
            </label>
            <label>
              {p.service}
              <input name="service" maxLength={200} defaultValue={e?.service ?? ""} />
            </label>
            <label>
              {p.cost}
              <input name="cost" inputMode="decimal" pattern="[0-9]+([.,][0-9]{1,2})?" defaultValue={e?.cost_cents != null ? String(e.cost_cents / 100) : ""} />
            </label>
            <label>
              {p.period}
              <select name="period" defaultValue={e?.period ?? "free"}>
                {partnerPeriods.map((x) => (
                  <option key={x} value={x}>
                    {p.periods[x]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {p.until}
              <input name="until" type="date" defaultValue={e?.contract_until ?? ""} />
            </label>
            <label>
              {p.notice}
              <input name="notice" type="number" min={0} max={365} defaultValue={e?.notice_days ?? 30} />
            </label>
            <label className="check">
              <input type="checkbox" name="touchesData" defaultChecked={e?.touches_data ?? false} /> {p.touchesData}
            </label>
            <label>
              {p.dataNote}
              <input name="dataNote" maxLength={500} defaultValue={e?.data_note ?? ""} />
            </label>
            <label>
              {p.website}
              <input name="website" type="url" maxLength={200} defaultValue={e?.website ?? ""} />
            </label>
            <label>
              {p.note}
              <textarea name="note" rows={3} maxLength={2000} defaultValue={e?.note ?? ""} />
            </label>
            <p className="actions">
              <Button type="submit" disabled={busy}>
                {k.save}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setEditing(null)}>
                {k.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </div>
  );
}
