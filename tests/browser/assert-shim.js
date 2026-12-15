// @ts-check
// Minimal browser stand-in for `node:assert/strict` (the methods the suite uses).

class AssertionError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'AssertionError';
  }
}

/** @param {unknown} value */
const show = (value) => {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
};

/**
 * @param {unknown} a
 * @param {unknown} b
 * @returns {boolean}
 */
function isDeepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) =>
    Object.prototype.hasOwnProperty.call(b, key) &&
    isDeepEqual(/** @type {Record<string, unknown>} */ (a)[key], /** @type {Record<string, unknown>} */ (b)[key]));
}

const assert = {
  /** @param {unknown} actual @param {unknown} expected @param {string} [message] */
  equal(actual, expected, message) {
    if (!Object.is(actual, expected)) {
      throw new AssertionError(message ?? `expected ${show(actual)} to equal ${show(expected)}`);
    }
  },
  /** @param {unknown} actual @param {unknown} expected @param {string} [message] */
  notEqual(actual, expected, message) {
    if (Object.is(actual, expected)) {
      throw new AssertionError(message ?? `expected ${show(actual)} to differ from ${show(expected)}`);
    }
  },
  /** @param {unknown} actual @param {unknown} expected @param {string} [message] */
  deepEqual(actual, expected, message) {
    if (!isDeepEqual(actual, expected)) {
      throw new AssertionError(message ?? `expected ${show(actual)} to deep-equal ${show(expected)}`);
    }
  },
  /** @param {unknown} value @param {string} [message] */
  ok(value, message) {
    if (!value) throw new AssertionError(message ?? `expected ${show(value)} to be truthy`);
  },
  /**
   * @param {() => unknown} fn
   * @param {(new (...args: any[]) => Error) | RegExp} [expected]
   * @param {string} [message]
   */
  throws(fn, expected, message) {
    try {
      fn();
    } catch (error) {
      if (expected instanceof RegExp) {
        const text = error instanceof Error ? error.message : String(error);
        if (!expected.test(text)) throw new AssertionError(message ?? `error "${text}" does not match ${expected}`);
      } else if (typeof expected === 'function' && !(error instanceof expected)) {
        throw new AssertionError(message ?? `expected error of type ${expected.name}`);
      }
      return;
    }
    throw new AssertionError(message ?? 'expected function to throw');
  },
  /** @param {string} actual @param {RegExp} pattern @param {string} [message] */
  match(actual, pattern, message) {
    if (!pattern.test(actual)) throw new AssertionError(message ?? `${show(actual)} does not match ${pattern}`);
  },
  /** @param {string} actual @param {RegExp} pattern @param {string} [message] */
  doesNotMatch(actual, pattern, message) {
    const found = actual.match(pattern);
    if (found) throw new AssertionError(message ?? `found ${show(found[0])}, which should not match ${pattern}`);
  },
};

export default assert;
