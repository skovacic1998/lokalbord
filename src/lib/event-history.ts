// Next's patched history methods copy their own router state. Passing it back
// ourselves would bypass that patch and leave the router URL out of sync.
function applicationState(state: unknown): Record<string, unknown> {
  if (!state || typeof state !== "object") return {};
  const { __NA, _N, __PRIVATE_NEXTJS_INTERNALS_TREE, ...rest } = state as Record<string, unknown>;
  void __NA; void _N; void __PRIVATE_NEXTJS_INTERNALS_TREE;
  return rest;
}

const marker = "__lokalbordEventEntry";

export function createEventHistory(browser: Pick<Window, "history" | "location">) {
  const owned = new Set<string>();
  let closing = false;
  let sequence = 0;
  const session = Math.random().toString(36).slice(2);

  return {
    open(id: string) {
      if (closing) return false;
      const url = new URL(browser.location.href);
      const alreadyOpen = url.searchParams.has("event");
      url.searchParams.set("event", id);
      const state = applicationState(browser.history.state);
      if (alreadyOpen) {
        browser.history.replaceState(state, "", url);
      } else {
        const token = `${session}:${++sequence}`;
        owned.add(token);
        browser.history.pushState({ ...state, [marker]: token }, "", url);
      }
      return true;
    },
    close() {
      if (closing) return false;
      const url = new URL(browser.location.href);
      if (!url.searchParams.has("event")) return false;
      const state = applicationState(browser.history.state);
      const token = state[marker];
      if (typeof token === "string" && owned.has(token)) {
        closing = true;
        browser.history.back();
      } else {
        url.searchParams.delete("event");
        delete state[marker];
        browser.history.replaceState(state, "", url);
      }
      return true;
    },
    onPopState() {
      closing = false;
    },
  };
}
