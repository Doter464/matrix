// @ts-check
// Safe HTML templating and event delegation. Everything interpolated into
// html`` is escaped unless it is already SafeHtml, so product names and typed
// commands can never inject markup.

export class SafeHtml {
  /** @param {string} value */
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

/** @type {Record<string, string>} */
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** @param {unknown} text */
export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (char) => ESCAPES[char]);

/**
 * @param {unknown} value
 * @returns {string}
 */
function toHtml(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(toHtml).join('');
  return escapeHtml(value);
}

/**
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, i) => {
    out += toHtml(value) + strings[i + 1];
  });
  return new SafeHtml(out);
}

/**
 * Marks trusted markup (never user input) as safe.
 * @param {string} markup
 */
export const raw = (markup) => new SafeHtml(markup);

/**
 * @param {Element} element
 * @param {SafeHtml} content
 */
export function render(element, content) {
  element.innerHTML = content.value;
}

/**
 * One listener on `root` for every element with `data-action="name"` inside it.
 * `lookup` is asked for the handler at event time, so it can follow the current screen.
 * @param {Element} root
 * @param {string} type event type, e.g. "click" or "submit"
 * @param {(action: string) => ((element: HTMLElement, event: Event) => void) | undefined} lookup
 */
export function delegate(root, type, lookup) {
  root.addEventListener(type, (event) => {
    const target = event.target instanceof Element ? event.target.closest('[data-action]') : null;
    if (!(target instanceof HTMLElement) || !root.contains(target)) return;
    const handler = lookup(target.dataset.action ?? '');
    if (handler) handler(target, event);
  });
}
