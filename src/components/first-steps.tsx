"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "@/lib/locale";
import type { TutorialAudience } from "@/domains/tutorial/schema";
import { tutorialCopy, type TutorialStep } from "./tutorial-copy";
import { pageTourFor } from "./page-tours";
import { Button, Card } from "./ui";
import { Icon } from "./icons";

/** Settings > My account asks the welcome tour to start again. */
export const tutorialEvent = "pfm-tutorial";
/** « Visite guidée de cette page » (top bar) asks the page's tour to start again. */
export const pageTourEvent = "pfm-page-tour";
/** The settings switched tours off or on: the open shell follows without a reload. */
const toursOffEvent = "pfm-tours-off";

type View = {
  audience: TutorialAudience | null;
  seen: boolean;
  pages: string[];
  off: boolean;
};
type Command =
  | { action: "seen" | "reset" }
  | { action: "pageSeen"; tour: string }
  | { action: "toursOff"; off: boolean };

async function send(command: Command) {
  await fetch("/api/tutorial", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
}

/** One request per profile for the tour window and the top-bar button alike. */
let cached: { role: string; view: Promise<View | null> } | null = null;
function loadView(role: string) {
  if (cached?.role !== role)
    cached = {
      role,
      view: fetch("/api/tutorial", { cache: "no-store" })
        .then(async (r) => (r.ok ? ((await r.json()) as View) : null))
        .catch(() => null),
    };
  return cached.view;
}

/** The first element marked for a step that is actually on screen (the menu exists twice: side bar and bottom bar). */
function visibleTarget(selector: string) {
  return (
    [...document.querySelectorAll<HTMLElement>(selector)].find(
      (el) => el.getClientRects().length > 0,
    ) ?? null
  );
}

type Running = { kind: "welcome" } | { kind: "page"; id: string };

/**
 * Wave 17 (O1), widened on 05/12/2026: the guided tours. First the welcome
 * tour of the role (once per account and role), then, page by page, the
 * short tour of an important page (once per account). A window one can skip,
 * never modal: Tab leaves it, Escape closes it, focus comes back where it was.
 */
export function FirstSteps({
  locale,
  role,
  path,
}: {
  locale: Locale;
  role: string | undefined;
  path: string;
}) {
  const t = tutorialCopy[locale];
  // What the server said, for this profile only: a profile change shows nothing until its answer arrives.
  const [loaded, setLoaded] = useState<{ role: string; view: View } | null>(
    null,
  );
  // A tour asked for (settings, top bar) or closed; a page's tour belongs to that page.
  const [asked, setAsked] = useState<(Running & { path: string }) | null>(null);
  // `quiet`: one tour at a time; right after the welcome tour, this page's tour waits for the next visit.
  const [closed, setClosed] = useState<{
    welcome: string[];
    pages: string[];
    off: boolean | null;
    quiet: string | null;
  }>({ welcome: [], pages: [], off: null, quiet: null });
  // The page draws its blocks after its data: its tour opens once the first one is there (3 s at most).
  const [readyPath, setReadyPath] = useState<string | null>(null);
  const [stepOf, setStepOf] = useState<{ key: string; n: number }>({
    key: "",
    n: 0,
  });
  const box = useRef<HTMLDivElement>(null),
    before = useRef<HTMLElement | null>(null);
  const titleId = useId(),
    textId = useId();

  useEffect(() => {
    let live = true;
    if (role)
      void loadView(role).then((v) => {
        if (live && v) setLoaded({ role, view: v });
      });
    return () => {
      live = false;
    };
  }, [role]);

  const view = loaded && loaded.role === role ? loaded.view : null;
  const off = closed.off ?? view?.off ?? false;
  const welcome = view?.audience ? (t.steps[view.audience] ?? null) : null;
  const pageTour = pageTourFor(path, view?.audience ?? null);
  const pageSeen =
    !!pageTour &&
    (view?.pages.includes(pageTour.id) || closed.pages.includes(pageTour.id));

  useEffect(() => {
    if (!pageTour || pageSeen || off) return;
    let tries = 0;
    const timer = window.setInterval(() => {
      tries++;
      if (visibleTarget(pageTour.steps[0].target) || tries >= 12) {
        window.clearInterval(timer);
        setReadyPath(path);
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [pageTour, pageSeen, off, path]);

  useEffect(() => {
    const again = () => setAsked({ kind: "welcome", path });
    const page = () =>
      pageTour && setAsked({ kind: "page", id: pageTour.id, path });
    const switched = (e: Event) =>
      setClosed((c) => ({ ...c, off: (e as CustomEvent<boolean>).detail }));
    window.addEventListener(tutorialEvent, again);
    window.addEventListener(pageTourEvent, page);
    window.addEventListener(toursOffEvent, switched);
    return () => {
      window.removeEventListener(tutorialEvent, again);
      window.removeEventListener(pageTourEvent, page);
      window.removeEventListener(toursOffEvent, switched);
    };
  }, [pageTour, path]);

  // Asked for wins; then the welcome tour; then the tour of this page. Nothing opens by itself when tours are off.
  let running: Running | null = null;
  if (asked && (asked.kind === "welcome" || asked.path === path))
    running =
      asked.kind === "welcome"
        ? { kind: "welcome" }
        : { kind: "page", id: asked.id };
  else if (
    view &&
    !off &&
    welcome &&
    !view.seen &&
    !closed.welcome.includes(view.audience!)
  )
    running = { kind: "welcome" };
  else if (
    view &&
    !off &&
    pageTour &&
    !pageSeen &&
    readyPath === path &&
    closed.quiet !== path
  )
    running = { kind: "page", id: pageTour.id };

  const steps: TutorialStep[] =
    running?.kind === "welcome"
      ? (welcome ?? [])
      : running?.kind === "page" && pageTour?.id === running.id
        ? pageTour.steps.map((s) => ({
            target: s.target,
            title: s.title[locale],
            text: s.text[locale],
          }))
        : [];
  const key = running
    ? (running.kind === "welcome" ? "welcome" : running.id) + "@" + path
    : "";
  const step = stepOf.key === key ? stepOf.n : 0;
  const current = steps[step];

  // Where the person was when the tour opened, to come back to it.
  useEffect(() => {
    if (key) before.current = document.activeElement as HTMLElement | null;
  }, [key]);
  // The part of the screen the step talks about is outlined while visible.
  useEffect(() => {
    if (!current) return;
    const target = visibleTarget(current.target);
    if (!target) return;
    target.setAttribute("data-tour-target", "");
    target.scrollIntoView({ block: "nearest" });
    return () => target.removeAttribute("data-tour-target");
  }, [current]);
  useEffect(() => {
    if (current) box.current?.focus();
  }, [current]);

  if (!running || !current) return null;
  const was = running;
  const close = () => {
    setAsked(null);
    if (was.kind === "welcome") {
      setClosed((c) => ({
        ...c,
        welcome: [...c.welcome, view?.audience ?? ""],
        quiet: path,
      }));
      void send({ action: "seen" });
    } else {
      setClosed((c) => ({ ...c, pages: [...c.pages, was.id] }));
      void send({ action: "pageSeen", tour: was.id });
    }
    // Back where the person was, when that place still exists.
    const back = before.current;
    if (back && back.isConnected && back !== document.body) back.focus();
  };
  const last = step === steps.length - 1;
  const go = (n: number) => setStepOf({ key, n });
  return (
    <div
      ref={box}
      className="first-steps"
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      aria-describedby={textId}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === "Escape") close();
      }}
    >
      <p className="first-steps-count muted small">
        {running.kind === "welcome" ? t.label : t.pageLabel} ·{" "}
        {t.step
          .replace("{n}", String(step + 1))
          .replace("{total}", String(steps.length))}
      </p>
      <h2 id={titleId}>{current.title}</h2>
      <p id={textId}>{current.text}</p>
      <div className="first-steps-actions">
        <Button variant="ghost" onClick={close}>
          {t.skip}
        </Button>
        {step > 0 && (
          <Button variant="secondary" onClick={() => go(step - 1)}>
            {t.previous}
          </Button>
        )}
        <Button onClick={() => (last ? close() : go(step + 1))}>
          {last ? t.finish : t.next}
        </Button>
      </div>
    </div>
  );
}

/** Top bar: « Visite guidée de cette page », only where the page has a tour for this role. */
export function PageTourButton({
  locale,
  path,
  role,
}: {
  locale: Locale;
  path: string;
  role: string | undefined;
}) {
  const [audience, setAudience] = useState<TutorialAudience | null>(null);
  useEffect(() => {
    let live = true;
    if (!role) return;
    // The role's audience, as the server reads it: no second mapping kept in the client.
    void loadView(role).then((v) => {
      if (live) setAudience(v?.audience ?? null);
    });
    return () => {
      live = false;
    };
  }, [role]);
  if (!pageTourFor(path, audience)) return null;
  const label = tutorialCopy[locale].pageTour;
  return (
    <button
      type="button"
      className="icon-button page-tour-button"
      aria-label={label}
      title={label}
      data-tour="page-tour"
      onClick={() => window.dispatchEvent(new Event(pageTourEvent))}
    >
      <Icon name="tour" size={18} />
    </button>
  );
}
/** Settings > My account: start the welcome tour again, or stop every tour from opening by itself. */
export function TutorialSettings({ locale }: { locale: Locale }) {
  const t = tutorialCopy[locale];
  const [off, setOff] = useState<boolean | null>(null);
  const id = useId();
  useEffect(() => {
    let live = true;
    fetch("/api/tutorial", { cache: "no-store" })
      .then(async (r) => (r.ok ? ((await r.json()) as View) : null))
      .then((v) => {
        if (live && v) setOff(v.off);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, []);
  return (
    <Card
      title={t.settingsTitle}
      labelledBy="settings-tutorial"
      headingId="settings-tutorial"
    >
      <p className="muted">{t.settingsText}</p>
      <Button
        variant="secondary"
        onClick={async () => {
          await send({ action: "reset" });
          window.dispatchEvent(new Event(tutorialEvent));
        }}
      >
        {t.replay}
      </Button>
      {off !== null && (
        <>
          <label className="check" htmlFor={id}>
            <input
              id={id}
              type="checkbox"
              checked={off}
              aria-describedby={`${id}-help`}
              onChange={(e) => {
                const next = e.target.checked;
                setOff(next);
                void send({ action: "toursOff", off: next });
                cached = null;
                window.dispatchEvent(
                  new CustomEvent(toursOffEvent, { detail: next }),
                );
              }}
            />{" "}
            {t.offLabel}
          </label>
          <p className="small muted" id={`${id}-help`}>
            {t.offHelp}
          </p>
        </>
      )}
    </Card>
  );
}
