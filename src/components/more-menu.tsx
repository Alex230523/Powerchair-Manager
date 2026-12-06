"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";

/** An entry of « Plus d'actions »: a gesture (`run`) or a page (`href`). */
export type MoreItem = { label: string; run?: () => void; href?: string; icon?: IconName; hidden?: boolean };

/**
 * « … »: a few more actions in a small panel; Escape or a click outside closes it.
 * `showLabel` (navigation, step 2): the button shows its word next to the
 * icon, as in the page header (« Plus d'actions », rule 8: never an icon alone).
 */
export function MoreMenu({ label, items, className = "", showLabel = false }: { label: string; items: MoreItem[]; className?: string; showLabel?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null),
    panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    panel.current?.querySelector<HTMLElement>("button, a")?.focus();
    const outside = (e: PointerEvent) => {
      if (panel.current?.contains(e.target as Node) || button.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const shown = items.filter((i) => !i.hidden);
  if (!shown.length) return null;
  return (
    <div className={`more-menu ${className}`.trim()}>
      <button
        ref={button}
        type="button"
        className={showLabel ? "button secondary" : "icon-button sm"}
        aria-label={showLabel ? undefined : label}
        title={showLabel ? undefined : label}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        {showLabel ? (
          <>
            <span className="button-icon" aria-hidden="true">
              <Icon name="ellipsis" size={16} />
            </span>
            {label}
          </>
        ) : (
          <Icon name="ellipsis" size={16} />
        )}
      </button>
      {open && (
        <div
          ref={panel}
          id={id}
          className="more-menu-panel"
          role="group"
          aria-label={label}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              setOpen(false);
              button.current?.focus();
            }
          }}
        >
          {shown.map((i) => {
            const glyph = i.icon && (
              <span className="button-icon" aria-hidden="true">
                <Icon name={i.icon} size={16} />
              </span>
            );
            return i.href ? (
              <Link key={i.label} className="button ghost sm" href={i.href} onClick={() => setOpen(false)}>
                {glyph}
                {i.label}
              </Link>
            ) : (
              <button
                key={i.label}
                type="button"
                className="button ghost sm"
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                  i.run?.();
                }}
              >
                {glyph}
                {i.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
