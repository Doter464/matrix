// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canRegisterServiceWorker } from '../src/ui/env.js';

const ROOT = new URL('../', import.meta.url);

/**
 * Reads a project file in Node or in the browser runner.
 * @param {string} path relative to the project root
 */
async function readText(path) {
  const url = new URL(path, ROOT);
  if (typeof window === 'undefined') {
    const { readFile } = await import('node:fs/promises');
    return readFile(url, 'utf8');
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response.text();
}

/** @param {string} from @param {string} spec @returns {string} project-root path */
const resolve = (from, spec) => new URL(spec, new URL(from, ROOT)).pathname.slice(ROOT.pathname.length);

/** Local files a page or a module loads: src/href in HTML, relative imports in JS. */
function referencesOf(/** @type {string} */ path, /** @type {string} */ source) {
  const pattern = path.endsWith('.html')
    ? /(?:src|href)="(?![a-z]+:|#)([^"#?]+)"/g
    : /(?:from|import)\s*\(?\s*'(\.{1,2}\/[^']+)'/g;
  return path.endsWith('.html') || path.endsWith('.js') ? [...source.matchAll(pattern)].map(([, spec]) => resolve(path, spec)) : [];
}

test('the offline list covers every file the landing page and the app load', async () => {
  const precache = JSON.parse(await readText('precache.json'));
  const seen = new Set();
  const queue = ['index.html', 'app.html'];
  while (queue.length > 0) {
    const path = /** @type {string} */ (queue.pop());
    if (seen.has(path)) continue;
    seen.add(path);
    queue.push(...referencesOf(path, await readText(path)));
  }
  assert.deepEqual([...seen].filter((path) => !precache.includes(path)).sort(), []);
  assert.ok(precache.includes('./'), 'the site root opens offline too');
});

test('every file on the offline list exists', async () => {
  const precache = /** @type {string[]} */ (JSON.parse(await readText('precache.json')));
  const missing = [];
  for (const path of precache.filter((entry) => entry !== './')) {
    try {
      await readText(path);
    } catch {
      missing.push(path);
    }
  }
  assert.deepEqual(missing, []);
});

test('the service worker is registered only where browsers allow it', () => {
  assert.equal(canRegisterServiceWorker('https:', 'team.github.io'), true);
  assert.equal(canRegisterServiceWorker('http:', 'localhost'), true);
  assert.equal(canRegisterServiceWorker('http:', '127.0.0.1'), true);
  assert.equal(canRegisterServiceWorker('http:', 'example.com'), false);
  assert.equal(canRegisterServiceWorker('file:', ''), false);
});

test('the service worker deletes only its own old caches, never other sites on the same origin', async () => {
  const source = await readText('sw.js');
  /** @type {Record<string, (event: any) => void>} */
  const handlers = {};
  /** @type {string[]} */
  const deleted = [];
  const fakeSelf = {
    addEventListener: (/** @type {string} */ type, /** @type {(event: any) => void} */ handler) => { handlers[type] = handler; },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
    location: { origin: 'https://team.github.io' },
  };
  const fakeCaches = {
    keys: async () => ['matrix-v0', 'matrix-v1', 'other-project-v3', 'workbox-precache'],
    delete: async (/** @type {string} */ name) => { deleted.push(name); return true; },
  };
  new Function('self', 'caches', source)(fakeSelf, fakeCaches);
  /** @type {Promise<unknown> | undefined} */
  let activated;
  handlers.activate({ waitUntil: (/** @type {Promise<unknown>} */ promise) => { activated = promise; } });
  await activated;
  assert.deepEqual(deleted, ['matrix-v0']);
});
