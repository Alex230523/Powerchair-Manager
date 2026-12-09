"use client";
import { useId, useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icons";

/**
 * Navigation, step 2 (06/12/2026): the one folding block (rule 6 of
 * docs/NAVIGATION.md). What is long and secondary folds; never what the
 * screen is for.
 * - `badge` stays readable folded: a count, an amount, a date.
 * - `defaultOpen` for a block that signals a lack or a delay: it also opens
 *   when the alert arrives after the data loads.
 * - `sensitive` (health data): folded, the content is not in the page at all,
 *   so it cannot be read over a shoulder nor in the page source.
 * - `actions` sit in the header, outside the toggle button: a button cannot
 *   hold another, and « Ajouter » must not need the block opened first.
 * The toggle is a real button inside the heading (disclosure pattern), so a
 * screen reader hears the title, the count and « réduit / développé ».
 */
export function Fold({
  title,
  icon,
  badge,
  defaultOpen = false,
  sensitive = false,
  actions,
  level = 2,
  headingId,
  className = "",
  tone,
  children,
}: {
  /** « confidential »: the dashed frame of private data. */
  tone?: "confidential";
  title: ReactNode;
  icon?: IconName;
  badge?: ReactNode;
  defaultOpen?: boolean;
  sensitive?: boolean;
  actions?: ReactNode;
  level?: 2 | 3;
  headingId?: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen),
    [alert, setAlert] = useState(defaultOpen);
  const bodyId = useId();
  // An alert that arrives with the data (after the first render) opens the block once.
  if (defaultOpen !== alert) {
    setAlert(defaultOpen);
    if (defaultOpen) setOpen(true);
  }
  const Heading = level === 2 ? "h2" : "h3";
  const rendered = open || !sensitive;
  return (
    <section className={`card fold ${className}`.trim()} data-open={open || undefined} data-tone={tone}>
      <div className="fold-head">
        <Heading className="fold-title" id={headingId}>
          <button type="button" className="fold-toggle" aria-expanded={open} aria-controls={rendered ? bodyId : undefined} onClick={() => setOpen((v) => !v)}>
            {icon && (
              <span className="fold-icon" aria-hidden="true">
                <Icon name={icon} size={18} />
              </span>
            )}
            <span className="fold-label">{title}</span>
            {badge !== undefined && badge !== null && badge !== false && <span className="tab-count fold-badge">{badge}</span>}
            <span className="fold-chevron" aria-hidden="true">
              <Icon name="chevronDown" size={18} />
            </span>
          </button>
        </Heading>
        {/* Health data: its « Modifier » acts on what is shown, so it waits for the block to open. */}
        {actions && (open || !sensitive) && <div className="fold-actions">{actions}</div>}
      </div>
      {rendered && (
        <div id={bodyId} className="card-body fold-body" hidden={!open}>
          {children}
        </div>
      )}
    </section>
  );
}
