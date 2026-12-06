"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import type { PresidencyInvitation } from "@/domains/console/organizations";
import { Modal } from "../modal";
import { Badge, Button, Card } from "../ui";
import { createCopy } from "./create-copy";
import { fill } from "./shared";

const tone = {
  pending: "warning",
  expired: "danger",
  revoked: "neutral",
  accepted: "success",
} as const;

/**
 * Hub, step 2 (06/12/2026): on an organisation's page, its presidency
 * invitations. The hub resends or cancels its own; it invites a first
 * president only while the organisation has none (the server says so).
 */
export function PresidencyCard({
  locale,
  organizationId,
  invitations,
  canWrite,
  canInvite,
  busy,
  post,
  day,
}: {
  locale: Locale;
  organizationId: string;
  invitations: PresidencyInvitation[];
  canWrite: boolean;
  canInvite: boolean;
  busy: boolean;
  post: (body: Record<string, unknown>, done: string) => Promise<boolean>;
  day: (iso: string) => string;
}) {
  const k = createCopy[locale];
  const [inviting, setInviting] = useState(false);
  return (
    <Card
      title={k.invitations}
      id="console-presidency"
      actions={
        canInvite ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => setInviting(true)}
          >
            {k.invite}
          </Button>
        ) : undefined
      }
    >
      {invitations.length ? (
        <ul className="plain-list">
          {invitations.map((i) => (
            <li key={i.id} className="console-plan">
              <span>
                <Badge tone={tone[i.state]}>{k.states[i.state]}</Badge>{" "}
                {i.email
                  ? fill(k.invitationLine, {
                      email: i.email,
                      day: day(i.created_at),
                    })
                  : fill(k.invitationNoEmail, { day: day(i.created_at) })}
                {!i.by_platform && (
                  <span className="muted small"> · {k.byFederation}</span>
                )}
              </span>
              {canWrite &&
                i.by_platform &&
                (i.state === "pending" || i.state === "expired") && (
                  <span className="actions">
                    {canInvite && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void post(
                            { action: "resendInvitation", id: i.id },
                            k.resent,
                          )
                        }
                      >
                        {k.resend}
                      </Button>
                    )}
                    {i.state === "pending" && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          void post(
                            { action: "cancelInvitation", id: i.id },
                            k.cancelled,
                          )
                        }
                      >
                        {k.cancelInvitation}
                      </Button>
                    )}
                  </span>
                )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{k.noPresident}</p>
      )}
      {inviting && (
        <Modal title={k.invite} close={() => setInviting(false)}>
          <form
            className="stack-form"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget),
                s = (n: string) => String(f.get(n) ?? "").trim();
              void post(
                {
                  action: "invitePresident",
                  organizationId,
                  firstName: s("firstName"),
                  lastName: s("lastName"),
                  email: s("email"),
                },
                k.invited,
              ).then((ok) => ok && setInviting(false));
            }}
          >
            <p>{k.inviteIntro}</p>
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
              <input
                name="lastName"
                required
                maxLength={60}
                autoComplete="off"
              />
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
            <p className="actions">
              <Button disabled={busy}>{k.invite}</Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setInviting(false)}
              >
                {k.cancel}
              </Button>
            </p>
          </form>
        </Modal>
      )}
    </Card>
  );
}
