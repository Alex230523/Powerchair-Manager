"use client";
import { useLinkStatus } from "next/link";

/**
 * Performance, step 1 (09/12/2026, docs/PERFORMANCE.md): the menu entry that was
 * clicked shows at once that the screen is coming, while the server prepares it.
 * Placed inside a <Link>. A route-level loading.tsx was measured and refused:
 * React holds the next screen back about 300 ms after a fallback, so every screen
 * started reading its data later.
 */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      className="link-pending"
      data-pending={pending || undefined}
      aria-hidden="true"
    />
  );
}
