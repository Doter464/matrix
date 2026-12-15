import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ingredientUsage } from '../src/core/recipes.js';
import { consume, onHand, daysUntil, expiringWithin, projectedSurplus } from '../src/core/inventory.js';
import { detectShortages } from '../src/core/shortages.js';
import { suggestMarkdown } from '../src/core/pricing.js';

const RECIPES = {
  cappuccino: [{ ingredientId: 'milk', qty: 180 }, { ingredientId: 'coffee', qty: 18 }],
  latte: [{ ingredientId: 'milk', qty: 250 }, { ingredientId: 'coffee', qty: 18 }],
};

/** @returns {import('../src/core/inventory.js').Batch[]} */
const milkBatches = () => [
  { id: 'b-late', ingredientId: 'milk', qty: 5000, expiresOn: '2026-12-20', unitCost: 7500 },
  { id: 'b-early', ingredientId: 'milk', qty: 3000, expiresOn: '2026-12-16', unitCost: 7500 },
  { id: 'b-coffee', ingredientId: 'coffee', qty: 1000, expiresOn: '2027-03-01', unitCost: 180000 },
];

test('ingredientUsage multiplies techcards by dishes sold', () => {
  const usage = ingredientUsage([{ dishId: 'cappuccino', qty: 2 }, { dishId: 'latte', qty: 1 }], RECIPES);
  assert.deepEqual(usage, { milk: 610, coffee: 54 });
});

test('ingredientUsage rejects an unknown dish', () => {
  assert.throws(() => ingredientUsage([{ dishId: 'pizza', qty: 1 }], RECIPES), /Unknown dish: pizza/);
});

test('onHand sums only the requested ingredient', () => {
  assert.equal(onHand(milkBatches(), 'milk'), 8000);
});

test('consume takes the earliest-expiring batch first (FEFO)', () => {
  const result = consume(milkBatches(), 'milk', 4000);
  assert.deepEqual(result.taken, [{ batchId: 'b-early', qty: 3000 }, { batchId: 'b-late', qty: 1000 }]);
  assert.equal(result.shortfall, 0);
  assert.equal(result.batches.find((b) => b.id === 'b-early'), undefined);
  assert.equal(result.batches.find((b) => b.id === 'b-late')?.qty, 4000);
  assert.equal(result.batches.find((b) => b.id === 'b-coffee')?.qty, 1000);
});

test('consume reports a shortfall and never goes negative', () => {
  const result = consume(milkBatches(), 'milk', 10000);
  assert.equal(result.shortfall, 2000);
  assert.equal(onHand(result.batches, 'milk'), 0);
  assert.ok(result.batches.every((b) => b.qty > 0));
});

test('consume does not mutate its input', () => {
  const input = milkBatches();
  const before = structuredClone(input);
  consume(input, 'milk', 4000);
  assert.deepEqual(input, before);
});

test('daysUntil counts calendar days', () => {
  assert.equal(daysUntil('2026-12-16', '2026-12-14'), 2);
  assert.equal(daysUntil('2027-01-01', '2026-12-31'), 1);
  assert.equal(daysUntil('2026-12-13', '2026-12-14'), -1);
});

test('expiringWithin lists batches expiring in the window, soonest first', () => {
  const batches = [...milkBatches(), { id: 'b-old', ingredientId: 'cream', qty: 500, expiresOn: '2026-12-15', unitCost: 32000 }];
  const ids = expiringWithin(batches, '2026-12-14', 2).map((b) => b.id);
  assert.deepEqual(ids, ['b-old', 'b-early']);
});

test('projectedSurplus: 20 L expiring in 2 days with 3 L a day leaves 11 L', () => {
  const batches = [{ id: 'event', ingredientId: 'milk', qty: 20000, expiresOn: '2026-12-16', unitCost: 7500 }];
  const surplus = projectedSurplus(batches, 'milk', [3000, 3000, 3000, 3000], '2026-12-14');
  assert.equal(surplus.qty, 11000);
  assert.deepEqual(surplus.items, [{ batchId: 'event', qty: 11000, expiresOn: '2026-12-16' }]);
});

test('projectedSurplus uses the older batch first and keeps the fresh one', () => {
  const batches = [
    { id: 'fresh', ingredientId: 'milk', qty: 10000, expiresOn: '2026-12-20', unitCost: 7500 },
    { id: 'event', ingredientId: 'milk', qty: 20000, expiresOn: '2026-12-16', unitCost: 7500 },
  ];
  const usage = Array.from({ length: 7 }, () => 3000);
  const surplus = projectedSurplus(batches, 'milk', usage, '2026-12-14');
  assert.equal(surplus.qty, 11000);
  assert.deepEqual(surplus.items.map((i) => i.batchId), ['event']);
});

test('detectShortages reports a 6% milk variance with its value', () => {
  const prices = { milk: { price: 7500, unit: /** @type {const} */ ('ml') } };
  const result = detectShortages({ milk: 40000 }, { milk: 37600 }, prices);
  assert.deepEqual(result, [{ ingredientId: 'milk', expected: 40000, counted: 37600, variance: 2400, variancePct: 0.06, valueTyiyn: 18000 }]);
});

test('detectShortages ignores variances under the thresholds', () => {
  const prices = { milk: { price: 7500, unit: /** @type {const} */ ('ml') } };
  assert.deepEqual(detectShortages({ milk: 10000 }, { milk: 9900 }, prices), []);
  assert.deepEqual(detectShortages({ milk: 10000 }, { milk: 10400 }, prices), []);
});

test('suggestMarkdown: 1 day left and most of it surplus gives 40%', () => {
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 4500, surplusQty: 6, stockQty: 10, daysLeft: 1 }),
    { discountPct: 40, newPrice: 7200, reason: 'expires-soon-high' });
});

test('suggestMarkdown: 2 days left with a small surplus gives 15%', () => {
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 4500, surplusQty: 2, stockQty: 10, daysLeft: 2 }),
    { discountPct: 15, newPrice: 10200, reason: 'expires-soon' });
});

test('suggestMarkdown: slow movers far from expiry get 10% or nothing', () => {
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 4500, surplusQty: 4, stockQty: 10, daysLeft: 5 }),
    { discountPct: 10, newPrice: 10800, reason: 'slow-mover' });
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 4500, surplusQty: 1, stockQty: 10, daysLeft: 5 }),
    { discountPct: 0, newPrice: 12000, reason: 'none' });
});

test('suggestMarkdown never discounts below cost unless the item is already expiring today', () => {
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 11000, surplusQty: 6, stockQty: 10, daysLeft: 1 }),
    { discountPct: 8, newPrice: 11000, reason: 'expires-soon-high' });
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 11000, surplusQty: 6, stockQty: 10, daysLeft: 0 }),
    { discountPct: 50, newPrice: 6000, reason: 'expired-salvage' });
});

test('suggestMarkdown with no surplus suggests nothing', () => {
  assert.deepEqual(
    suggestMarkdown({ price: 12000, unitCost: 4500, surplusQty: 0, stockQty: 10, daysLeft: 0 }),
    { discountPct: 0, newPrice: 12000, reason: 'none' });
});
