"use client";
import { useCallback, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import type { contactCard } from "@/domains/console/contacts";
import { contactStatuses, disabilityTypes, dueTone } from "@/domains/console/contacts-shared";
import { brusselsDay } from "@/lib/today";
import { errors } from "../access-copy";
import { Badge, Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { contactsCopy } from "./contacts-copy";
import { ExchangesCard } from "./exchanges";

type Contact = Awaited<ReturnType<typeof contactCard>>;
type Card_ = Contact["card"];

/** The identity form of a prospect's or an other's card, new or edited. */
function ContactForm({ locale, initial, parentId, category, busy, onSubmit, onCancel }: { locale: Locale; initial: Partial<Card_> | null; parentId: string | null; category: "prospect" | "other"; busy: boolean; onSubmit: (body: Record<string, unknown>) => void; onCancel: () => void }) {
  const k = contactsCopy[locale],
    f = k.fields;
  const [kind, setKind] = useState<"organization" | "person">(initial?.kind ?? (parentId ? "person" : "organization"));
  return (
    <form
      className="stack-form"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget),
          s = (n: string) => String(d.get(n) ?? "").trim();
        onSubmit({
          category: s("category") || category,
          kind,
          parentId: kind === "person" ? parentId ?? initial?.parent_id ?? null : null,
          name: s("name"),
          orgType: s("orgType"),
          role: s("role"),
          sports: s("sports"),
          countryCode: s("countryCode").toUpperCase(),
          region: s("region"),
          disabilities: d.getAll("disabilities").map(String),
          website: s("website"),
          email: s("email"),
          phone: s("phone"),
          status: s("status"),
          nextAction: s("nextAction"),
          nextActionOn: s("nextActionOn"),
          legalBasis: s("legalBasis") || "legitimate_interest",
          contactOk: kind === "person" ? d.get("contactOk") === "on" : true,
          source: s("source"),
          toVerify: s("toVerify"),
          note: s("note"),
        });
      }}
    >
      {!parentId && (
        <>
          <label>
            {f.category}
            <select name="category" defaultValue={initial?.category === "other" ? "other" : category}>
              <option value="prospect">{k.categories.prospect}</option>
              <option value="other">{k.categories.other}</option>
            </select>
          </label>
          <fieldset className="choice-group">
            <legend>{f.kind}</legend>
            {(["organization", "person"] as const).map((x) => (
              <label key={x}>
                <input type="radio" name="kind" value={x} checked={kind === x} onChange={() => setKind(x)} /> {k.kinds[x]}
              </label>
            ))}
          </fieldset>
        </>
      )}
      <label>
        {f.name}
        <input name="name" required maxLength={160} defaultValue={initial?.name ?? ""} autoComplete="off" />
      </label>
      {kind === "organization" ? (
        <label>
          {f.orgType}
          <input name="orgType" maxLength={60} defaultValue={initial?.org_type ?? ""} />
        </label>
      ) : (
        <label>
          {f.role}
          <input name="role" maxLength={80} defaultValue={initial?.role ?? ""} />
        </label>
      )}
      <label>
        {f.sports}
        <input name="sports" maxLength={200} defaultValue={initial?.sports ?? ""} />
      </label>
      <label>
        {k.country}
        <input name="countryCode" maxLength={3} pattern="[A-Za-z]{2}|INT|int" defaultValue={initial?.country_code ?? ""} />
      </label>
      <label>
        {k.region}
        <input name="region" maxLength={80} defaultValue={initial?.region ?? ""} />
      </label>
      <fieldset className="choice-group">
        <legend>{k.disability}</legend>
        {disabilityTypes.map((x) => (
          <label key={x}>
            <input type="checkbox" name="disabilities" value={x} defaultChecked={initial?.disabilities?.includes(x)} /> {k.disabilities[x]}
          </label>
        ))}
      </fieldset>
      <label>
        {f.website}
        <input name="website" type="url" maxLength={200} defaultValue={initial?.website ?? ""} />
      </label>
      <label>
        {f.email}
        <input name="email" type="email" maxLength={254} defaultValue={initial?.email ?? ""} autoComplete="off" />
      </label>
      <label>
        {f.phone}
        <input name="phone" maxLength={40} defaultValue={initial?.phone ?? ""} autoComplete="off" />
      </label>
      <label>
        {k.status}
        <select name="status" defaultValue={initial?.status ?? "to_contact"}>
          {contactStatuses
            .filter((x) => x !== "client")
            .map((x) => (
              <option key={x} value={x}>
                {k.statuses[x]}
              </option>
            ))}
        </select>
      </label>
      <label>
        {f.nextAction}
        <input name="nextAction" maxLength={200} defaultValue={initial?.next_action ?? ""} />
      </label>
      <label>
        {f.nextActionOn}
        <input name="nextActionOn" type="date" defaultValue={initial?.next_action_on ?? ""} />
      </label>
      {kind === "person" && (
        <>
          <label>
            {f.legalBasis}
            <select name="legalBasis" defaultValue={initial?.legal_basis ?? "legitimate_interest"}>
              <option value="legitimate_interest">{f.legitimate}</option>
              <option value="consent">{f.consent}</option>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" name="contactOk" defaultChecked={initial?.contact_ok ?? true} /> {f.contactOk}
          </label>
        </>
      )}
      <label>
        {f.source}
        <input name="source" maxLength={200} defaultValue={initial?.source ?? ""} />
      </label>
      <label>
        {f.toVerify}
        <input name="toVerify" maxLength={200} defaultValue={initial?.to_verify ?? ""} />
      </label>
      <label>
        {f.note}
        <textarea name="note" rows={3} maxLength={2000} defaultValue={initial?.note ?? ""} />
      </label>
      <p className="actions">
        <Button type="submit" disabled={busy}>
          {k.save}
        </Button>
        <Button type="button" variant="secondary" onClick={onCancel}>
          {k.cancel}
        </Button>
      </p>
    </form>
  );
}

