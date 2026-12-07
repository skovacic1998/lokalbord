import { strict as assert } from "node:assert";
import { test } from "node:test";
import { withTimeout } from "../src/lib/with-timeout.ts";

test("a stalled fetch times out and a later retry can recover", async () => {
  let firstSignal;
  const fetchMock = (_url, { signal }) => {
    firstSignal = signal;
    return new Promise(() => {});
  };
  await assert.rejects(withTimeout((signal) => fetchMock("/events", { signal }), undefined, 10), { name: "TimeoutError" });
  assert.equal(firstSignal.aborted, true);
  const retryFetch = async () => ({ json: async () => [{ id: "recovered" }] });
  const result = await withTimeout(async (signal) => (await retryFetch("/events", { signal })).json(), undefined, 100);
  assert.deepEqual(result, [{ id: "recovered" }]);
});

test("caller cancellation aborts the request without reporting a timeout", async () => {
  const controller = new AbortController();
  let requestSignal;
  const request = withTimeout((signal) => {
    requestSignal = signal;
    return new Promise(() => {});
  }, controller.signal, 100);
  controller.abort();
  await assert.rejects(request, { name: "AbortError" });
  assert.equal(requestSignal.aborted, true);
});

test("the timeout also covers a stalled response body", async () => {
  const fetchMock = async () => ({ json: () => new Promise(() => {}) });
  await assert.rejects(withTimeout(async (signal) => (await fetchMock("/events", { signal })).json(), undefined, 10), { name: "TimeoutError" });
});
