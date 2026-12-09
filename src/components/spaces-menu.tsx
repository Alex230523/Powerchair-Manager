"use client";
import Link from "next/link";
import { labels } from "@/domains/access/policy";
import { sportName } from "@/domains/sports/catalogue";
import type { Locale } from "@/lib/locale";
import { Icon } from "./icons";
import type { Workspace } from "./menu";
import { shellCopy } from "./shell-copy";

/**
 * Hub, step 1 (06/12/2026, docs/HUB-PLATEFORME.md §3, docs/MULTI-SPORT.md
 * §4.1 bis): « Mes espaces », always at the top, in the hub and in the
 * application. One list for every space of the person: the hub (operators
 * only), then each federation and club where they hold a mandate, with their
 * role. It gives no right: the list comes from the workspace, which only holds
 * the person's own mandates, and the hub's routes keep their own guard.
 */
export function SpacesMenu({ locale, state, inHub, busy, onChange }: { locale: Locale; state: Workspace | null; inHub: boolean; busy: boolean; onChange: (mandateId: string) => void }) {
  const t = shellCopy[locale];
  if (!state) return null;
  const selected = state.contexts.find((c) => c.id === state.selected?.id);
  // Multi-sport, step 6: the sport is named only when the spaces are of several sports.
  const severalSports = new Set(state.contexts.map((c) => c.sport ?? "")).size > 1;
  const sportOfSpace = (c: Workspace["contexts"][number]) => (severalSports && c.sport ? ` · ${sportName(c.sport, locale)}` : "");
  const name = (c: Workspace["contexts"][number]) => (state.profiles?.find((p) => p.mandate_id === c.id)?.name ?? `${c.name} · ${labels[c.role][locale]}`) + sportOfSpace(c);
  const currentName = inHub ? t.spacesHub : selected ? name(selected) : t.spaces;
  const count = state.contexts.length + (state.operator ? 1 : 0);
  const icon = (kind: "hub" | "club" | "federation") => <Icon name={kind === "hub" ? "shield" : kind === "federation" ? "landmark" : "club"} size={16} />;
  const kindOf = (c: Workspace["contexts"][number]) => (c.role.startsWith("federation") ? "federation" : "club");
  // A single space: its name, without a list to open.
  if (count <= 1)
    return (
      <span className="spaces-menu single">
        {icon(inHub ? "hub" : selected ? kindOf(selected) : "club")}
        <span className="spaces-name">{currentName}</span>
      </span>
    );
  return (
    <details className="spaces-menu">
      <summary aria-label={t.spacesCurrent.replace("{name}", currentName)}>
        {icon(inHub ? "hub" : selected ? kindOf(selected) : "club")}
        <span className="spaces-label">{t.spaces}</span>
        <span className="spaces-name">{currentName}</span>
        <Icon name="chevronDown" size={14} />
      </summary>
      <ul className="spaces-list">
        {state.operator && (
          <li>
            <Link href={`/${locale}/console`} aria-current={inHub ? "true" : undefined}>
              {icon("hub")} {t.spacesHub}
            </Link>
          </li>
        )}
        {state.contexts.map((c) => {
          const here = !inHub && c.id === state.selected?.id;
          return (
            <li key={c.id}>
              {here ? (
                <span aria-current="true">
                  {icon(kindOf(c))} {name(c)}
                </span>
              ) : (
                <button type="button" disabled={busy} onClick={() => onChange(c.id)}>
                  {icon(kindOf(c))} {name(c)}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
