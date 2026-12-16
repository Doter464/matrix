// @ts-check
// Every change to the app state is one of these pure functions:
// (state, payload) → new state. They never modify what they are given.

import { consume, onHand } from '../core/inventory.js';
import { ingredientUsage } from '../core/recipes.js';
import { costOf } from '../core/money.js';
import { detectShortages } from '../core/shortages.js';
import { addDays } from '../core/dates.js';
import { ingredientOf } from './lookup.js';

/** @typedef {import('../types.js').State} State */
/** @typedef {import('../types.js').Batch} Batch */

/**
 * Records sold dishes and takes their ingredients from stock, oldest first.
 * Anything sold beyond what is on hand is kept as a shortfall, never as negative stock.
 * @param {State} state
 * @param {{ lines: { dishId: string, qty: number }[], date: string }} payload
 * @returns {State}
 */
export function sell(state, { lines, date }) {
  const sold = lines.filter((line) => line.qty > 0);
  const usage = ingredientUsage(sold, state.recipes);
  let batches = state.batches;
  const shortfalls = [...state.shortfalls];
  for (const [ingredientId, qty] of Object.entries(usage)) {
    const result = consume(batches, ingredientId, qty);
    batches = result.batches;
    if (result.shortfall > 0) {
      const { unit, price } = ingredientOf(state, ingredientId);
      shortfalls.push({ date, ingredientId, qty: result.shortfall, valueTyiyn: costOf(result.shortfall, unit, price) });
    }
  }
  const sales = [...state.sales, ...sold.map(({ dishId, qty }) => ({ date, dishId, qty }))];
  return { ...state, batches, shortfalls, sales };
}

/**
 * @param {State} state
 * @param {{ ingredientId: string, qty: number, expiresOn: string, unitCost: number }} payload
 * @returns {State}
 */
export function receive(state, { ingredientId, qty, expiresOn, unitCost }) {
  ingredientOf(state, ingredientId);
  if (!(qty > 0)) throw new RangeError(`Quantity must be positive, got ${qty}`);
  const seq = state.seq + 1;
  const batch = { id: `b-${seq}`, ingredientId, qty: Math.round(qty), expiresOn, unitCost };
  return { ...state, seq, batches: [...state.batches, batch] };
}

/**
 * @param {State} state
 * @param {{ batchId: string, qty: number }} payload
 * @returns {State}
 */
export function writeOff(state, { batchId, qty }) {
  const batches = state.batches
    .map((b) => (b.id === batchId ? { ...b, qty: b.qty - Math.min(b.qty, Math.max(0, qty)) } : b))
    .filter((b) => b.qty > 0);
  return { ...state, batches };
}

/**
 * Applies a stock count: stock becomes what was counted, and gaps big enough
 * to matter are kept as shortages. Missing stock is taken oldest first; extra
 * stock is added to the freshest batch.
 * @param {State} state
 * @param {{ counts: Record<string, number>, date: string }} payload
 * @returns {State}
 */
export function count(state, { counts, date }) {
  /** @type {Record<string, number>} */
  const expected = {};
  /** @type {Record<string, { price: number, unit: import('../types.js').BaseUnit }>} */
  const prices = {};
  for (const id of Object.keys(counts)) {
    const { price, unit } = ingredientOf(state, id);
    expected[id] = onHand(state.batches, id);
    prices[id] = { price, unit };
  }

  let { batches, seq } = state;
  for (const [id, counted] of Object.entries(counts)) {
    const missing = expected[id] - counted;
    if (missing > 0) {
      batches = consume(batches, id, missing).batches;
    } else if (missing < 0) {
      const freshest = batches.filter((b) => b.ingredientId === id).sort((a, b) => b.expiresOn.localeCompare(a.expiresOn))[0];
      if (freshest) {
        batches = batches.map((b) => (b === freshest ? { ...b, qty: b.qty - missing } : b));
      } else {
        const ingredient = ingredientOf(state, id);
        seq += 1;
        batches = [...batches, { id: `b-${seq}`, ingredientId: id, qty: -missing, expiresOn: addDays(date, ingredient.shelfLifeDays), unitCost: ingredient.price }];
      }
    }
  }

  const shortages = detectShortages(expected, counts, prices);
  return { ...state, batches, seq, counts: [...state.counts, { date, counts: { ...counts }, shortages }] };
}

/**
 * Puts surplus on the network. Offering the same batch again updates the offer.
 * @param {State} state
 * @param {{ ingredientId: string, qty: number, expiresOn: string, pricePerUnit: number, date: string }} payload
 * @returns {State}
 */
export function offerSurplus(state, { ingredientId, qty, expiresOn, pricePerUnit, date }) {
  const open = state.deals.find((d) => d.status === 'offered' && d.ingredientId === ingredientId && d.expiresOn === expiresOn);
  if (open) {
    return { ...state, deals: state.deals.map((d) => (d === open ? { ...d, qty, pricePerUnit } : d)) };
  }
  const seq = state.seq + 1;
  /** @type {import('../types.js').Deal} */
  const deal = { id: `deal-${seq}`, ingredientId, qty, expiresOn, pricePerUnit, status: 'offered', createdOn: date };
  return { ...state, seq, deals: [...state.deals, deal] };
}

/**
 * A partner took the offer: the stock leaves, the partner's need shrinks, and
 * the cost of what would have been thrown away counts as saved.
 * @param {State} state
 * @param {{ dealId: string, venueId: string, qty: number }} payload
 * @returns {State}
 */
export function acceptDeal(state, { dealId, venueId, qty }) {
  const deal = state.deals.find((d) => d.id === dealId);
  if (!deal || deal.status !== 'offered') throw new Error(`No open deal: ${dealId}`);
  const { unit, price } = ingredientOf(state, deal.ingredientId);
  const taken = consume(state.batches, deal.ingredientId, qty);
  const moved = qty - taken.shortfall;

  const neighbors = state.neighbors.map((n) => {
    const need = n.needs[deal.ingredientId];
    if (n.id !== venueId || !need) return n;
    return { ...n, needs: { ...n.needs, [deal.ingredientId]: { ...need, qty: Math.max(0, need.qty - moved) } } };
  });

  return {
    ...state,
    batches: taken.batches,
    neighbors,
    deals: state.deals.map((d) => (d.id === dealId ? { ...d, qty: moved, venueId, status: /** @type {const} */ ('accepted') } : d)),
    savedTyiyn: state.savedTyiyn + costOf(moved, unit, price),
  };
}

/**
 * @param {State} state
 * @param {{ ingredientId: string, qty: number, date: string }} payload
 * @returns {State}
 */
export function joinPurchase(state, { ingredientId, qty, date }) {
  const others = state.jointOrders.filter((o) => !(o.ingredientId === ingredientId && o.date === date));
  return { ...state, jointOrders: [...others, { ingredientId, qty, date }] };
}

export const ACTIONS = Object.freeze({ sell, receive, writeOff, count, offerSurplus, acceptDeal, joinPurchase });
