"use client";
import { type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import type { accountsView } from "@/domains/accounts/service";
import { financeCopy } from "./finance-copy";
import { pcmnCopy } from "./pcmn-copy";
import { Badge, Button, Card } from "./ui";
import { Icon } from "./icons";

type View = Awaited<ReturnType<typeof accountsView>>;
type Row = View["pcmn"][number];
const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (m, k: string) => (k in v ? v[k] : m));

/**
 * Finances aux normes ASBL, étape 4 : l'export en partie double pour le
 * comptable, et la correspondance catégorie → compte du PCMN. La
 * correspondance est repliée : on vient pour télécharger, on ne la règle
 * qu'une fois, avec le comptable.
 */
export function PcmnExport({
  locale,
  data,
  busy,
  send,
}: {
  locale: Locale;
  data: View;
  busy: boolean;
  send: (body: Record<string, unknown>, done: string) => Promise<boolean>;
}) {
  const t = pcmnCopy[locale];
  const f = financeCopy[locale];
  const label = (key: string) => {
    const [kind, name] = key.split(":");
    return kind === "treasury"
      ? t.treasuries[name as keyof Copy["treasuries"]]
      : (f.categories[name] ?? name);
  };
  const groups: [string, Row[]][] = [
    [t.income, data.pcmn.filter((r) => r.key.startsWith("in:"))],
    [t.expenses, data.pcmn.filter((r) => r.key.startsWith("out:"))],
    [t.treasury, data.pcmn.filter((r) => r.key.startsWith("treasury:"))],
  ];
  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    // Seuls les comptes changés partent : un enregistrement par clé, dans l'ordre de l'écran.
    const changed = data.pcmn.filter(
      (r) => String(d.get(r.key) ?? "").trim() !== r.account,
    );
    void (async () => {
      for (const r of changed) {
        const value = String(d.get(r.key) ?? "").trim();
        if (
          !(await send(
            { action: "pcmn", key: r.key, account: value || null },
            t.saved,
          ))
        )
          return;
      }
    })();
  };
  const base = `/api/accounts/journal?year=${data.year.from}&locale=${locale}`;
  return (
    <Card
      title={t.title}
      subtitle={t.intro}
      id="accounts-pcmn"
      icon="download"
      className="no-print"
    >
      <p className="accounts-steps">
        <a className="button secondary" href={`${base}&format=csv`} download>
          <Icon name="download" size={16} /> {t.csv}
        </a>
        <a className="button secondary" href={`${base}&format=xlsx`} download>
          <Icon name="download" size={16} /> {t.xlsx}
        </a>
      </p>
      <p className="muted small">{t.help}</p>
      <details>
        <summary>{t.mapping}</summary>
        <p className="muted small">{t.mappingHelp}</p>
        <form onSubmit={save}>
          {groups.map(([title, rows]) => (
            <div className="table-scroll" key={title}>
              <table className="compact-table">
                <caption>{title}</caption>
                <thead>
                  <tr>
                    <th scope="col">{title}</th>
                    <th scope="col">{t.account}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.key}>
                      <th scope="row">
                        {label(r.key)}{" "}
                        {r.custom && <Badge tone="info">{t.custom}</Badge>}
                      </th>
                      <td>
                        {data.can.manage ? (
                          <input
                            name={r.key}
                            defaultValue={r.account}
                            inputMode="numeric"
                            pattern="[0-9]{3,10}"
                            maxLength={10}
                            aria-label={`${t.account} · ${label(r.key)}`}
                            aria-describedby={`pcmn-${r.key.replace(":", "-")}`}
                          />
                        ) : (
                          r.account
                        )}{" "}
                        <span
                          id={`pcmn-${r.key.replace(":", "-")}`}
                          className="muted small"
                        >
                          {fill(t.proposed, { account: r.proposed })}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          {data.can.manage && (
            <Button disabled={busy} icon="check">
              {t.save}
            </Button>
          )}
        </form>
      </details>
    </Card>
  );
}
type Copy = (typeof pcmnCopy)["fr"];
