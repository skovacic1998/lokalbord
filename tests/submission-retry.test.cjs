const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

// Load the actual API module with its unrelated display-only imports stubbed.
const source = fs.readFileSync('src/lib/events-api.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function loadApi(fetch) {
  const exports = {};
  vm.runInNewContext(compiled, {
    exports, fetch, FormData, URL, process,
    require: () => ({ formatDate: () => '' }),
  });
  return exports;
}
const draft = {
  title: 'Koncert', startsAt: '2030-01-01T10:00:00Z', endsAt: '2030-01-01T11:00:00Z',
  venue: 'Park', category: 'Glazba', description: '', submitterName: 'Ana',
  submitterLastName: 'Anić', submitterEmail: 'ana@example.com',
};
const poster = new Blob(['image'], { type: 'image/png' });

for (const failure of ['http', 'network']) {
  test(`retries only poster upload after ${failure} failure`, async () => {
    const calls = [];
    const api = loadApi(async (url, options) => {
      calls.push({ url, options });
      if (calls.length === 1) return { ok: true, json: async () => ({ submissionId: 'abc', status: 'PENDING' }) };
      if (calls.length === 2) {
        if (failure === 'network') throw new TypeError('network');
        return { ok: false, status: 500 };
      }
      return { ok: true };
    });
    const first = await api.submitEvent(draft, poster);
    assert.equal(first.submissionId, 'abc');
    assert.equal(first.posterUploaded, false);
    const retry = await api.submitEvent(draft, poster, first.submissionId);
    assert.equal(retry.posterUploaded, true);
    assert.equal(calls.length, 3);
    assert.match(calls[0].url, /\/api\/events\/kutina\/submissions$/);
    assert.match(calls[1].url, /\/api\/event-submissions\/abc\/poster$/);
    assert.equal(calls[2].url, calls[1].url);
  });
}

test('submitting without a poster creates only the submission', async () => {
  const calls = [];
  const api = loadApi(async (url) => {
    calls.push(url);
    return { ok: true, json: async () => ({ submissionId: 'abc', status: 'PENDING' }) };
  });
  const result = await api.submitEvent(draft, null);
  assert.equal(result.posterUploaded, true);
  assert.equal(calls.length, 1);
});
