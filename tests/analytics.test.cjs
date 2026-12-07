const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup() {
  const pending = [];
  const calls = [];
  let optedOut = true;
  const sdk = {
    init: () => calls.push('init'),
    opt_in_capturing: () => { optedOut = false; calls.push('in'); },
    opt_out_capturing: () => { optedOut = true; calls.push('out'); },
    has_opted_out_capturing: () => optedOut,
    capture: (event) => calls.push(event),
    set_config: () => calls.push('config'),
    logger: { info: () => calls.push('info'), warn: () => calls.push('warn') },
  };
  const source = fs.readFileSync('src/lib/analytics.ts', 'utf8')
    .replace('import("posthog-js").then', 'loadSdk().then');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, process: { env: { NEXT_PUBLIC_POSTHOG_KEY: 'key', NEXT_PUBLIC_POSTHOG_HOST: 'host' } }, loadSdk: () => new Promise((resolve, reject) => pending.push({ resolve, reject })) });
  const flush = () => new Promise((resolve) => setImmediate(resolve));
  return { analytics: exports, sdk, calls, pending, flush };
}

test('rejecting while loading prevents initialization and capture; a later grant works', async () => {
  const { analytics: a, sdk, calls, pending, flush } = setup();
  let notifications = 0;
  a.subscribeAnalytics(() => notifications++);
  a.setPostHogConsent(true);
  assert.equal(pending.length, 1);
  a.captureAnalytics('early');
  a.setPostHogConsent(false);
  pending[0].resolve({ default: sdk });
  await flush();
  assert.deepEqual(calls, []);
  assert.equal(a.canCaptureAnalytics(), false);
  a.setPostHogConsent(true);
  pending[1].resolve({ default: sdk });
  await flush();
  assert.equal(a.canCaptureAnalytics(), true);
  a.captureAnalytics('event');
  a.logAnalytics('warn', 'message');
  assert.deepEqual(calls, ['init', 'in', '$pageview', 'config', 'event', 'warn']);
  assert.equal(notifications, 2);
  a.setPostHogConsent(false);
  a.captureAnalytics('late');
  assert.equal(calls.at(-1), 'out');
});

test('failed load can be retried and simultaneous grants share a load', async () => {
  const { analytics: a, sdk, calls, pending, flush } = setup();
  a.setPostHogConsent(true);
  a.setPostHogConsent(true);
  assert.equal(pending.length, 1);
  pending[0].reject(new Error('offline'));
  await flush();
  assert.equal(a.canCaptureAnalytics(), false);
  a.setPostHogConsent(true);
  pending[1].resolve({ default: sdk });
  await flush();
  assert.equal(a.canCaptureAnalytics(), true);
  assert.equal(calls.filter((call) => call === 'init').length, 1);
});

test('initialization failure opts out and a later grant retries', async () => {
  const { analytics: a, sdk, calls, pending, flush } = setup();
  const initialize = sdk.init;
  sdk.init = () => { throw new Error('initialization failed'); };
  a.setPostHogConsent(true);
  pending[0].resolve({ default: sdk });
  await flush();
  assert.equal(a.canCaptureAnalytics(), false);
  assert.deepEqual(calls, ['out']);
  sdk.init = initialize;
  a.setPostHogConsent(true);
  pending[1].resolve({ default: sdk });
  await flush();
  assert.equal(a.canCaptureAnalytics(), true);
});

test('consented events and logs wait for initialization and are cleared on withdrawal', async () => {
  const { analytics: a, sdk, calls, pending, flush } = setup();
  a.setPostHogConsent(true);
  a.captureAnalytics('queued');
  a.logAnalytics('info', 'queued log');
  pending[0].resolve({ default: sdk });
  await flush();
  assert.ok(calls.includes('queued'));
  assert.ok(calls.includes('info'));
  a.setPostHogConsent(false);
  a.captureAnalytics('without consent');
  assert.ok(!calls.includes('without consent'));
});