/** « Ajouter un contact » at /console/contacts/new (a person of a card when `parent` is given). */
export function NewContactView({ locale, category, parent }: { locale: Locale; category: "prospect" | "other"; parent: string | null }) {
  const k = contactsCopy[locale];
  const router = useRouter();
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const [error, setError] = useState("");
  const { busy, message, postFor } = usePost("/api/console/contacts", async () => undefined, setError, failure);
  const back = parent ? `/${locale}/console/contacts/${parent}` : `/${locale}/console/contacts?tab=${category === "other" ? "others" : "prospects"}`;
  return (
    <Card title={parent ? k.addPerson : k.add}>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <ContactForm
        locale={locale}
        initial={null}
        parentId={parent}
        category={category}
        busy={busy}
        onCancel={() => router.push(back)}
        onSubmit={(body) =>
          void postFor({ action: "create", ...body }, k.saved).then((v) => {
            if (v?.id) router.push(parent ? back : `/${locale}/console/contacts/${v.id}`);
          })
        }
      />
    </Card>
  );
}

/** A card of the book at /console/contacts/[id]. */
export function ContactView({ locale, id, day }: { locale: Locale; id: string; day: (iso: string) => string }) {
  const k = contactsCopy[locale],
    f = k.fields;
  const router = useRouter();
  const failure = useCallback((code: string) => errors[code]?.[locale] ?? code, [locale]);
  const { data, error, setError, reload } = useData<Contact>(`/api/console/contacts?id=${id}`, failure);
  const { busy, message, post, postFor } = usePost("/api/console/contacts", reload, setError, failure);
  const [editing, setEditing] = useState(false);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const c = data.card;
  const tone = dueTone(c.next_action_on, brusselsDay());
  const facts: [string, string][] = [
    [k.status, k.statuses[c.status as keyof typeof k.statuses] ?? c.status],
    [c.kind === "organization" ? f.orgType : f.role, c.kind === "organization" ? c.org_type : c.role],
    [f.sports, c.sports],
    [k.columns.place, [c.country_code, c.region].filter(Boolean).join(", ")],
    [k.disability, c.disabilities.map((x) => k.disabilities[x as keyof typeof k.disabilities] ?? x).join(", ")],
    [f.website, c.website],
    [f.email, c.email],
    [f.phone, c.phone],
    [f.source, c.source],
    [f.toVerify, c.to_verify],
    ...(c.kind === "person" ? ([[f.legalBasis, c.legal_basis === "consent" ? f.consent : f.legitimate], [f.contactOk, c.contact_ok ? "✓" : "✗"]] as [string, string][]) : []),
  ];
  return (
    <div className="stack">
      <p>
        <Link href={c.parent_id ? `/${locale}/console/contacts/${c.parent_id}` : `/${locale}/console/contacts?tab=${c.category === "other" ? "others" : c.category === "client" ? "clients" : "prospects"}`} className="text-button">
          ← {c.parent_name ?? k.title}
        </Link>
      </p>
      <div className="console-org-head">
        <h2>{c.name}</h2>
        <p className="muted">{[k.kinds[c.kind], c.category === "client" ? k.tabs.clients : k.categories[c.category]].join(" · ")}</p>
      </div>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      {c.stale && (
        <p className="notice" data-tone="warning">
          {k.eraseHint}
        </p>
      )}
      {editing ? (
        <Card title={k.edit}>
          <ContactForm
            locale={locale}
            initial={c}
            parentId={c.parent_id}
            category={c.category === "other" ? "other" : "prospect"}
            busy={busy}
            onCancel={() => setEditing(false)}
            onSubmit={(body) => void post({ action: "update", id, ...body, category: c.parent_id ? c.category : body.category }, k.saved).then((ok) => ok && setEditing(false))}
          />
        </Card>
      ) : (
        <Card
          title={k.kinds[c.kind]}
          actions={
            data.canWrite && c.category !== "client" ? (
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
                {k.edit}
              </Button>
            ) : undefined
          }
        >
          <dl className="console-facts">
            {facts
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
          {(c.next_action || c.next_action_on) && (
            <p>
              <strong>{f.nextAction}</strong> : {c.next_action} {c.next_action_on && <Badge tone={tone ?? "neutral"}>{day(c.next_action_on)}</Badge>}
            </p>
          )}
          {c.note && <p className="muted">{c.note}</p>}
          {c.organization_id && (
            <p className="actions">
              <Link className="button secondary" href={`/${locale}/console/organizations/${c.organization_id}`}>
                {k.clientOf}
              </Link>
            </p>
          )}
          {data.canWrite && (
            <p className="actions">
              {c.kind === "organization" && !c.organization_id && (
                <Link className="button" href={`/${locale}/console/organizations/new?from=${c.id}`} aria-describedby="became-client-hint">
                  {k.becameClient}
                </Link>
              )}
              {c.category !== "client" && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm(k.deleteConfirm)) return;
                    void postFor({ action: "delete", id }, k.deleted).then((v) => v && router.push(`/${locale}/console/contacts?tab=${c.category === "other" ? "others" : "prospects"}`));
                  }}
                >
                  {k.delete}
                </Button>
              )}
            </p>
          )}
          {data.canWrite && c.kind === "organization" && !c.organization_id && (
            <p id="became-client-hint" className="muted small">
              {k.becameClientHint}
            </p>
          )}
        </Card>
      )}
      {c.kind === "organization" && (
        <Card
          title={k.peopleTitle}
          actions={
            data.canWrite && c.category !== "client" ? (
              <Link className="button secondary" href={`/${locale}/console/contacts/new?parent=${c.id}&category=${c.category === "other" ? "other" : "prospect"}`}>
                {k.addPerson}
              </Link>
            ) : undefined
          }
        >
          {data.people.length ? (
            <ul className="plain-list">
              {data.people.map((x) => (
                <li key={x.id}>
                  <Link href={`/${locale}/console/contacts/${x.id}`} className="name-link">
                    {x.name}
                  </Link>
                  {[x.role, x.email, x.phone].filter(Boolean).map((v) => ` · ${v}`)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">{k.noPeople}</p>
          )}
        </Card>
      )}
      <ExchangesCard locale={locale} exchanges={data.exchanges} canWrite={data.canWrite} busy={busy} day={day} target={{ contactId: id }} post={post} />
    </div>
  );
}
