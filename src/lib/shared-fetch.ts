/**
 * 13/11/2026, responsiveness: the screens of one page share their reads, and
 * hear about every change.
 *
 * - `sharedFetch(url, maxAge)`: one request for the same URL while it is
 *   fresh (the menu, the bell and the home asked the dashboard, the shell and
 *   the page the workspace, each on their own, on every page).
 * - `installChangeSignal()`: after any successful change sent to the server
 *   (a POST, PUT, PATCH or DELETE to /api/), the shared reads are dropped and
 *   a `pfm-changed` event tells the shell and the open views to read again,
 *   so a count, a list or a card no longer waits for a manual refresh.
 */
type Entry = { at: number; response: Promise<Response> };
const cache = new Map<string, Entry>();

/**
 * Performance, step 1 (09/12/2026, docs/PERFORMANCE.md): `background` marks the
 * reads of the menu and the bell. The browser sends them after the screen's own
 * reads, which are the ones the person is waiting for.
 */
export function sharedFetch(url: string, maxAge = 5000, background = false): Promise<Response> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < maxAge) return hit.response.then((r) => r.clone());
  const response = fetch(url, background ? { cache: "no-store", priority: "low" } : { cache: "no-store" });
  cache.set(url, { at: Date.now(), response });
  response.then(
    (r) => {
      // A failed read is not kept: the next one asks again.
      if (!r.ok) cache.delete(url);
    },
    () => cache.delete(url),
  );
  return response.then((r) => r.clone());
}

/**
 * Performance, step 2 (09/12/2026): a read already under way or fresh, without
 * sending one. The menu takes its to-dos from the home's full read when the home
 * has just asked for it, instead of a second request.
 */
export function peekShared(url: string, maxAge: number): Promise<Response> | null {
  const hit = cache.get(url);
  return hit && Date.now() - hit.at < maxAge ? hit.response.then((r) => r.clone()) : null;
}

/** Forgets one read, or all of them. */
export function dropShared(url?: string) {
  if (url) cache.delete(url);
  else {
    cache.clear();
    warmed.clear();
  }
}

/**
 * Performance, step 6 (10/12/2026, docs/PERFORMANCE.md): a screen's data read
 * while the pointer rests on its menu entry. Each screen lists the reads it
 * made in the first moments of its last visit (`learnt`, kept for the tab);
 * when the person shows the intent to open it again, the same reads leave at
 * once (`warmScreen`), and the screen, when it asks, takes the answer already
 * under way instead of asking again. An answer is taken once, within a few
 * seconds, and every change made in the application drops them all: a screen
 * never shows older data than it would have read itself.
 */
const warmed = new Map<string, Entry>();
const warmAge = 4000;
const learnWindow = 2000;
let learnt: Map<string, string[]> | null = null;
let opening: { path: string; at: number; fresh: boolean } | null = null;
let send: typeof fetch | null = null;
function learntReads() {
  if (learnt) return learnt;
  learnt = new Map();
  try {
    for (const [k, v] of JSON.parse(sessionStorage.getItem("pfm-screen-reads") ?? "[]") as [string, string[]][]) learnt.set(k, v);
  } catch {
    // An unreadable note only means no warm reads.
  }
  return learnt;
}
/** The person clicked a menu entry: the reads of the coming screen are noted again. */
export function screenOpening(path: string) {
  opening = { path, at: Date.now(), fresh: true };
}
/** The person shows the intent to open this screen: its last reads leave now. */
export function warmScreen(path: string) {
  if (typeof window === "undefined" || !send) return;
  for (const url of learntReads().get(path) ?? []) {
    const hit = warmed.get(url);
    if (hit && Date.now() - hit.at < warmAge) continue;
    const response = send(url, { cache: "no-store" });
    warmed.set(url, { at: Date.now(), response });
    response.catch(() => warmed.delete(url));
  }
}
/** Sign-out: the next person on this tab starts with nothing learnt. */
export function forgetScreenReads() {
  learnt = new Map();
  warmed.clear();
  opening = null;
  try {
    sessionStorage.removeItem("pfm-screen-reads");
  } catch {
    // Nothing to forget.
  }
}
function note(url: URL) {
  if (!opening || Date.now() - opening.at > learnWindow || window.location.pathname !== opening.path) return;
  const reads = learntReads();
  const list = opening.fresh ? [] : (reads.get(opening.path) ?? []);
  opening.fresh = false;
  const key = url.pathname + url.search;
  if (!list.includes(key) && list.length < 8) list.push(key);
  reads.set(opening.path, list);
  try {
    sessionStorage.setItem("pfm-screen-reads", JSON.stringify([...reads].slice(-60)));
  } catch {
    // Storage full or refused: the note lives in memory only.
  }
}
function takeWarm(url: URL) {
  const key = url.pathname + url.search;
  const hit = warmed.get(key);
  if (!hit) return null;
  warmed.delete(key);
  return Date.now() - hit.at < warmAge ? hit.response : null;
}

/** The path of an API URL, without its query: two reads of the same view share it. */
export const apiPath = (url: string) => new URL(url, "http://local").pathname;

/** Changes that are not the person's: reading a news item, the sign-in, a report of a problem. */
const quiet = /^\/api\/(news|auth|feedback|support|telemetry|csp-report)(\/|$)/;
let installed = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let changed = new Set<string>();

export function installChangeSignal() {
  if (installed || typeof window === "undefined") return;
  installed = true;
  const original = window.fetch.bind(window);
  send = original;
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    // Step 6: a screen's own read (GET, same origin, not a background read of the menu).
    if (typeof input === "string" && input.startsWith("/api/") && (init?.method ?? "GET").toUpperCase() === "GET" && init?.priority !== "low") {
      const url = new URL(input, window.location.href);
      if (!quiet.test(url.pathname)) {
        note(url);
        const warm = takeWarm(url);
        if (warm) return warm;
      }
    }
    const response = await original(input, init);
    try {
      const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const url = new URL(raw, window.location.href);
      if (method !== "GET" && method !== "HEAD" && response.ok && url.origin === window.location.origin && url.pathname.startsWith("/api/") && !quiet.test(url.pathname)) {
        dropShared();
        changed.add(url.pathname);
        clearTimeout(timer);
        // Several changes in a row (a drag, a list of ticks): one signal.
        timer = setTimeout(() => {
          const paths = [...changed];
          changed = new Set();
          window.dispatchEvent(new CustomEvent("pfm-changed", { detail: { paths } }));
        }, 250);
      }
    } catch {
      // The signal never breaks the request itself.
    }
    return response;
  };
}
