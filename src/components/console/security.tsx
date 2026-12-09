"use client";
import { useCallback, useMemo, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/locale";
import { qrMatrix, qrPath } from "@/lib/qr";
import type { hubGate, securityView } from "@/domains/console/second-factor";
import {
  allowedLevels,
  editable,
  hubPages,
  limitedRoles,
  type AccessLevel,
  type HubPage,
  type LimitedRole,
} from "@/domains/console/hub-access";
import { errors } from "../access-copy";
import { consoleCopy } from "../console-copy";
import { Badge, Button, Card, Field, describedBy } from "../ui";
import { useData, usePost } from "../use-api";
import { securityCopy } from "./security-copy";
import { fill, tag } from "./shared";

export type Gate = Awaited<ReturnType<typeof hubGate>>;
type View = Awaited<ReturnType<typeof securityView>>;
type Answer = {
  ok: boolean;
  reason?: "CODE_WRONG" | "CODE_USED" | "FACTOR_LOCKED";
  secret?: string;
  uri?: string;
  backupCodes?: string[];
  backupLeft?: number;
  error?: string;
};

async function send(body: Record<string, unknown>): Promise<Answer> {
  const r = await fetch("/api/console/security", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const v = (await r.json()) as Answer;
  return r.ok ? v : { ok: false, error: v.error };
}

function BackupCodes({
  locale,
  codes,
  onDone,
}: {
  locale: Locale;
  codes: string[];
  onDone?: () => void;
}) {
  const g = securityCopy[locale].gate;
  return (
    <div className="stack">
      <p>{g.savedIntro}</p>
      <ul className="backup-codes" aria-label={g.savedTitle}>
        {codes.map((c) => (
          <li key={c}>
            <code>{c}</code>
          </li>
        ))}
      </ul>
      <p className="actions">
        <Button
          type="button"
          variant="secondary"
          onClick={() => window.print()}
        >
          {g.print}
        </Button>
        {onDone && (
          <Button type="button" onClick={onDone}>
            {g.saved}
          </Button>
        )}
      </p>
    </div>
  );
}

/**
 * Hub, step 4 (07/12/2026): the door of the hub. The first time, the operator
 * scans the key and confirms one code, then keeps the backup codes; every new
 * session then asks one code. The menu of the hub stays hidden until then.
 */
export function HubGate({
  locale,
  gate,
  onOpen,
}: {
  locale: Locale;
  gate: Gate & { operator: true };
  onOpen: () => void;
}) {
  const g = securityCopy[locale].gate;
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(
    null,
  );
  const [showKey, setShowKey] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const [notice, setNotice] = useState("");
  const qr = useMemo(() => {
    const m = setup ? qrMatrix(setup.uri) : null;
    return m ? qrPath(m) : null;
  }, [setup]);
  const fail = useCallback(
    (a: Answer) =>
      setProblem(
        a.reason
          ? g.reasons[a.reason]
          : (errors[a.error ?? ""]?.[locale] ?? a.error ?? ""),
      ),
    [g, locale],
  );
  const start = async (restart = false) => {
    setBusy(true);
    setProblem("");
    const a = await send({ action: "start", restart });
    setBusy(false);
    if (a.ok && a.secret && a.uri) setSetup({ secret: a.secret, uri: a.uri });
    else fail(a);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setProblem("");
    const a = await send({
      action: gate.state === "setup" ? "confirm" : "verify",
      code,
    });
    setBusy(false);
    setCode("");
    if (!a.ok) return fail(a);
    if (a.backupCodes) return setCodes(a.backupCodes);
    if (typeof a.backupLeft === "number")
      setNotice(fill(g.backupLeft, { n: a.backupLeft }));
    onOpen();
  };
  if (codes)
    return (
      <Card title={g.savedTitle}>
        <BackupCodes locale={locale} codes={codes} onDone={onOpen} />
      </Card>
    );
  const locked =
    gate.lockedUntil && new Date(gate.lockedUntil) > new Date()
      ? new Intl.DateTimeFormat(tag(locale), {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: "Europe/Brussels",
        }).format(new Date(gate.lockedUntil))
      : null;
  const form = (
    <form className="stack" onSubmit={submit}>
      <Field
        id="hub-code"
        label={gate.state === "setup" ? g.step3 : g.code}
        help={gate.state === "setup" ? g.codeHint : g.backupHint}
        error={problem || undefined}
      >
        <input
          id="hub-code"
          name="code"
          inputMode={gate.state === "setup" ? "numeric" : "text"}
          autoComplete="one-time-code"
          maxLength={20}
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-describedby={describedBy("hub-code", true, problem)}
          aria-invalid={problem ? true : undefined}
        />
      </Field>
      <p className="actions">
        <Button type="submit" disabled={busy || !code.trim()}>
          {gate.state === "setup" ? g.confirm : g.open}
        </Button>
      </p>
    </form>
  );
  if (gate.state === "code")
    return (
      <Card title={g.codeTitle}>
        <p>{g.codeIntro}</p>
        {locked && <p role="alert">{fill(g.lockedUntil, { time: locked })}</p>}
        {notice && <p role="status">{notice}</p>}
        {form}
      </Card>
    );
  return (
    <Card title={g.setupTitle}>
      <div className="stack">
        <p>{g.setupIntro}</p>
        <ol className="stack">
          <li>{g.step1}</li>
          <li>
            {g.step2}
            {!setup && (
              <p className="actions">
                <Button type="button" disabled={busy} onClick={() => start()}>
                  {g.setupTitle}
                </Button>
              </p>
            )}
          </li>
        </ol>
        {setup && (
          <>
            {qr && (
              <svg
                className="hub-qr"
                viewBox={`0 0 ${qr.size} ${qr.size}`}
                role="img"
                aria-label={g.qrLabel}
                shapeRendering="crispEdges"
                width={200}
                height={200}
              >
                <rect width={qr.size} height={qr.size} fill="#fff" />
                <path d={qr.d} fill="#000" />
              </svg>
            )}
            {showKey ? (
              <p>
                {g.keyLabel} :{" "}
                <code className="hub-key">
                  {setup.secret.replace(/(.{4})/g, "$1 ").trim()}
                </code>
              </p>
            ) : (
              <p>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setShowKey(true)}
                >
                  {g.showKey}
                </Button>
              </p>
            )}
            {form}
            <p>
              <Button
                type="button"
                variant="ghost"
                disabled={busy}
                onClick={() => start(true)}
              >
                {g.restart}
              </Button>
            </p>
          </>
        )}
        {!setup && problem && <p role="alert">{problem}</p>}
      </div>
    </Card>
  );
}

/** « Droits et sécurité »: my backup codes, the operators' second factor (owner), the rights of each role. */
export function SecurityView({ locale }: { locale: Locale }) {
  const k = securityCopy[locale],
    t = consoleCopy[locale];
  const failure = useCallback(
    (code: string) => errors[code]?.[locale] ?? code,
    [locale],
  );
  const { data, error, setError, reload } = useData<View>(
    "/api/console/security",
    failure,
  );
  const { busy, message, post } = usePost(
    "/api/console/security",
    reload,
    setError,
    failure,
  );
  const [codes, setCodes] = useState<string[] | null>(null);
  if (!data) return error ? <p role="alert">{error}</p> : null;
  const newCodes = async () => {
    if (!window.confirm(k.page.newCodesConfirm)) return;
    const a = await send({ action: "backupCodes" });
    if (a.ok && a.backupCodes) {
      setCodes(a.backupCodes);
      await reload();
    } else setError(failure(a.error ?? ""));
  };
  return (
    <div className="stack">
      {error && <p role="alert">{error}</p>}
      <p role="status" className="sr-only">
        {message}
      </p>
      <Card title={k.page.mineTitle}>
        <p>{k.page.mineIntro}</p>
        <p>{fill(k.page.backupLeft, { n: data.backupLeft })}</p>
        {codes ? (
          <BackupCodes locale={locale} codes={codes} />
        ) : (
          <p className="actions">
            <Button type="button" variant="secondary" onClick={newCodes}>
              {k.page.newCodes}
            </Button>
          </p>
        )}
      </Card>
      {data.canEdit && (
        <Card title={k.page.operatorsTitle}>
          <p className="muted">{k.page.operatorsIntro}</p>
          <div className="table-scroll" tabIndex={0}>
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">{k.page.name}</th>
                  <th scope="col">{k.page.role}</th>
                  <th scope="col">{k.page.state}</th>
                  <th scope="col">
                    <span className="sr-only">{k.page.reset}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.operators.map((o) => (
                  <tr key={o.id}>
                    <th scope="row">{o.name}</th>
                    <td>{t.roles[o.role as keyof typeof t.roles] ?? o.role}</td>
                    <td>
                      {o.enrolled ? (
                        <Badge tone="success">{k.page.enrolled}</Badge>
                      ) : (
                        <Badge tone="warning">{k.page.notEnrolled}</Badge>
                      )}
                    </td>
                    <td>
                      {o.enrolled && o.id !== data.me && (
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            window.confirm(
                              fill(k.page.resetConfirm, { name: o.name }),
                            ) &&
                            post(
                              { action: "reset", userId: o.id },
                              k.page.resetDone,
                            )
                          }
                        >
                          {k.page.reset}
                          <span className="sr-only"> {o.name}</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <Card title={k.page.rightsTitle}>
        <p className="muted">{k.page.rightsIntro}</p>
        <p className="muted small">
          {data.canEdit ? k.page.ownerNote : k.page.rightsReadonly}
        </p>
        <div className="table-scroll" tabIndex={0}>
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{k.page.page}</th>
                {limitedRoles.map((r) => (
                  <th key={r} scope="col">
                    {k.roles[r]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hubPages.map((page) => (
                <tr key={page}>
                  <th scope="row">{k.pages[page]}</th>
                  {limitedRoles.map((role) => (
                    <td key={role}>
                      <RightCell
                        locale={locale}
                        page={page}
                        role={role}
                        level={data.rights[role][page]}
                        edit={data.canEdit && editable(page)}
                        busy={busy}
                        onChange={(level) =>
                          post(
                            { action: "rights", role, page, level },
                            k.page.saved,
                          )
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function RightCell({
  locale,
  page,
  role,
  level,
  edit,
  busy,
  onChange,
}: {
  locale: Locale;
  page: HubPage;
  role: LimitedRole;
  level: AccessLevel;
  edit: boolean;
  busy: boolean;
  onChange: (l: AccessLevel) => void;
}) {
  const k = securityCopy[locale];
  if (!edit) return <>{k.levels[level]}</>;
  return (
    <select
      className="select"
      aria-label={fill(k.page.changeFor, {
        role: k.roles[role],
        page: k.pages[page],
      })}
      value={level}
      disabled={busy}
      onChange={(e) => onChange(e.target.value as AccessLevel)}
    >
      {allowedLevels(page).map((l) => (
        <option key={l} value={l}>
          {k.levels[l]}
        </option>
      ))}
    </select>
  );
}
