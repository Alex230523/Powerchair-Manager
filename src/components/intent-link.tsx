"use client";
import Link from "next/link";
import { useRef, useState, type ComponentProps } from "react";
import { screenOpening, warmScreen } from "@/lib/shared-fetch";

/**
 * Performance, step 6 (10/12/2026, docs/PERFORMANCE.md): a menu link that starts
 * opening its screen as soon as the person shows the intent to (the pointer rests
 * on it, a finger touches it, the keyboard reaches it). The page is prefetched by
 * Next and the screen's data reads leave at the same moment (`warmScreen`), so the
 * click mostly finds both on their way. Nothing happens for a pointer that only
 * crosses the menu.
 */
export function IntentLink({
  href,
  onClick,
  ...rest
}: ComponentProps<typeof Link> & { href: string }) {
  const [intent, setIntent] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const path = href.split(/[?#]/)[0];
  const start = () => {
    setIntent(true);
    warmScreen(path);
  };
  return (
    <Link
      {...rest}
      href={href}
      prefetch={intent ? true : false}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        clearTimeout(timer.current);
        timer.current = setTimeout(start, 60);
      }}
      onPointerLeave={() => clearTimeout(timer.current)}
      onTouchStart={start}
      onFocus={start}
      onClick={(e) => {
        screenOpening(path);
        onClick?.(e);
      }}
    />
  );
}
