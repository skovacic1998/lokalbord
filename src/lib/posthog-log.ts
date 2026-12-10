import { logAnalytics } from "./analytics";

type LogAttributes = Record<string, string | number | boolean>;

export const posthogLog = {
  info(message: string, attributes?: LogAttributes) {
    logAnalytics("info", message, attributes);
  },
  warn(message: string, attributes?: LogAttributes) {
    logAnalytics("warn", message, attributes);
  },
};
