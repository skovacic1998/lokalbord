import posthog from "posthog-js";

// Ask again because consent now also covers session replay.
export const analyticsConsentKey = "lokalbord-analytics-consent-v3";
let initialized = false;
let enabled = false;
const listeners = new Set<() => void>();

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
    if (initialized) posthog.opt_out_capturing();
    notifyConsentChange();
    return;
  }
  if (initialized) {
    if (posthog.has_opted_out_capturing()) posthog.opt_in_capturing();
    notifyConsentChange();
    return;
  }
  const token = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) return;

  posthog.init(token, {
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
  initialized = true;
  posthog.opt_in_capturing();
  posthog.capture("$pageview");
  posthog.set_config({ capture_pageview: "history_change" });
  notifyConsentChange();
}

export function canCaptureAnalytics() {
  return initialized && enabled && !posthog.has_opted_out_capturing();
}

export function captureAnalytics(event: string, properties?: Record<string, string | number | boolean>) {
  if (canCaptureAnalytics()) posthog.capture(event, properties);
}
