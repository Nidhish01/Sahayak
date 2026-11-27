import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

test('a warmed cache serves the complete app from a subdirectory when the network disappears', async () => {
  const { files, shellFiles, localeFiles } = await import('../build.mjs');
  const scope = 'https://example.test/Sahayak/';
  const resources = new Map();
  for (const filename of files) {
    resources.set(new URL(filename, scope).href, await readFile(new URL('../dist/' + filename, import.meta.url), 'utf8'));
  }
  const stored = new Map();
  const cache = {
    async addAll(urls) {
      for (const url of urls) {
        assert.ok(resources.has(url), 'cache path exists in build: ' + url);
        stored.set(url, resources.get(url));
      }
    },
    async match(url) { return stored.get(url); },
    async put(url, response) { stored.set(url, response); },
  };
  const listeners = {};
  const caches = { open: async () => cache, keys: async () => [] };
  const self = { registration: { scope }, clients: { claim: async () => {} },
    addEventListener(type, callback) { listeners[type] = callback; } };
  const code = await readFile(new URL('../dist/sw.js', import.meta.url), 'utf8');
  let online = true;
  const transferred = [];
  runInNewContext(code, { self, caches, URL, async fetch(url) {
    if (!online) throw Error('Network is offline');
    transferred.push(url);
    return new Response(resources.get(url));
  } });
  let pending;
  listeners.install({ waitUntil(work) { pending = work; } });
  await pending;
  assert.equal(stored.size, shellFiles.length);
  const selected = new URL('src/locales/bn.mjs', scope).href;
  listeners.message({ data: {language:'bn'}, waitUntil(work) { pending = work; } });
  await pending;
  assert.deepEqual(transferred, [selected]);
  online = false;
  listeners.fetch({ request: {method: 'GET', url: selected}, respondWith(work) { pending = work; } });
  assert.equal(await (await pending).text(), resources.get(selected));
  assert.ok(localeFiles.length > 1);
  for (const path of ['', ...shellFiles]) {
    const url = new URL(path, scope).href;
    pending = undefined;
    listeners.fetch({ request: { method: 'GET', mode: path ? 'cors' : 'navigate', url },
      respondWith(work) { pending = work; } });
    assert.equal(await pending, resources.get(new URL(path || 'index.html', scope).href));
  }
  const outbound = { request: { method: 'GET', url: 'https://nqr.gov.in/qualifications/12893' },
    respondWith() { assert.fail('external qualification links must use the real network'); } };
  listeners.fetch(outbound);
});
