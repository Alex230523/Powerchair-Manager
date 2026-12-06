"use client";
import { useId, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";
import { bricksCopy } from "./bricks-copy";
import { Icon } from "./icons";

/**
 * Navigation, step 2 (06/12/2026): « Filtrer » (rule 7 of docs/NAVIGATION.md).
 * The filters of a list sit behind one button that says how many are active,
 * so a list opens on its content and a filtered list never looks empty
 * without a reason. The fields stay mounted while folded: a choice is kept.
 */
export function Filters({ locale, active, onClear, children, className = "" }: { locale: Locale; active: number; onClear?: () => void; children: ReactNode; className?: string }) {
  const t = bricksCopy[locale];
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={`filter-box ${className}`.trim()}>
      <div className="filter-box-bar">
        <button type="button" className="button secondary" aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}>
          <span className="button-icon" aria-hidden="true">
            <Icon name="filter" size={16} />
          </span>
          {t.filter}
          {active > 0 && (
            <>
              <span className="tab-count" aria-hidden="true">
                {active}
              </span>
              <span className="sr-only">{`(${t.active(active)})`}</span>
            </>
          )}
        </button>
        {active > 0 && onClear && (
          <button type="button" className="button ghost sm" onClick={onClear}>
            <span className="button-icon" aria-hidden="true">
              <Icon name="close" size={16} />
            </span>
            {t.clear}
          </button>
        )}
      </div>
      <div id={id} className="filter-box-panel" role="group" aria-label={t.filters} hidden={!open}>
        {children}
      </div>
    </div>
  );
}
