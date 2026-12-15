// @ts-check
import { costOf } from './money.js';

/** @typedef {import('./units.js').BaseUnit} BaseUnit */

/**
 * @typedef {object} Quote
 * @property {string} supplierId
 * @property {number} pricePerUnit tyiyn per litre / kilogram / piece
 * @property {number} deliveryFee tyiyn per order
 * @property {number} leadDays days from order to delivery
 * @property {number} reliability share of past orders delivered complete and on time, 0–1
 * @property {number} minQty minimum order in base units
 */

/**
 * Ranks supplier quotes for one purchase. A supplier that cannot deliver in
 * time is ranked after every one that can, however cheap; the rest are ordered
 * by total cost adjusted for reliability (an 80%-reliable supplier's price
 * counts as 25% higher).
 * @param {Quote[]} quotes
 * @param {number} needQty base units needed
 * @param {BaseUnit} unit
 * @param {number} daysUntilNeeded
 */
export function compareSuppliers(quotes, needQty, unit, daysUntilNeeded) {
  return quotes
    .map((quote) => {
      const orderQty = Math.max(needQty, quote.minQty);
      const totalTyiyn = costOf(orderQty, unit, quote.pricePerUnit) + quote.deliveryFee;
      return {
        ...quote,
        orderQty,
        totalTyiyn,
        onTime: quote.leadDays <= daysUntilNeeded,
        score: totalTyiyn / quote.reliability,
      };
    })
    .sort((a, b) => Number(b.onTime) - Number(a.onTime) || a.score - b.score);
}

/**
 * Pools several venues' orders to reach a cheaper price tier.
 * @param {{ venueId: string, qty: number }[]} orders
 * @param {{ minQty: number, pricePerUnit: number }[]} tiers any order; a tier with minQty 0 is the list price
 * @param {BaseUnit} unit
 */
export function jointPurchase(orders, tiers, unit) {
  const sorted = [...tiers].sort((a, b) => a.minQty - b.minQty);
  /** @param {number} qty */
  const priceFor = (qty) => sorted.filter((tier) => tier.minQty <= qty).at(-1)?.pricePerUnit ?? sorted[0].pricePerUnit;

  const totalQty = orders.reduce((sum, order) => sum + order.qty, 0);
  const tierPrice = priceFor(totalQty);
  const perVenue = orders.map(({ venueId, qty }) => {
    const costTyiyn = costOf(qty, unit, tierPrice);
    const soloCostTyiyn = costOf(qty, unit, priceFor(qty));
    return { venueId, qty, costTyiyn, soloCostTyiyn, savingsTyiyn: soloCostTyiyn - costTyiyn };
  });
  return { totalQty, tierPrice, perVenue };
}
