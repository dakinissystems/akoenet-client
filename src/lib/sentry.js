import * as Sentry from "@sentry/react";

export function akoenetInitSentryBrowser() {
  const dsn = String(import.meta.env.VITE_SENTRY_DSN || "").trim();
  if (!dsn) return false;

  const replaysSessionSampleRate = Number(
    import.meta.env.VITE_SENTRY_REPLAY_SESSION_SAMPLE_RATE ?? 0.05
  );
  const replaysOnErrorSampleRate = Number(
    import.meta.env.VITE_SENTRY_REPLAY_ON_ERROR_SAMPLE_RATE ?? 1
  );

  Sentry.init({
    dsn,
    environment:
      import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE || "development",
    release: import.meta.env.VITE_SENTRY_RELEASE || undefined,
    sendDefaultPii: false,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.1),
    replaysSessionSampleRate,
    replaysOnErrorSampleRate,
  });

  if (replaysSessionSampleRate > 0 || replaysOnErrorSampleRate > 0) {
    whenIdle(() => Sentry.addIntegration(Sentry.replayIntegration()));
  }

  return true;
}

/** Session replay observes every DOM mutation; keep it off the startup critical path. */
function whenIdle(fn) {
  if (typeof window === "undefined") return;
  if (typeof window.requestIdleCallback === "function") {
    window.requestIdleCallback(fn, { timeout: 10_000 });
  } else {
    window.setTimeout(fn, 3000);
  }
}

export { Sentry };
