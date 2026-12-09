"use client";
import { useCallback, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { consoleOrganizationSport, consoleSports } from "@/domains/console/sports";
import { sportName } from "@/domains/sports/catalogue";
import { errors } from "../access-copy";
import { Modal } from "../modal";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { fill } from "./shared";
import { sportsCopy } from "./sports-copy";

type Catalogue = Awaited<ReturnType<typeof consoleSports>>;
type OrgSport = Awaited<ReturnType<typeof consoleOrganizationSport>>;

/** Multi-sport, step 7: « Pays et sports », the catalogue as the code has it, with the clubs of each sport. */
export function SportsCatalogueCard({ locale }: { locale: Locale }) {
  const t = sportsCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error } = useData<Catalogue>(`/api/console/sports?locale=${locale}`, failure);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  return (
    <Card title={t.catalogue}>
      <p className="muted small">{t.catalogueIntro}</p>
      {data.unknown.length > 0 && <p role="alert">{fill(t.unknown, { codes: data.unknown.map((u) => u.code).join(", ") })}</p>}
      <div className="table-scroll" tabIndex={0}>
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">{t.columns.sport}</th>
              <th scope="col">{t.columns.body}</th>
              <th scope="col">{t.columns.classification}</th>
              <th scope="col" className="num">{t.columns.field}</th>
              <th scope="col">{t.columns.periods}</th>
              <th scope="col">{t.columns.speed}</th>
              <th scope="col">{t.columns.countries}</th>
              <th scope="col">{t.columns.options}</th>
              <th scope="col" className="num">{t.columns.clubs}</th>
              <th scope="col" className="num">{t.columns.federations}</th>
            </tr>
          </thead>
          <tbody>
            {data.sports.map((s) => (
              <tr key={s.code}>
                <th scope="row">
                  {s.name} <Badge tone={s.open ? "success" : "warning"}>{s.open ? t.open : t.preparing}</Badge>
                </th>
                <td>{s.governingBody}</td>
                <td>
                  {t.families[s.classification] ?? s.classification} : {s.classes}
                </td>
                <td className="num">{s.playersOnField}</td>
                <td>{s.periods} min</td>
                <td>{s.speedLimitKmh === null ? t.noLimit : `${s.speedLimitKmh} km/h`}</td>
                <td>{s.countries ? s.countries.join(", ") : t.everywhere}</td>
                <td>{s.doubtOptions.length ? s.doubtOptions.join(", ") : t.none}</td>
                <td className="num">{s.clubs}</td>
                <td className="num">{s.federations}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/**
 * Multi-sport, step 7: the sport on an organisation's page, and the change of
 * sport after something was played (§5.1 bis), with a reason in the journal.
 */
export function OrganizationSportCard({ locale, id, onChanged }: { locale: Locale; id: string; onChanged?: () => Promise<void> }) {
  const t = sportsCopy[locale];
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<OrgSport>(`/api/console/sports?organization=${id}`, failure);
  const { post, busy, message } = usePost(
    "/api/console/sports",
    async () => {
      await reload();
      await onChanged?.();
    },
    setError,
    failure,
  );
  const [open, setOpen] = useState(false);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const others = data.choices.filter((s) => s !== data.sport);
  return (
    <Card title={t.orgSport}>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <p>{fill(t.orgSportIs, { sport: sportName(data.sport, locale) })}</p>
      {data.fromFederation ? (
        <p className="muted small">{t.fromFederation}</p>
      ) : (
        data.canChange &&
        others.length > 0 && (
          <p className="actions">
            <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
              {t.change}
            </Button>
          </p>
        )
      )}
      {open && (
        <Modal title={t.change} close={() => setOpen(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void post({ action: "changeSport", organizationId: id, sport: f.get("sport"), reason: String(f.get("reason") ?? "").trim() }, t.changed).then((ok) => ok && setOpen(false));
            }}
          >
            <p className="muted small">{t.changeIntro}</p>
            {data.clubs > 0 && <p>{fill(t.federationClubs, { n: data.clubs })}</p>}
            <label>
              {t.newSport}
              <select name="sport" required>
                {others.map((s) => (
                  <option key={s} value={s}>
                    {sportName(s, locale)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t.reason}
              <textarea name="reason" required minLength={5} maxLength={500} rows={3} />
            </label>
            <div className="console-row-actions">
              <Button type="submit" disabled={busy}>
                {t.confirm}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
                {t.cancel}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </Card>
  );
}
