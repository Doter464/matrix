// @ts-check
import { daysUntil } from './dates.js';

export { daysUntil };

/**
 * One delivery of an ingredient. Quantities are integer base units (ml, g, pcs);
 * unitCost is tyiyn per litre / kilogram / piece.
 * @typedef {object} Batch
 * @property {string} id
 * @property {string} ingredientId
 * @property {number} qty
 * @property {string} expiresOn ISO date; the batch is usable through this day
 * @property {number} unitCost
 */

/**
 * @param {Batch[]} batches
 * @param {string} ingredientId
 */
export function onHand(batches, ingredientId) {
  return batches.reduce((sum, b) => (b.ingredientId === ingredientId ? sum + b.qty : sum), 0);
}

/** @param {Batch} a @param {Batch} b */
const byExpiry = (a, b) => a.expiresOn.localeCompare(b.expiresOn);

/**
 * Takes stock first-expired-first-out. Pure: returns new batches, emptied ones removed.
 * @param {Batch[]} batches
 * @param {string} ingredientId
 * @param {number} qty
 * @returns {{ batches: Batch[], taken: { batchId: string, qty: number }[], shortfall: number }}
 */
export function consume(batches, ingredientId, qty) {
  /** @type {Map<string, number>} */
  const takenById = new Map();
  let remaining = qty;
  for (const batch of batches.filter((b) => b.ingredientId === ingredientId).sort(byExpiry)) {
    if (remaining <= 0) break;
    const take = Math.min(batch.qty, remaining);
    takenById.set(batch.id, take);
    remaining -= take;
  }
  const next = batches
    .map((b) => (takenById.has(b.id) ? { ...b, qty: b.qty - /** @type {number} */ (takenById.get(b.id)) } : b))
    .filter((b) => b.qty > 0);
  const taken = [...takenById].map(([batchId, amount]) => ({ batchId, qty: amount }));
  return { batches: next, taken, shortfall: Math.max(0, remaining) };
}

/**
 * Batches that are still usable and expire within `days` days, soonest first.
 * @param {Batch[]} batches
 * @param {string} todayIso
 * @param {number} days
 */
export function expiringWithin(batches, todayIso, days) {
  return batches
    .filter((b) => {
      const left = daysUntil(b.expiresOn, todayIso);
      return left >= 0 && left <= days;
    })
    .sort(byExpiry);
}

/**
 * Simulates the coming days, using the forecast FEFO, and returns what will
 * still be on the shelf when its batch expires. Already-expired stock is a
 * write-off, not surplus, so it is ignored.
 * @param {Batch[]} batches
 * @param {string} ingredientId
 * @param {number[]} dailyUsage forecast use per day, starting today
 * @param {string} todayIso
 * @returns {{ qty: number, items: { batchId: string, qty: number, expiresOn: string }[] }}
 */
export function projectedSurplus(batches, ingredientId, dailyUsage, todayIso) {
  let stock = batches.filter((b) => b.ingredientId === ingredientId && daysUntil(b.expiresOn, todayIso) >= 0);
  const items = [];

  for (let day = 0; day <= dailyUsage.length; day += 1) {
    const expired = stock.filter((b) => daysUntil(b.expiresOn, todayIso) < day);
    for (const batch of expired.sort(byExpiry)) {
      items.push({ batchId: batch.id, qty: batch.qty, expiresOn: batch.expiresOn });
    }
    stock = stock.filter((b) => !expired.includes(b));
    if (day < dailyUsage.length) stock = consume(stock, ingredientId, Math.round(dailyUsage[day])).batches;
  }

  return { qty: items.reduce((sum, i) => sum + i.qty, 0), items };
}
