// @ts-check
import { costOf } from './money.js';

/** @typedef {{ price: number, unit: import('./units.js').BaseUnit }} PriceInfo */

/**
 * @typedef {object} Shortage
 * @property {string} ingredientId
 * @property {number} expected what the techcards say should be on hand
 * @property {number} counted what the stock count found
 * @property {number} variance expected − counted, in base units
 * @property {number} variancePct variance as a share of expected
 * @property {number} valueTyiyn cost of the missing quantity
 */

/**
 * Compares a stock count with what sales and techcards say should be left.
 * Only flags gaps that are both relatively large and worth money, so a count
 * that is off by a spoonful does not raise an alarm.
 * @param {Record<string, number>} expectedOnHand
 * @param {Record<string, number>} counted
 * @param {Record<string, PriceInfo>} prices
 * @param {{ pctThreshold?: number, minValueTyiyn?: number }} [options]
 * @returns {Shortage[]} largest loss first
 */
export function detectShortages(expectedOnHand, counted, prices, { pctThreshold = 0.03, minValueTyiyn = 10000 } = {}) {
  /** @type {Shortage[]} */
  const shortages = [];
  for (const [ingredientId, countedQty] of Object.entries(counted)) {
    const expected = expectedOnHand[ingredientId] ?? 0;
    const variance = expected - countedQty;
    const price = prices[ingredientId];
    if (variance <= 0 || expected <= 0 || !price) continue;
    const variancePct = variance / expected;
    const valueTyiyn = costOf(variance, price.unit, price.price);
    if (variancePct >= pctThreshold && valueTyiyn >= minValueTyiyn) {
      shortages.push({ ingredientId, expected, counted: countedQty, variance, variancePct, valueTyiyn });
    }
  }
  return shortages.sort((a, b) => b.valueTyiyn - a.valueTyiyn);
}
