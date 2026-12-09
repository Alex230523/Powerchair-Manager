"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/lib/locale";
import { supportCopy } from "./support-copy";

/** Hub, step 5 (09/12/2026): the search box at the top of the hub's menu, on every page. */
export function HubSearch({ locale }: { locale: Locale }) {
  const t = supportCopy[locale].search;
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      className="hub-search"
      role="search"
      aria-label={t.label}
      onSubmit={(e) => {
        e.preventDefault();
        if (q.trim().length >= 2) router.push(`/${locale}/console/search?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      {/* A text field, not a searchbox: the pages of the hub keep their own search as the only one. */}
      <input type="text" enterKeyHint="search" aria-label={t.label} placeholder={t.placeholder} value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} />
      <button type="submit" className="button secondary sm">
        {t.go}
      </button>
    </form>
  );
}
