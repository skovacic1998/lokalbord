import posthog from "posthog-js";

import { canCaptureAnalytics } from "./analytics";

type LogAttributes = Record<string, string | number | boolean>;

export const posthogLog = {
  info(message: string, attributes?: LogAttributes) {
    if (!canCaptureAnalytics()) return;
    posthog.logger.info(message, attributes);
  },
  warn(message: string, attributes?: LogAttributes) {
    if (!canCaptureAnalytics()) return;
    posthog.logger.warn(message, attributes);
  },
};
