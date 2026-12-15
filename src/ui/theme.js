// @ts-check
// Day and night themes. Each page sets its starting theme in an inline script
// in <head>, before the first paint, by the same rule as `pickTheme`; this
// module switches it and draws the switch.

import { html, raw } from './dom.js';
import { t } from '../i18n/index.js';

/** @typedef {'light' | 'dark'} Theme */
/** @typedef {import('../i18n/index.js').KeyValueStore} KeyValueStore */

export const THEME_KEY = 'matrix.theme';

/** A crescent moon laid from square tesserae. */
const MOON_ICON = raw('<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><rect x="4" y="0" width="8" height="2"/><rect x="2" y="2" width="6" height="2"/><rect x="0" y="4" width="6" height="8"/><rect x="2" y="12" width="6" height="2"/><rect x="4" y="14" width="8" height="2"/></g></svg>');

/** @param {unknown} value @returns {value is Theme} */
const isTheme = (value) => value === 'light' || value === 'dark';

/**
 * The saved choice, else the system setting.
 * @param {string | null | undefined} saved
 * @param {boolean} prefersDark
 * @returns {Theme}
 */
export function pickTheme(saved, prefersDark) {
  if (isTheme(saved)) return saved;
  return prefersDark ? 'dark' : 'light';
}

/** @param {Theme} theme @returns {Theme} */
export const otherTheme = (theme) => (theme === 'dark' ? 'light' : 'dark');

/** @param {Document} doc @returns {Theme} */
export function currentTheme(doc) {
  const value = doc.documentElement.dataset.theme;
  return isTheme(value) ? value : 'light';
}

/**
 * Switches the page and the browser's toolbar colour, which follows the ground tile.
 * @param {Document} doc
 * @param {Theme} theme
 */
export function applyTheme(doc, theme) {
  doc.documentElement.dataset.theme = theme;
  const ground = getComputedStyle(doc.documentElement).getPropertyValue('--tile').trim();
  if (ground) doc.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground);
}

/**
 * @param {Theme} theme
 * @param {KeyValueStore | null | undefined} store
 */
export function saveTheme(theme, store) {
  try {
    store?.setItem(THEME_KEY, theme);
  } catch {
    // Not saved; the choice still applies until the page is closed.
  }
}

/**
 * Turns the night theme on or off and remembers the choice.
 * @param {Document} doc
 * @param {KeyValueStore | null | undefined} store
 * @returns {Theme} the theme now on
 */
export function switchTheme(doc, store) {
  const next = otherTheme(currentTheme(doc));
  applyTheme(doc, next);
  saveTheme(next, store);
  return next;
}

/** The night switch: pressed while the night theme is on. @param {Theme} theme */
export const themeSwitch = (theme) => html`<button class="btn btn--outline theme-tile" type="button" data-action="switch-theme"
  aria-pressed="${theme === 'dark' ? 'true' : 'false'}" aria-label="${t('app.themeLabel')}" title="${t('app.themeLabel')}">${MOON_ICON}</button>`;
