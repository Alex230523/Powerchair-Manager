"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/locale";
import { cssVars } from "./css-vars";
import { Icon } from "./icons";
import { helpTips, type HelpTipId } from "./help-tips-copy";

/**
 * 05/12/2026: « (i) », the one way to explain a word or a button where it is
 * read. A small button next to the word opens a short bubble:
 * - with the mouse on hover, and the bubble stays while the pointer is on it;
 * - with the keyboard on focus, Escape closes it (WCAG 1.4.13);
 * - with a finger, a tap opens it and a second tap (or a tap elsewhere) closes it.
 * The text is the button's description, so a screen reader reads it with
 * the button. It is placed against the window, like HoverBubble, so a table
 * that scrolls does not cut it; on a touch screen it opens in the page.
 */
export function InfoTip({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  const wrap = useRef<HTMLSpanElement>(null),
    button = useRef<HTMLButtonElement>(null),
    leave = useRef<number | undefined>(undefined);
  const [at, setAt] = useState<{ x: number; y: number } | null>(null),
    [pinned, setPinned] = useState(false);
  const open = () => {
    window.clearTimeout(leave.current);
    const r = button.current?.getBoundingClientRect();
    if (r)
      setAt({
        x: Math.max(8, Math.min(r.left - 8, window.innerWidth - 296)),
        y: r.bottom + 4,
      });
  };
  const close = () => {
    window.clearTimeout(leave.current);
    setAt(null);
    setPinned(false);
  };
  useEffect(() => {
    if (!at) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    // A tap or a click elsewhere closes it; scrolling closes a bubble that is only hovered.
    const away = (e: PointerEvent) =>
      !wrap.current?.contains(e.target as Node) && close();
    const scrolled = () => !pinned && close();
    window.addEventListener("keydown", key);
    window.addEventListener("pointerdown", away);
    window.addEventListener("scroll", scrolled, true);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("scroll", scrolled, true);
    };
  }, [at, pinned]);
  useEffect(() => () => window.clearTimeout(leave.current), []);
  return (
    <span
      ref={wrap}
      className={`info-tip ${className}`.trim()}
      onMouseEnter={open}
      onMouseLeave={() => {
        // A short delay, so the pointer can move from the button to the bubble.
        if (!pinned) leave.current = window.setTimeout(() => setAt(null), 200);
      }}
    >
      <button
        ref={button}
        type="button"
        className="info-tip-trigger"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={!!at}
        onFocus={open}
        onBlur={() => !pinned && setAt(null)}
        onClick={() => {
          if (pinned) close();
          else {
            open();
            setPinned(true);
          }
        }}
      >
        <Icon name="info" size={16} />
      </button>
      <span
        id={id}
        role="tooltip"
        className="info-tip-bubble"
        data-open={at ? "true" : undefined}
        style={
          at
            ? cssVars({ "bubble-x": `${at.x}px`, "bubble-y": `${at.y}px` })
            : undefined
        }
      >
        {children}
      </span>
    </span>
  );
}

/** An explanation from the catalogue (help-tips-copy.ts), in the reader's language. */
export function HelpTip({
  id,
  locale,
  className,
}: {
  id: HelpTipId;
  locale: Locale;
  className?: string;
}) {
  const tip = helpTips[locale][id];
  return (
    <InfoTip label={tip.label} className={className}>
      {tip.text}
    </InfoTip>
  );
}
