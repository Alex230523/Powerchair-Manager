"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import { SportsCatalogueCard } from "./sports";
import type { consoleCountries } from "@/domains/console/service";
import { formatCents } from "@/domains/dashboard/summary";
import { Modal } from "../modal";
import { consoleCopy } from "../console-copy";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";

type Countries = Awaited<ReturnType<typeof consoleCountries>>;

/** Console, series E (06/11/2026): the countries, what lives in each, the owner's additions. */
export function CountriesView({ locale, when }: { locale: Locale; when: (iso: string) => string }) {
  const t = consoleCopy[locale],
    k = t.countries;
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Countries>("/api/console?view=countries", failure);
  const { busy, message, post } = usePost("/api/console", reload, setError, failure);
  const [editing, setEditing] = useState<Countries["countries"][number] | "new" | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const name = (c: Countries["countries"][number]) => (locale === "nl" ? c.name_nl : locale === "en" ? c.name_en : c.name_fr);
  const e = editing === "new" ? null : editing;
  return (
    <div className="stack">
      <p className="muted">{k.intro}</p>
      <p className="muted small">{k.eurOnly}</p>
      {!data.canEdit && <p className="muted small">{k.ownerOnly}</p>}
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <Card title={t.tabs.countries} actions={data.canEdit ? <Button type="button" icon="plus" size="sm" onClick={() => setEditing("new")}>{k.add}</Button> : undefined}>
        {data.countries.length ? (
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{k.columns.country}</th>
                  <th scope="col" className="num">{k.columns.federations}</th>
                  <th scope="col" className="num">{k.columns.clubs}</th>
                  <th scope="col" className="num">{k.columns.players}</th>
                  <th scope="col" className="num">{k.columns.policies}</th>
                  <th scope="col" className="num">{k.columns.mrr}</th>
                  <th scope="col" className="num">{k.columns.open}</th>
                  <th scope="col" className="num">{k.columns.late}</th>
                  <th scope="col">{k.columns.transfers}</th>
                  <th scope="col">{k.columns.lastActivity}</th>
                  {data.canEdit && <th scope="col"></th>}
                </tr>
              </thead>
              <tbody>
                {data.countries.map((c) => (
                  <tr key={c.code}>
                    <th scope="row">
                      {name(c)} <span className="muted small">({c.code} · {c.currency})</span>
                      {c.suspended > 0 && (
                        <>
                          {" "}
                          <Badge tone="warning">{fill(k.suspended, { n: c.suspended })}</Badge>
                        </>
                      )}
                    </th>
                    <td className="num">{c.federations}</td>
                    <td className="num">{c.clubs}</td>
                    <td className="num">{c.players}</td>
                    <td className="num">{c.policies}</td>
                    <td className="num">{formatCents(c.mrr, locale)}</td>
                    <td className="num">{formatCents(c.open, locale)}</td>
                    <td className="num">{c.late ? <Badge tone="danger">{formatCents(c.late, locale)}</Badge> : formatCents(0, locale)}</td>
                    <td>
                      {c.transfers_in} / {c.transfers_out}
                    </td>
                    <td>{c.last_activity ? when(c.last_activity) : "·"}</td>
                    {data.canEdit && (
                      <td>
                        <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(c)}>
                          {k.edit}
                          <span className="sr-only"> : {name(c)}</span>
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">{k.none}</p>
        )}
      </Card>
      {/* Multi-sport, step 7: the sports, and the countries where each one opens. */}
      <SportsCatalogueCard locale={locale} />
      {editing && (
        <Modal title={e ? k.edit : k.add} close={() => setEditing(null)}>
          <form
            className="stack-form"
            onSubmit={(ev) => {
              ev.preventDefault();
              const f = new FormData(ev.currentTarget);
              void post({ action: "country", code: f.get("code"), name_fr: f.get("name_fr"), name_nl: f.get("name_nl"), name_en: f.get("name_en"), currency: f.get("currency"), sort: Number(f.get("sort")) || 100 }, k.saved).then((ok) => {
                if (ok) setEditing(null);
              });
            }}
          >
            <label>
              {k.code}
              <input name="code" required pattern="[A-Za-z]{2}" maxLength={2} defaultValue={e?.code ?? ""} readOnly={!!e} />
            </label>
            <label>
              {k.nameFr}
              <input name="name_fr" required minLength={2} maxLength={80} defaultValue={e?.name_fr ?? ""} />
            </label>
            <label>
              {k.nameNl}
              <input name="name_nl" required minLength={2} maxLength={80} defaultValue={e?.name_nl ?? ""} />
            </label>
            <label>
              {k.nameEn}
              <input name="name_en" required minLength={2} maxLength={80} defaultValue={e?.name_en ?? ""} />
            </label>
            <label>
              {k.currency}
              <input name="currency" required pattern="[A-Za-z]{3}" maxLength={3} defaultValue={e?.currency ?? "EUR"} />
            </label>
            <label>
              {k.sort}
              <input name="sort" type="number" min={1} max={999} defaultValue={e?.sort ?? 100} />
            </label>
            <Button type="submit" disabled={busy}>
              {k.save}
            </Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
