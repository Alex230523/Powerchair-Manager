"use client";
import { useState } from "react";
import type { Locale } from "@/lib/locale";
import { supportCopy } from "./console/support-copy";
import { errors } from "./access-copy";
import { Icon } from "./icons";

/**
 * Hub, step 5 (09/12/2026): while a platform operator is inside an
 * organisation through a support access, a red banner says so on every page,
 * with the end time and « Terminer ». It cannot be closed nor hidden
 * (docs/HUB-PLATEFORME.md §4, point 3).
 */
export function SupportBanner({ locale, support }: { locale: Locale; support: { id: string; expires_at: string; write: boolean; organization: string } }) {
  const t = supportCopy[locale].banner;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const time = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : `${locale}-BE`, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Brussels" }).format(new Date(support.expires_at));
  async function end() {
    setBusy(true);
    setError("");
    const r = await fetch("/api/console", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "borrowEnd", id: support.id }) });
    if (!r.ok) {
      const v = (await r.json().catch(() => ({}))) as { error?: string };
      setError(errors[v.error ?? ""]?.[locale] ?? v.error ?? "");
      setBusy(false);
      return;
    }
    // Back to the hub: the context of the organisation is gone with the access.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/${locale}/console`);
  }
  return (
    <p className="support-banner" role="status" data-write={support.write || undefined}>
      <Icon name="lock" size={16} /> {t.text.replace("{organization}", support.organization).replace("{time}", time)} {support.write ? t.write : t.read}
      <button type="button" className="support-banner-end" disabled={busy} onClick={() => void end()}>
        {busy ? t.ending : t.end}
      </button>
      {error && <span role="alert">{error}</span>}
    </p>
  );
}
