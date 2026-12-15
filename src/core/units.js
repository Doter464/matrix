// @ts-check

/** @typedef {'ml' | 'g' | 'pcs'} BaseUnit */
/** @typedef {'ml' | 'l' | 'g' | 'kg' | 'pcs'} DisplayUnit */

/** Base unit → the larger unit used once a quantity reaches 1000. */
const LARGER_UNIT = /** @type {const} */ ({ ml: 'l', g: 'kg' });

/**
 * Picks a readable unit for an integer base quantity: 1500 ml → 1.5 l, 800 ml stays 800 ml.
 * @param {number} qty integer amount in the base unit
 * @param {BaseUnit} unit
 * @returns {{ value: number, unit: DisplayUnit }}
 */
export function splitQty(qty, unit) {
  if (unit === 'pcs' || Math.abs(qty) < 1000) return { value: qty, unit };
  return { value: Math.round(qty / 100) / 10, unit: LARGER_UNIT[unit] };
}
