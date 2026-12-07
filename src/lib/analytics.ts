type PostHog = typeof import("posthog-js").default;
let posthog: PostHog | null = null;
let loading: Promise<void> | null = null;

// Ask again because consent now also covers session replay.
export const analyticsConsentKey = "lokalbord-analytics-consent-v3";
let initialized = false;
let enabled = false;
const listeners = new Set<() => void>();
type PendingAnalytics = { kind: "event"; event: string; properties?: Record<string, string | number | boolean> } | { kind: "log"; level: "info" | "warn"; message: string; attributes?: Record<string, string | number | boolean> };
let pendingAnalytics: PendingAnalytics[] = [];
let retryOnOnlineRegistered = false;

function queueAnalytics(item: PendingAnalytics) {
  if (!enabled) return;
  if (pendingAnalytics.length >= 50) pendingAnalytics.shift();
  pendingAnalytics.push(item);
  if (!loading) setPostHogConsent(true);
}


export function subscribeAnalytics(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function readAnalyticsConsent() {
  try {
    const value = localStorage.getItem(analyticsConsentKey);
    return value === "accepted" || value === "rejected" ? value : null;
  } catch {
    return null;
  }
}

function notifyConsentChange() {
  listeners.forEach((listener) => listener());
}

export function setPostHogConsent(accepted: boolean) {
  enabled = accepted;
  if (!accepted) {
    pendingAnalytics = [];
    if (initialized) posthog?.opt_out_capturing();
    notifyConsentChange();
    return;
  }
  if (initialized && posthog) {
    if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
    notifyConsentChange();
    return;
  }
  const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host || loading) return;
  if (!retryOnOnlineRegistered && typeof window !== "undefined") {
    window.addEventListener("online", () => { if (enabled && !initialized) setPostHogConsent(true); });
    retryOnOnlineRegistered = true;
  }

  loading = import("posthog-js").then(({ default: sdk }) => {
    // Consent may have changed while the SDK was downloading.
    if (!enabled) return;
    try {
      initializePostHog(sdk, token, host);
    } catch (error) {
      // Initialization may have partially enabled capture before failing.
      try { sdk.opt_out_capturing(); } catch { /* The SDK did not finish initializing. */ }
      posthog = null;
      initialized = false;
      throw error;
    }
  }).catch(() => {
    // A later consent grant can retry a failed download or initialization.
  }).finally(() => {
    loading = null;
  });
}

function initializePostHog(sdk: PostHog, token: string, host: string) {
  posthog = sdk;
  sdk.init(token, {
    api_host: host,
    defaults: "2026-08-30",
    opt_out_capturing_by_default: true,
    capture_pageview: false,
    autocapture: false,
    disable_session_recording: false,
    enable_recording_console_log: false,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: ".file-drop, .form-error",
      recordHeaders: false,
      recordBody: false,
    },
    capture_exceptions: true,
    logs: {
      serviceName: "lokalbord-web",
      environment: process.env.NODE_ENV,
    },
    debug: process.env.NODE_ENV === "development",
  });
  sdk.opt_in_capturing();
  sdk.capture("$pageview");
  sdk.set_config({ capture_pageview: "history_change" });
  initialized = true;
  const queued = pendingAnalytics;
  pendingAnalytics = [];
  for (const item of queued) {
    if (item.kind === "event") sdk.capture(item.event, item.properties);
    else sdk.logger[item.level](item.message, item.attributes);
  }
  notifyConsentChange();
}

export function canCaptureAnalytics() {
  return initialized && enabled && posthog !== null && !posthog.has_opted_out_capturing();
}

export function captureAnalytics(event: string, properties?: Record<string, string | number | boolean>) {
  if (canCaptureAnalytics()) posthog?.capture(event, properties);
  else queueAnalytics({ kind: "event", event, properties });
}

export function logAnalytics(level: "info" | "warn", message: string, attributes?: Record<string, string | number | boolean>) {
  if (canCaptureAnalytics()) posthog?.logger[level](message, attributes);
  else queueAnalytics({ kind: "log", level, message, attributes });
}
