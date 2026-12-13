import { readAnalyticsConsent, setPostHogConsent } from "@/lib/analytics";

if (readAnalyticsConsent() === "accepted") {
  setPostHogConsent(true);
}
