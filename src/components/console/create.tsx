"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import type { consoleCreateOptions } from "@/domains/console/service";
import { errors } from "../access-copy";
import { Button, Card } from "../ui";
import { useData, usePost } from "../use-api";
import { createCopy } from "./create-copy";

type Options = Awaited<ReturnType<typeof consoleCreateOptions>>;

/**
 * Hub, step 2 (06/12/2026): « Créer une organisation », at its own address.
 * One form: the kind, the identity, for a club the federation it asks to
 * join, and the first president who receives the link. Done, the hub opens
 * the new organisation's page, where the invitation is followed.
 */
export function CreateOrganizationView({ locale }: { locale: Locale }) {
  const k = createCopy[locale];
  const router = useRouter();
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<Options>(
    "/api/console?view=create",
    failure,
  );
  const { busy, message, postFor } = usePost(
    "/api/console",
    reload,
    setError,
    failure,
  );
  const [kind, setKind] = useState<"club" | "federation">("club");
  if (!data) return error ? <p role="alert">{error}</p> : null;
  if (!data.canWrite) return <p className="muted">{k.readonly}</p>;
  const countryName = (c: Options["countries"][number]) =>
    locale === "nl" ? c.name_nl : locale === "en" ? c.name_en : c.name_fr;
  return (
    <Card title={k.create} subtitle={k.intro}>
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <form
        className="stack-form"
        data-tour="hub-create"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            s = (n: string) => String(f.get(n) ?? "").trim();
          void postFor(
            {
              action: "createOrganization",
              kind,
              name: s("name"),
              countryCode: s("country"),
              city: s("city"),
              contactEmail: s("contactEmail"),
              federationId:
                kind === "club" && s("federation") ? s("federation") : null,
              president: {
                firstName: s("firstName"),
                lastName: s("lastName"),
                email: s("email"),
              },
            },
            k.created,
          ).then((v) => {
            if (v?.id) router.push(`/${locale}/console/organizations/${v.id}`);
          });
        }}
      >
        <fieldset className="choice-group">
          <legend>{k.kind}</legend>
          {(["club", "federation"] as const).map((x) => (
            <label key={x}>
              <input
                type="radio"
                name="kind"
                value={x}
                checked={kind === x}
                onChange={() => setKind(x)}
              />{" "}
              {x === "club" ? k.club : k.federation}
            </label>
          ))}
        </fieldset>
        <label>
          {k.name}
          <input
            name="name"
            required
            minLength={2}
            maxLength={120}
            autoComplete="organization"
          />
        </label>
        <label>
          {k.country}
          <select
            name="country"
            required
            defaultValue={data.countries[0]?.code ?? "BE"}
          >
            {data.countries.map((c) => (
              <option key={c.code} value={c.code}>
                {countryName(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {k.city}
          <input name="city" maxLength={80} />
        </label>
        <label>
          {k.contactEmail}
          <input name="contactEmail" type="email" maxLength={254} />
        </label>
        {kind === "club" && (
          <label>
            {k.affiliation}
            <select
              name="federation"
              defaultValue=""
              aria-describedby="hub-affiliation-help"
            >
              <option value="">{k.noFederation}</option>
              {data.federations.map((f) => (
                <option key={f.id} value={f.id}>
                  {`${f.name} (${f.country})`}
                </option>
              ))}
            </select>
            <span id="hub-affiliation-help" className="muted small">
              {k.affiliationHelp}
            </span>
          </label>
        )}
        <fieldset className="choice-group">
          <legend>{k.president}</legend>
          <label>
            {k.firstName}
            <input
              name="firstName"
              required
              maxLength={60}
              autoComplete="off"
            />
          </label>
          <label>
            {k.lastName}
            <input name="lastName" required maxLength={60} autoComplete="off" />
          </label>
          <label>
            {k.email}
            <input
              name="email"
              type="email"
              required
              maxLength={254}
              autoComplete="off"
            />
          </label>
        </fieldset>
        <p className="actions">
          <Button type="submit" disabled={busy}>
            {k.submit}
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(`/${locale}/console/organizations`)}
          >
            {k.cancel}
          </Button>
        </p>
      </form>
    </Card>
  );
}
