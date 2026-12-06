"use client";
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import { sharedFetch } from "@/lib/shared-fetch";
import { consoleCopy } from "../console-copy";
import { EmptyState, PageHeader } from "../ui";
import { hubEntryOf, hubGroups, hubHome, type HubItem } from "./hub-nav";
import { tag } from "./shared";

const wideQuery = "(min-width: 900px)";
const subscribeWide = (notify: () => void) => {
  const media = window.matchMedia(wideQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};

/**
 * Hub of the platform, step 1 (06/12/2026): every page of the console shares
 * this frame, the side menu on the left and the page on the right. Each page
 * has its own address (docs/HUB-PLATEFORME.md, §3), so a page can be sent by
 * link and the browser's back button works.
 *
 * The frame only decides whether the menu is shown: the guard stays in every
 * route of /api/console, which refuses anyone who is not an operator.
 */
export function HubFrame({ locale, title, subtitle, children }: { locale: Locale; title?: string; subtitle?: string; children: ReactNode }) {
  const t = consoleCopy[locale];
  const path = usePathname();
  const current = hubEntryOf(path);
  // On a phone only the group of the page is open, like the application's menu; on a wide screen, all of them.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches, () => true);
  // The same read as the account menu (shared), so opening a page costs no extra request.
  const [operator, setOperator] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    sharedFetch("/api/workspace?brief=1", 30000)
      .then(async (r) => (r.ok ? ((await r.json()) as { operator?: boolean }) : null))
      .then((w) => !cancelled && setOperator(!!w?.operator))
      .catch(() => !cancelled && setOperator(false));
    return () => {
      cancelled = true;
    };
  }, []);
  if (operator === false)
    return (
      <main id="main" className="access console">
        <EmptyState title={t.denied} />
      </main>
    );
  const item = (i: HubItem) => {
    const label = t.hub.entries[i.id];
    if (!i.href)
      return (
        <span className="hub-link soon" aria-disabled="true">
          <span>{label}</span>
          <span className="hub-soon">{t.hub.soon}</span>
        </span>
      );
    return (
      <Link className="hub-link" href={`/${locale}${i.href}`} aria-current={current === i.id ? "page" : undefined}>
        {label}
      </Link>
    );
  };
  return (
    <div className="hub-layout">
      <nav className="hub-nav" aria-label={t.hub.nav}>
        <ul>
          <li>{item(hubHome)}</li>
        </ul>
        {hubGroups.map((g) => (
          <details key={g.id} className="hub-group" open={wide || g.items.some((i) => i.id === current) || undefined}>
            <summary>{t.hub.groups[g.id]}</summary>
            <ul>
              {g.items.map((i) => (
                <li key={i.id}>{item(i)}</li>
              ))}
            </ul>
          </details>
        ))}
      </nav>
      <main id="main" className="access console hub-content">
        <PageHeader title={title ?? t.hub.entries[current]} subtitle={subtitle} />
        {children}
      </main>
    </div>
  );
}

/** Dates as the console has always written them (Brussels time). */
export function useHubDates(locale: Locale) {
  const when = (iso: string) => new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).format(new Date(iso));
  const day = (iso: string) => new Intl.DateTimeFormat(tag(locale), { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Brussels" }).format(new Date(iso));
  return { when, day };
}

/** Opens an organisation's page from anywhere in the hub. */
export function useOpenOrganization(locale: Locale) {
  const router = useRouter();
  return (id: string) => router.push(`/${locale}/console/organizations/${id}`);
}
