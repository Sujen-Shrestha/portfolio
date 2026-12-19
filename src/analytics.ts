/**
 * PostHog product analytics.
 *
 * - Only runs in production builds with VITE_POSTHOG_KEY set (see .env), so local dev stays quiet.
 * - Cookieless: identity lives in memory, so there is no cookie or storage to consent to.
 *   Trade-off: a visitor who comes back later counts as a new person.
 * - Loaded lazily so it never delays the first paint; events fired before it loads are queued.
 */
import type { PostHog } from "posthog-js";

type Props = Record<string, unknown>;

const KEY = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
const HOST = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || "https://t.sujenshrestha.com.np";

let ph: PostHog | null = null;
let queue: [string, Props?][] | null = null;

export function initAnalytics(view: string) {
  if (!KEY || !import.meta.env.PROD || queue || ph) return;
  queue = [];
  import("posthog-js").then(({ default: posthog }) => {
    posthog.init(KEY, {
      api_host: HOST, // our own domain proxies to PostHog EU, so ad blockers don't drop events
      ui_host: "https://eu.posthog.com",
      defaults: "2026-08-30",
      persistence: "memory",
      person_profiles: "identified_only",
      capture_pageview: true,
      capture_pageleave: true,
      autocapture: true,
      session_recording: { maskAllInputs: true },
      // Error tracking: uncaught errors and unhandled promise rejections become $exception events.
      capture_exceptions: true,
    });
    posthog.register({ view });
    ph = posthog;
    queue?.forEach(([e, p]) => posthog.capture(e, p));
    queue = null;
    stopEarlyErrorBuffer()?.forEach((err) => posthog.captureException(err, { early: true }));
  }).catch(() => { queue = null; stopEarlyErrorBuffer(); /* blocked by an ad blocker: carry on without analytics */ });
  startEarlyErrorBuffer();
  trackOutboundClicks();
}

/** Report a caught error you still want to see in PostHog error tracking. */
export function captureError(err: unknown, props?: Props) {
  if (ph) ph.captureException(err, props);
  else earlyErrors?.push(err);
}

// posthog-js loads lazily, so its own handlers miss errors thrown during the first paint.
// Hold those until it arrives, then hand them over.
let earlyErrors: unknown[] | null = null;
const onEarlyError = (e: ErrorEvent) => { earlyErrors?.push(e.error ?? e.message); };
const onEarlyRejection = (e: PromiseRejectionEvent) => { earlyErrors?.push(e.reason); };

function startEarlyErrorBuffer() {
  earlyErrors = [];
  window.addEventListener("error", onEarlyError);
  window.addEventListener("unhandledrejection", onEarlyRejection);
}

function stopEarlyErrorBuffer() {
  window.removeEventListener("error", onEarlyError);
  window.removeEventListener("unhandledrejection", onEarlyRejection);
  const buffered = earlyErrors;
  earlyErrors = null;
  return buffered;
}

export function track(event: string, props?: Props) {
  if (ph) ph.capture(event, props);
  else queue?.push([event, props]);
}

/** One listener for every CV download, mailto/tel and social link, wherever it lives. */
function trackOutboundClicks() {
  document.addEventListener("click", (e) => {
    const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    if (href.includes("resume.pdf")) track("cv_downloaded", { source: a.textContent?.trim() });
    else if (href.startsWith("mailto:")) track("contact_clicked", { method: "email" });
    else if (href.startsWith("tel:")) track("contact_clicked", { method: "phone" });
    else if (/linkedin\.com/.test(href)) track("contact_clicked", { method: "linkedin" });
    else if (/github\.com/.test(href)) track("outbound_clicked", { target: "github", url: href });
  }, { capture: true });
}
