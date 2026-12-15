// @ts-check
// The few things both pages read from the browser.

/** The visitor's calendar date, so "expires in 2 days" matches their day. */
export function localIsoDate(date = new Date()) {
  const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** localStorage, or null where the browser blocks it. */
export function browserStorage() {
  try {
    const store = window.localStorage;
    store.getItem('matrix.probe');
    return store;
  } catch {
    return null;
  }
}

/** Whether the visitor asked for less motion. */
export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Browsers run service workers only on https and on the local machine.
 * @param {string} protocol e.g. "https:"
 * @param {string} hostname
 */
export function canRegisterServiceWorker(protocol, hostname) {
  return protocol === 'https:' || (protocol === 'http:' && ['localhost', '127.0.0.1'].includes(hostname));
}

/** Keeps both pages working offline after the first visit (see sw.js). */
export function registerServiceWorker() {
  if (!('serviceWorker' in navigator) || !canRegisterServiceWorker(location.protocol, location.hostname)) return;
  navigator.serviceWorker.register(new URL('../../sw.js', import.meta.url)).catch(() => {
    // Offline support is an extra: the pages work the same without it.
  });
}
