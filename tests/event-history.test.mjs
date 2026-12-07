import { strict as assert } from "node:assert";
import { test } from "node:test";
import { createEventHistory } from "../src/lib/event-history.ts";

function browserAt(url) {
  const entries = [{ url, state: { custom: "kept", __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: "tree" } }];
  let index = 0;
  let pending = 0;
  const browser = {
    get location() { return { href: entries[index].url }; },
    history: {
      get state() { return entries[index].state; },
      pushState(state, _unused, url) {
        entries.splice(index + 1);
        entries.push({ url: url.href, state: { ...state, __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: "tree" } });
        index++;
      },
      replaceState(state, _unused, url) {
        entries[index] = { url: url.href, state: { ...state, __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: "tree" } };
      },
      back() { pending--; },
    },
    flush() { index += pending; pending = 0; },
    forward() { index++; },
    get index() { return index; },
  };
  return browser;
}

function controller(browser) {
  return createEventHistory(browser);
}

test("internal close goes back once and forward reopens the event", () => {
  const browser = browserAt("https://example.com/?view=wall#board");
  const history = controller(browser);
  history.open("one");
  assert.equal(browser.location.href, "https://example.com/?view=wall&event=one#board");
  assert.equal(history.close(), true);
  assert.equal(history.close(), false);
  assert.equal(history.open("two"), false);
  browser.flush(); history.onPopState();
  assert.equal(browser.index, 0);
  assert.equal(browser.location.href, "https://example.com/?view=wall#board");
  browser.forward(); history.onPopState();
  assert.match(browser.location.href, /event=one/);
  assert.equal(browser.history.state.custom, "kept");
  assert.equal(browser.history.state.__NA, true);
  history.close(); browser.flush(); history.onPopState();
  assert.equal(browser.index, 0);
});

test("direct event links close by replacing their entry", () => {
  const browser = browserAt("https://example.com/?event=one&view=wall#board");
  const history = controller(browser);
  history.close();
  assert.equal(browser.index, 0);
  assert.equal(browser.location.href, "https://example.com/?view=wall#board");
  assert.equal(browser.history.state.custom, "kept");
  assert.equal(browser.history.state.__PRIVATE_NEXTJS_INTERNALS_TREE, "tree");
});

test("browser back and forward keep internally opened entries closable", () => {
  const browser = browserAt("https://example.com/");
  const history = controller(browser);
  history.open("one");
  browser.history.back(); browser.flush(); history.onPopState();
  browser.forward(); history.onPopState();
  history.close(); browser.flush(); history.onPopState();
  assert.equal(browser.index, 0);
});
