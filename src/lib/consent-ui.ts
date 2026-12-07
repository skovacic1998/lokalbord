// The consent banner lives in the root layout, outside the board.
let consentAvailable = false;
const listeners = new Set<() => void>();

export function setConsentAvailable(available: boolean) {
  consentAvailable = available;
  listeners.forEach((listener) => listener());
}

export function subscribeConsentUI(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function isConsentAvailable() { return consentAvailable; }
export function openCookieSettings() { window.dispatchEvent(new Event("lokalbord-open-cookie-settings")); }
