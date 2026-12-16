// @ts-check
import { ACTIONS } from './actions.js';

/** @typedef {import('../types.js').State} State */
/** @typedef {keyof typeof ACTIONS} ActionType */

/**
 * Holds the one app state. Changes go through named actions only.
 * @param {State} initial
 * @param {{ onChange?: (state: State) => void }} [options] onChange runs first (e.g. to save), then subscribers
 */
export function createStore(initial, { onChange } = {}) {
  let state = initial;
  /** @type {Set<(state: State) => void>} */
  const listeners = new Set();

  const publish = () => {
    onChange?.(state);
    for (const listener of listeners) listener(state);
  };

  return {
    getState: () => state,
    /**
     * @param {string} type
     * @param {any} payload
     */
    dispatch(type, payload) {
      if (!Object.hasOwn(ACTIONS, type)) throw new Error(`Unknown action: ${type}`);
      state = ACTIONS[/** @type {ActionType} */ (type)](state, payload);
      publish();
    },
    /** @param {State} next */
    reset(next) {
      state = next;
      publish();
    },
    /** @param {(state: State) => void} listener */
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
