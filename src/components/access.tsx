"use client";
import { DurationField, readDuration } from "./duration-field";
import { durationText } from "./duration-copy";
import { shellCopy } from "./app-shell";
import { clearOfflineData } from "@/lib/offline-queue";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth-client";
import { invitationHeader } from "@/domains/access/signup-header";
import {
  labels,
  roles,
  roleAllowed,
  type Role,
  type Permission,
} from "@/domains/access/policy";
import type { Locale } from "@/lib/locale";
import { accessCopy, errors, auditLabels } from "./access-copy";
import { Panel, Button } from "./ui";
import { InviteRoleRights } from "./staff-roles";
type Member = {
  id: string;
  user_id: string;
  name: string;
  role: Role;
  grants: string[];
  valid_from: string;
  valid_until: string | null;
  revoked_at: string | null;
  active: boolean;
};
type State = {
  profiles: {
    id: string;
    mandate_id: string;
    name: string;
    is_default: boolean;
  }[];
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
  };
  contexts: {
    id: string;
    role: Role;
    organization_id: string;
    name: string;
    kind: "club" | "federation";
  }[];
  selected?: {
    id: string;
    role: Role;
    organization_id: string;
    organization_name: string;
    kind: "club" | "federation";
  };
  permissions: Permission[];
  members: Member[];
  /** Hub (step 1): the account is a manager of the platform. */
  operator?: boolean;
  invitations: {
    id: string;
    email: string;
    role: Role;
    expires_at: string;
    accepted_at: string | null;
    revoked_at: string | null;
    disputed_at?: string | null;
    disputed_note?: string | null;
  }[];
  audit: { id: string; action: string; name: string; created_at: string }[];
  preferences: { locale: Locale; notifications_enabled: boolean };
  avatarVersion?: string | null;
};
export function Access({ locale }: { locale: Locale }) {
  const t = accessCopy[locale],
    st = shellCopy[locale];
  const [state, setState] = useState<State | null>(null),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [failure, setFailure] = useState(""),
    // 1: the workspace could not be read (network, server): « Réessayer » only then, inside the card.
    [unreachable, setUnreachable] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">(
    "login",
  );
  // Hub (09/12/2026): the login was opened from « Se connecter au hub » (?next=/fr/console).
  const [toHub, setToHub] = useState(false);
  const [invitationToken, setInvitationToken] = useState(""),
    [invitationLink, setInvitationLink] = useState(""),
    [resetToken, setResetToken] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/workspace", { cache: "no-store" });
      setUnreachable(false);
      if (response.status === 401) {
        setState(null);
        window.dispatchEvent(new Event("pfm-workspace"));
        return;
      }
      if (!response.ok) throw new Error("UNAVAILABLE");
      setState(await response.json());
      window.dispatchEvent(new Event("pfm-workspace"));
    } catch {
      setUnreachable(true);
    } finally {
      setLoading(false);
    }
  }, [t.unavailable]);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/workspace", { cache: "no-store" })
      .then(async (response) => {
        if (response.status === 401) return null;
        if (!response.ok) throw new Error("UNAVAILABLE");
        return response.json() as Promise<State>;
      })
      .then((data) => {
        if (!cancelled) setState(data);
      })
      .catch(() => {
        if (!cancelled) setUnreachable(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    Promise.resolve().then(() => {
      setToHub(/^\/(fr|nl|en)\/console$/.test(new URLSearchParams(window.location.search).get("next") ?? ""));
      const token = new URLSearchParams(window.location.hash.slice(1)).get(
        "invitation",
      );
      if (token) {
        setInvitationToken(token);
        history.replaceState(null, "", window.location.pathname);
      }
      const reset = new URLSearchParams(window.location.search).get("token");
      if (reset) {
        setResetToken(reset);
        setMode("reset");
        history.replaceState(null, "", window.location.pathname);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [t.unavailable]);
  async function task(fn: () => Promise<void>) {
    setBusy(true);
    setFailure("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      const code = e instanceof Error ? e.message : "UNAVAILABLE";
      setFailure(
        errors[code]?.[locale] ??
          (code === "UNAVAILABLE"
            ? t.unavailable
            : locale === "en"
              ? "Action refused. Check the details and try again."
              : locale === "fr"
                ? "Opération refusée. Vérifiez les informations et réessayez."
                : "Actie geweigerd. Controleer de gegevens en probeer opnieuw."),
      );
    } finally {
      setBusy(false);
    }
  }
  async function command(body: Record<string, unknown>) {
    const response = await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    await load();
    setMessage(t.saved);
    return data;
  }
  function submit(
    e: FormEvent<HTMLFormElement>,
    fn: (data: FormData) => Promise<void>,
  ) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    void task(() => fn(data));
  }
  async function authenticate(data: FormData) {
    const email = String(data.get("email") ?? ""),
      password = String(data.get("password") ?? "");
    if (mode === "forgot") {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `/${locale}/access`,
      });
      if (result.error) throw new Error(result.error.code);
      setMessage(t.mail);
      return;
    }
    if (mode === "reset") {
      const result = await authClient.resetPassword({
        newPassword: password,
        token: resetToken,
      });
      if (result.error) throw new Error(result.error.code);
      setMode("login");
      setResetToken("");
      setMessage(t.saved);
      return;
    }
    const result =
      mode === "signup"
        ? // Only with the invitation of that email address (wave 16, I1).
          await authClient.signUp.email(
            {
              email,
              password,
              name: String(data.get("name")),
              callbackURL: `/${locale}/access`,
            },
            { headers: { [invitationHeader]: invitationToken } },
          )
        : await authClient.signIn.email({ email, password });
    if (result.error) throw new Error(result.error.code);
    // Signed in: straight to the home page. A new account, or someone opening an
    // invitation link, stays here to join the club.
    if (mode === "login" && !invitationToken) {
      // A full load: the layout shows the menus of a signed-in person. A page that
      // sent the visitor here (?next=/fr/...) gets them back, inside this site only.
      const next = new URLSearchParams(window.location.search).get("next") ?? "";
      window.location.assign(/^\/(fr|nl|en)(\/[A-Za-z0-9_\-/]*)?$/.test(next) && !next.includes("//") ? next : `/${locale}`);
      return;
    }
    // With an invitation link: a full reload too, so the layout shows the signed-in
    // menus; the link (#invitation=…) is put back in the address and the card offers to accept.
    history.replaceState(null, "", `${window.location.pathname}#invitation=${invitationToken}`);
    window.location.reload();
  }
  async function confirm(id: string, body: Record<string, unknown>) {
    if (confirmation !== id) {
      setConfirmation(id);
      setMessage(t.confirm);
      return;
    }
    await command(body);
    setConfirmation("");
  }
  const secured = !!state;
  const roleText = (role: Role) => labels[role][locale];
  const grantLabels = {
    "equipment.manage":
      locale === "en"
        ? "Manage equipment and chairs"
        : locale === "fr"
          ? "Gérer le matériel et les fauteuils"
          : "Materiaal en rolstoelen beheren",
    "people.sensitive":
      locale === "en"
        ? "Explicit access to players' impairment and health information"
        : locale === "fr"
          ? "Habilitation explicite aux informations de handicap et de santé"
          : "Expliciete toegang tot beperkings- en gezondheidsgegevens",
    "dues.manage":
      locale === "en"
        ? "Manage dues"
        : locale === "fr"
          ? "Gérer les cotisations"
          : "Bijdragen beheren",
    "attendance.manage":
      locale === "en"
        ? "Manage invitations and attendance"
        : locale === "fr"
          ? "Gérer invitations et présences"
          : "Uitnodigingen en aanwezigheid beheren",
    "calendar.read":
      locale === "en"
        ? "Read the entire organisation calendar"
        : locale === "fr"
          ? "Lire tout le calendrier de l’organisation"
          : "De volledige organisatiekalender lezen",
    "calendar.manage":
      locale === "en"
        ? "Manage calendar and venues"
        : locale === "fr"
          ? "Gérer le calendrier et les lieux"
          : "Kalender en locaties beheren",
    "documents.read":
      locale === "en"
        ? "Read club documents"
        : locale === "fr"
          ? "Lire les documents du club"
          : "Clubdocumenten lezen",
    "documents.manage":
      locale === "en"
        ? "Manage and approve documents"
        : locale === "fr"
          ? "Gérer et valider les documents"
          : "Documenten beheren en goedkeuren",
    "documents.sensitive":
      locale === "en"
        ? "Explicit access to sensitive documents"
        : locale === "fr"
          ? "Habilitation explicite aux documents sensibles"
          : "Expliciete toegang tot gevoelige documenten",
    "registrations.manage":
      locale === "en"
        ? "Manage registrations"
        : locale === "fr"
          ? "Gérer les inscriptions"
          : "Inschrijvingen beheren",
    "notifications.manage":
      locale === "en"
        ? "Manage templates and deliveries"
        : locale === "fr"
          ? "Gérer les modèles et envois"
          : "Sjablonen en verzendingen beheren",
    "people.export":
      locale === "en"
        ? "Export directory"
        : locale === "fr"
          ? "Exporter le répertoire"
          : "Personenregister exporteren",
    "members.read": t.memberRead,
    "invitations.create": t.inviteCreate,
    "audit.read": t.auditRead,
    "people.read":
      locale === "en"
        ? "Read directory"
        : locale === "fr"
          ? "Consulter le répertoire"
          : "Personenregister bekijken",
    "people.manage":
      locale === "en"
        ? "Manage people and families"
        : locale === "fr"
          ? "Gérer les personnes et familles"
          : "Personen en families beheren",
    "teams.manage":
      locale === "en"
        ? "Manage teams and seasons"
        : locale === "fr"
          ? "Gérer les équipes et saisons"
          : "Teams en seizoenen beheren",
  };
  return (
    <>
      <main id="main" className="access">
        {state && (
          <>
            <h1>{t.title}</h1>
            <p className="intro">{t.intro}</p>
          </>
        )}
        <div aria-live="polite" role="status">
          {loading ? t.loading : message}
        </div>
        {failure && state && (
          <p role="alert" className="error-message">
            {failure}
          </p>
        )}
        {!loading && !state && (
          // Wave 16 (I1): a centred card; an account is created only with an invitation.
          <section className="access-card card" aria-labelledby="access-card-title">
            <div className="card-body">
              <h1 id="access-card-title">{t[mode]}</h1>
              {/* 1: what went wrong, inside the card, above the form. */}
              {unreachable && (
                <div role="alert" className="error-message access-error">
                  <p>{t.unreachable}</p>
                  <Button type="button" variant="secondary" onClick={() => void load()}>
                    {t.retry}
                  </Button>
                </div>
              )}
              {failure && (
                <p role="alert" className="error-message access-error">
                  {failure}
                </p>
              )}
              {mode === "signup" && <p className="muted">{t.invitedHint}</p>}
              {toHub && mode === "login" && <p className="muted">{t.hubNext}</p>}
              <form onSubmit={(e) => submit(e, authenticate)}>
                {mode === "signup" && (
                  <label>
                    {t.name}
                    <input name="name" required maxLength={120} autoComplete="name" />
                  </label>
                )}
                {mode !== "reset" && (
                  <label>
                    {t.email}
                    <input name="email" type="email" required autoComplete="email" maxLength={254} />
                  </label>
                )}
                {mode !== "forgot" && (
                  <label>
                    {t.password}
                    <input
                      name="password"
                      type="password"
                      required
                      minLength={mode === "login" ? 1 : 12}
                      maxLength={128}
                      autoComplete={mode === "login" ? "current-password" : "new-password"}
                    />
                  </label>
                )}
                <Button disabled={busy}>{t[mode]}</Button>
              </form>
              {/* 1: one logic for the links of every mode: centred under the button. */}
              <div className="actions access-links">
                {(invitationToken ? (["login", "signup", "forgot"] as const) : (["login", "forgot"] as const))
                  .filter((m) => m !== mode)
                  .map((m) => (
                    <button
                      type="button"
                      className="text-button"
                      key={m}
                      onClick={() => {
                        setMode(m);
                        setFailure("");
                      }}
                    >
                      {t[m]}
                    </button>
                  ))}
              </div>
              {!invitationToken && (
                <p className="access-join">
                  <Link href={`/${locale}/join`}>{t.noAccount}</Link>
                </p>
              )}
              {/* Hub (09/12/2026): the platform managers' door, the same form; once signed in, straight to the hub. */}
              {!invitationToken && mode === "login" && !toHub && (
                <p className="access-join">
                  {/* A full load, not a client transition: the form starts clean, already knowing where it leads. */}
                  <a href={`/${locale}/access?next=/${locale}/console`}>{t.hubEntry}</a>
                </p>
              )}
            </div>
          </section>
        )}
        {state && (
          <>
            {state.operator && (
              <p>
                <Link className="button" href={`/${locale}/console`}>
                  {t.hubOpen}
                </Link>
              </p>
            )}
            <p>
              <Link className="button secondary" href={`/${locale}/settings/notifications`}>
                {locale === "en"
                  ? "Notifications"
                  : locale === "fr"
                    ? "Notifications"
                    : "Meldingen"}
              </Link>
            </p>
            <div className="account-bar">
              <p>
                {state.user.name} · {state.user.email}
              </p>
              <Button
                disabled={busy}
                onClick={() =>
                  void task(async () => {
                    await authClient.signOut();
                    clearOfflineData();
                    setMode("login");
                    setInvitationLink("");
                    await load();
                  })
                }
              >
                {t.signout}
              </Button>
            </div>
            {state.selected?.kind === "club" && (
              <p>
                <Link className="button" href={`/${locale}/club`}>
                  {locale === "en"
                    ? "People, families and teams"
                    : locale === "fr"
                      ? "Personnes, familles et équipes"
                      : "Personen, families en teams"}
                </Link>
              </p>
            )}
            <Panel title={st.save}>
              <form
                onSubmit={(e) =>
                  submit(e, async (data) => {
                    await command({
                      action: "saveProfile",
                      mandateId: data.get("mandate"),
                      name: data.get("profileName"),
                      isDefault: data.has("default"),
                    });
                  })
                }
              >
                <label>
                  {t.choose}
                  <select
                    name="mandate"
                    required
                    defaultValue={state.selected?.id ?? ""}
                  >
                    <option value="" disabled>
                      {t.choose}
                    </option>
                    {state.contexts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {roleText(c.role)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {st.name}
                  <input
                    name="profileName"
                    minLength={2}
                    maxLength={80}
                    required
                    placeholder={st.nameExample}
                  />
                </label>
                <label className="check">
                  <input name="default" type="checkbox" />
                  {st.default}
                </label>
                <Button disabled={busy || !state.contexts.length}>
                  {t.save}
                </Button>
              </form>
              <ul>
                {state.profiles.map((p) => (
                  <li key={p.id}>
                    <strong>{p.name}</strong>
                    {p.is_default && ` · ${st.default}`}
                    {!state.contexts.some((c) => c.id === p.mandate_id) &&
                      ` · ${st.unavailable}`}{" "}
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={() =>
                        void task(async () => {
                          await command({ action: "deleteProfile", id: p.id });
                        })
                      }
                    >
                      {st.remove}
                    </button>
                  </li>
                ))}
              </ul>
              {!state.contexts.length && <p>{t.none}</p>}
            </Panel>
            <details className="panel">
              <summary>{t.accept}</summary>
              <form
                onSubmit={(e) =>
                  submit(e, async (data) => {
                    await command({
                      action: "accept",
                      token: data.get("token"),
                    });
                    setInvitationToken("");
                  })
                }
              >
                <label>
                  {t.token}
                  <input
                    name="token"
                    required
                    value={invitationToken}
                    onChange={(e) => setInvitationToken(e.target.value)}
                    autoComplete="off"
                    pattern="[a-f0-9]{64}"
                    maxLength={64}
                  />
                </label>
                <Button disabled={busy}>{t.accept}</Button>
              </form>
            </details>
            {secured &&
              state.selected &&
              state.permissions.includes("invitations.create") && (
                <Panel title={t.invite} id="access-invite">
                  <form
                    onSubmit={(e) =>
                      submit(e, async (data) => {
                        const result = await command({
                          action: "invite",
                          email: data.get("email"),
                          role: data.get("role"),
                          grants: data.getAll("grants"),
                          staffRoleIds: data.getAll("staffRoleIds").filter(Boolean),
                          ...(data.get("from")
                            ? {
                                validFrom: new Date(
                                  String(data.get("from")) + "T00:00:00Z",
                                ).toISOString(),
                              }
                            : {}),
                          validUntil: readDuration(data, "until"),
                        });
                        setInvitationLink(
                          `${window.location.origin}/${locale}/access#invitation=${result.token}`,
                        );
                      })
                    }
                  >
                    <label>
                      {t.email}
                      <input
                        name="email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="off"
                      />
                    </label>
                    <label>
                      {t.role}
                      <select
                        name="role"
                        defaultValue={
                          state.selected.kind === "club"
                            ? "player"
                            : "federation_worker"
                        }
                      >
                        {roles
                          .filter(
                            (role) =>
                              roleAllowed(role, state.selected!.kind) &&
                              (![
                                "club_president",
                                "federation_president",
                              ].includes(role) ||
                                state.permissions.includes("mandates.manage")),
                          )
                          .map((role) => (
                            <option key={role} value={role}>
                              {roleText(role)}
                            </option>
                          ))}
                      </select>
                    </label>
                    {/* 7: a staff role first, its rights prefilled. */}
                    <InviteRoleRights
                      locale={locale}
                      labels={Object.entries(grantLabels) as [string, string][]}
                      allowed={(value) => state.permissions.includes(value as Permission)}
                      club={state.selected.kind === "club"}
                      legend={t.grants}
                    />
                    <label>
                      {t.from}
                      <input name="from" type="date" />
                    </label>
                    <DurationField locale={locale} name="until" />
                    <Button disabled={busy}>{t.create}</Button>
                  </form>
                  {invitationLink && (
                    <label>
                      {t.link}
                      <textarea readOnly value={invitationLink} rows={3} />
                    </label>
                  )}
                </Panel>
              )}
            {secured && state.permissions.includes("members.read") && (
              <Panel title={t.members}>
                <ul className="records">
                  {state.members.map((m) => (
                    <li key={m.id}>
                      <strong>{m.name}</strong> · {roleText(m.role)}
                      <p className="muted">
                        {t.status} :{" "}
                        {!m.active || m.revoked_at
                          ? t.revoked
                          : m.valid_until &&
                              new Date(m.valid_until) <= new Date()
                            ? t.expired
                            : t.active}
                        {` · ${durationText(locale, m.valid_until)}`}
                      </p>
                      {state.permissions.includes("mandates.manage") && (
                        <div className="actions">
                          {!m.revoked_at && (
                            <>
                              <Button
                                disabled={busy}
                                onClick={() =>
                                  void task(() =>
                                    confirm("revoke" + m.id, {
                                      action: "revoke",
                                      id: m.id,
                                    }),
                                  )
                                }
                              >
                                {t.revoke}
                              </Button>
                              <Button
                                disabled={busy}
                                onClick={() =>
                                  void task(async () => {
                                    await command({
                                      action: "renew",
                                      id: m.id,
                                      validUntil: null,
                                    });
                                  })
                                }
                              >
                                {t.renew}
                              </Button>
                            </>
                          )}
                          <Button
                            disabled={busy}
                            onClick={() =>
                              void task(() =>
                                confirm("member" + m.user_id, {
                                  action: "membership",
                                  userId: m.user_id,
                                  active: !m.active,
                                }),
                              )
                            }
                          >
                            {m.active ? t.deactivate : t.activate}
                          </Button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                {!state.members.length && <p>{t.empty}</p>}
              </Panel>
            )}
            {secured && state.permissions.includes("invitations.create") && (
              <Panel title={t.invites}>
                <ul className="records">
                  {state.invitations.map((i) => (
                    <li key={i.id}>
                      {i.email} · {roleText(i.role)}
                      <p>
                        {i.accepted_at
                          ? t.used
                          : i.revoked_at
                            ? t.revoked
                            : i.disputed_at
                              ? t.disputed
                              : new Date(i.expires_at) < new Date()
                                ? t.expired
                                : t.pending}
                      </p>
                      {i.disputed_at && !i.revoked_at && i.disputed_note && <p className="muted">« {i.disputed_note} »</p>}
                      {!i.accepted_at && !i.revoked_at && (
                        <Button
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            void task(async () => {
                              await command({ action: "resendInvitation", id: i.id });
                            })
                          }
                        >
                          {t.resend}
                        </Button>
                      )}
                      {!i.accepted_at &&
                        !i.revoked_at &&
                        state.permissions.includes("mandates.manage") && (
                          <Button
                            disabled={busy}
                            onClick={() =>
                              void task(async () => {
                                await command({
                                  action: "cancelInvitation",
                                  id: i.id,
                                });
                              })
                            }
                          >
                            {t.cancel}
                          </Button>
                        )}
                    </li>
                  ))}
                </ul>
                {!state.invitations.length && <p>{t.empty}</p>}
              </Panel>
            )}
            {secured && state.permissions.includes("audit.read") && (
              <Panel title={t.audit}>
                <ul className="records">
                  {state.audit.map((a) => (
                    <li key={a.id}>
                      {a.name} ·{" "}
                      <span>{auditLabels[a.action]?.[locale] ?? a.action}</span>
                      <p className="muted">
                        {new Date(a.created_at).toLocaleString(locale)}
                      </p>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {state.selected && !state.permissions.includes("members.read") && (
              <p>{t.readonly}</p>
            )}
            {/* Photo, language and theme moved to Settings > My account (wave 15). */}
            <Panel title={t.accountMoved} id="access-account">
              <p className="muted">{t.accountMovedText}</p>
              <p>
                <Link className="button secondary" href={`/${locale}/settings/account`}>{t.accountMovedLink}</Link>
              </p>
            </Panel>
          </>
        )}
      </main>
    </>
  );
}
