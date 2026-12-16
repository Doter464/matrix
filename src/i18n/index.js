// @ts-check
import en from './en.js';
import ru from './ru.js';
import { splitQty } from '../core/units.js';

/** @typedef {'en' | 'ru'} Lang */
/** @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void }} KeyValueStore */

export const LANGS = /** @type {const} */ (['en', 'ru']);
const DICTIONARIES = { en, ru };
const LOCALES = { en: 'en-US', ru: 'ru-RU' };
const LANG_KEY = 'matrix.lang';

/** @type {Lang} */
let current = 'en';

/** @param {unknown} value @returns {value is Lang} */
const isLang = (value) => LANGS.includes(/** @type {Lang} */ (value));

/** @param {string} next */
export function setLang(next) {
  if (isLang(next)) current = next;
}

/** @returns {Lang} */
export function getLang() {
  return current;
}

/**
 * Looks up `key` and fills `{name}` placeholders from `params`. A missing key
 * returns the key itself, so a gap shows up on screen instead of failing.
 * @param {Record<string, string>} dictionary
 * @param {string} key
 * @param {Record<string, string | number>} [params]
 */
export function translate(dictionary, key, params) {
  const text = dictionary[key] ?? key;
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (placeholder, name) => (name in params ? String(params[name]) : placeholder));
}

/**
 * @param {string} key
 * @param {Record<string, string | number>} [params]
 */
export function t(key, params) {
  return translate(DICTIONARIES[current], key, params);
}

/**
 * Plural form by the language's rules: `${key}.one`, `.few`, `.many` or `.other`,
 * with `{n}` set to the formatted number.
 * @param {string} key
 * @param {number} n
 * @param {Record<string, string | number>} [params]
 */
export function tp(key, n, params = {}) {
  const form = new Intl.PluralRules(LOCALES[current]).select(n);
  return t(`${key}.${form}`, { ...params, n: formatNumber(n) });
}

/**
 * @param {number} value
 * @param {number} [maxFractionDigits]
 */
export function formatNumber(value, maxFractionDigits = 1) {
  return new Intl.NumberFormat(LOCALES[current], { maximumFractionDigits: maxFractionDigits }).format(value);
}

/** Joins a figure to its unit so a line never breaks between them. */
const NBSP = ' ';

/** @param {number} tyiyn */
export function formatSom(tyiyn) {
  return `${formatNumber(Math.round(tyiyn / 100), 0)}${NBSP}${t('unit.som')}`;
}

/**
 * @param {number} qty integer base units
 * @param {import('../core/units.js').BaseUnit} unit
 */
export function formatQty(qty, unit) {
  const { value, unit: shown } = splitQty(qty, unit);
  return `${formatNumber(value)}${NBSP}${t(`unit.${shown}`)}`;
}

/** @param {number} share 0.06 → "6%" */
export function formatPct(share) {
  return new Intl.NumberFormat(LOCALES[current], { style: 'percent', maximumFractionDigits: 0 }).format(share);
}

/** Russian short months end in a dot ("17 дек."), which doubles the full stop
 *  after a date at the end of a sentence; Russian short dates spell the month out. */
const SHORT_MONTH = { en: 'short', ru: 'long' };

/** @param {'short' | 'long' | 'full'} style @returns {Intl.DateTimeFormatOptions} */
function dateStyle(style) {
  if (style === 'long') return { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' };
  if (style === 'full') return { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };
  return { day: 'numeric', month: /** @type {'short' | 'long'} */ (SHORT_MONTH[current]), timeZone: 'UTC' };
}

/**
 * @param {string} iso
 * @param {'short' | 'long' | 'full'} [style] short: "Dec 14" / "14 декабря"; long: "Monday, December 14"; full: "December 14, 2026"
 */
export function formatDate(iso, style = 'short') {
  const [year, month, day] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(LOCALES[current], dateStyle(style)).format(Date.UTC(year, month - 1, day));
}

/**
 * Chooses the language: `?lang=` in the URL, then the saved choice, then English.
 * @param {string} search location.search
 * @param {KeyValueStore | null | undefined} store
 * @returns {Lang}
 */
export function initLang(search, store) {
  const fromUrl = new URLSearchParams(search).get('lang');
  let saved = null;
  try {
    saved = store?.getItem(LANG_KEY) ?? null;
  } catch {
    saved = null;
  }
  const lang = isLang(fromUrl) ? fromUrl : isLang(saved) ? saved : 'en';
  setLang(lang);
  return lang;
}

/**
 * @param {Lang} lang
 * @param {KeyValueStore | null | undefined} store
 */
export function saveLang(lang, store) {
  setLang(lang);
  try {
    store?.setItem(LANG_KEY, lang);
  } catch {
    // Not saved; the choice still applies until the page is closed.
  }
}

/**
 * Fills static markup: `data-i18n="key"` sets the text, and
 * `data-i18n-attr="aria-label:key;title:key"` sets attributes.
 * @param {ParentNode} root
 */
export function applyTranslations(root) {
  for (const element of root.querySelectorAll('[data-i18n]')) {
    element.textContent = t(/** @type {HTMLElement} */ (element).dataset.i18n ?? '');
  }
  for (const element of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of (/** @type {HTMLElement} */ (element).dataset.i18nAttr ?? '').split(';')) {
      const [attribute, key] = pair.split(':').map((part) => part.trim());
      if (attribute && key) element.setAttribute(attribute, t(key));
    }
  }
}
