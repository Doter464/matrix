// @ts-check

/** @typedef {import('./units.js').BaseUnit} BaseUnit */

/**
 * Prices are stored in tyiyn per litre, per kilogram or per piece.
 * This is how many base units (ml, g, pcs) one priced unit holds.
 */
export const PRICE_BASE = Object.freeze({ ml: 1000, g: 1000, pcs: 1 });

/**
 * Cost of a quantity in whole tyiyn.
 * @param {number} qty integer amount in the base unit
 * @param {BaseUnit} unit
 * @param {number} pricePerUnit tyiyn per litre / kilogram / piece
 * @returns {number}
 */
export function costOf(qty, unit, pricePerUnit) {
  return Math.round((qty * pricePerUnit) / PRICE_BASE[unit]);
}

/**
 * @param {number} som
 * @returns {number} integer tyiyn (1 som = 100 tyiyn)
 */
export function somToTyiyn(som) {
  return Math.round(som * 100);
}
