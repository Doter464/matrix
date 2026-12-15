// @ts-check
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickTheme, otherTheme, THEME_KEY } from '../src/ui/theme.js';
import { setLang } from '../src/i18n/index.js';
import { headerView } from '../src/ui/landing/sections.js';
import { topbarView } from '../src/ui/app/layout.js';

const ROOT = new URL('../', import.meta.url);

/** @param {string} path relative to the project root */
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

test('the saved theme wins; without one the system setting decides', () => {
  assert.equal(pickTheme('dark', false), 'dark');
  assert.equal(pickTheme('light', true), 'light');
  assert.equal(pickTheme(null, true), 'dark');
  assert.equal(pickTheme(null, false), 'light');
  assert.equal(pickTheme('sepia', true), 'dark', 'an unknown saved value is ignored');
  assert.equal(otherTheme('light'), 'dark');
  assert.equal(otherTheme('dark'), 'light');
});

test('both pages set the starting theme before the first paint, the same way pickTheme does', async () => {
  for (const page of ['index.html', 'app.html']) {
    const head = (await readText(page)).split('</head>')[0];
    const boot = head.match(/<script>([\s\S]*?)<\/script>/);
    assert.ok(boot, `${page} has an inline theme script in <head>`);
    for (const saved of [null, 'light', 'dark', 'sepia']) {
      for (const prefersDark of [false, true]) {
        const root = { dataset: /** @type {Record<string, string>} */ ({}) };
        const storage = { getItem: (/** @type {string} */ key) => (key === THEME_KEY ? saved : null) };
        const matchMedia = (/** @type {string} */ query) => ({ matches: query === '(prefers-color-scheme: dark)' && prefersDark });
        new Function('document', 'localStorage', 'matchMedia', boot[1])({ documentElement: root }, storage, matchMedia);
        assert.equal(root.dataset.theme, pickTheme(saved, prefersDark), `${page}: saved ${saved}, system dark ${prefersDark}`);
      }
    }
  }
});

test('the night switch is a toggle button in the landing header and the app top bar', () => {
  for (const lang of ['en', 'ru']) {
    setLang(lang);
    for (const theme of /** @type {const} */ (['light', 'dark'])) {
      const pressed = `aria-pressed="${theme === 'dark'}"`;
      const landing = String(headerView(theme));
      const app = String(topbarView({ venueNameKey: 'venue.name', today: '2026-12-14', voiceSupported: false, theme }));
      for (const markup of [landing, app]) {
        const button = markup.match(/<button[^>]*data-action="switch-theme"[^>]*>/)?.[0] ?? '';
        assert.ok(button.includes(pressed), `${lang}/${theme}: ${button}`);
        assert.match(button, /aria-label="[^"]{4,}"/);
      }
    }
  }
  setLang('en');
});
