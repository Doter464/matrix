// @ts-check
import { DEMO_VERSION } from '../data/demo.js';

/** @typedef {import('../types.js').State} State */
/** @typedef {{ getItem(key: string): string | null, setItem(key: string, value: string): void }} KeyValueStore */

export const STORAGE_KEY = 'matrix.v1';

/**
 * Wraps localStorage so a missing, full or blocked store (private mode,
 * disabled cookies) never stops the app: it just runs without saving.
 * @param {KeyValueStore | null | undefined} store
 */
export function createStorage(store) {
  return {
    /**
     * @param {string} key
     * @param {number} version
     * @returns {State | null}
     */
    load(key, version) {
      try {
        const raw = store?.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return parsed && parsed.version === version ? parsed : null;
      } catch {
        return null;
      }
    },
    /**
     * @param {string} key
     * @param {State} state
     */
    save(key, state) {
      try {
        store?.setItem(key, JSON.stringify(state));
      } catch {
        // Storage full or blocked: keep working in memory.
      }
    },
  };
}

/**
 * Loads today's demo, or builds a fresh one when there is none, it is from
 * another day (so "expires in 2 days" stays true), or its format changed.
 * @param {ReturnType<typeof createStorage>} storage
 * @param {string} today
 * @param {(options: { today: string }) => State} createDemo
 * @returns {State}
 */
export function initState(storage, today, createDemo) {
  const saved = storage.load(STORAGE_KEY, DEMO_VERSION);
  if (saved && saved.createdOn === today) return saved;
  const fresh = createDemo({ today });
  storage.save(STORAGE_KEY, fresh);
  return fresh;
}
