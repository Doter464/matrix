import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rankPartners, WEIGHTS } from '../src/core/matching.js';
import { compareSuppliers, jointPurchase } from '../src/core/suppliers.js';
import { suggestOrder } from '../src/core/reorder.js';
import { explainProfitChange } from '../src/core/anticrisis.js';
import { parseCommand } from '../src/core/commands.js';

const TODAY = '2026-12-14';
const OFFER = { ingredientId: 'milk', qty: 11000, expiresOn: '2026-12-16', pricePerUnit: 6000 };
const milkNeed = (qty, dailyUsage) => ({ milk: { qty, dailyUsage, buyPrice: 7500 } });
const VENUES = [
  { id: 'far', distanceKm: 3.5, needs: milkNeed(12000, 4000) },
  { id: 'near', distanceKm: 1.2, needs: milkNeed(12000, 4000) },
  { id: 'no-milk', distanceKm: 0.5, needs: { coffee: { qty: 1000, dailyUsage: 300, buyPrice: 180000 } } },
  { id: 'slow', distanceKm: 1.0, needs: milkNeed(11000, 1000) },
];

test('rankPartners puts the closer of two equal venues first', () => {
  const ids = rankPartners(OFFER, VENUES, TODAY).map((p) => p.venueId);
  assert.ok(ids.indexOf('near') < ids.indexOf('far'), `order was ${ids}`);
});

test('rankPartners leaves out venues that do not need the ingredient', () => {
  const ids = rankPartners(OFFER, VENUES, TODAY).map((p) => p.venueId);
  assert.equal(ids.includes('no-milk'), false);
});

test('rankPartners marks a venue that cannot use the milk before it expires', () => {
  const slow = rankPartners(OFFER, VENUES, TODAY).find((p) => p.venueId === 'slow');
  assert.ok(slow && slow.parts.timing < 0.5, `timing ${slow?.parts.timing}`);
});

test('rankPartners score is exactly the weighted sum of its parts', () => {
  for (const partner of rankPartners(OFFER, VENUES, TODAY)) {
    const sum = Object.entries(WEIGHTS).reduce((acc, [key, weight]) => acc + weight * partner.parts[key], 0);
    assert.ok(Math.abs(sum - partner.score) < 1e-9, `${partner.venueId}: ${sum} vs ${partner.score}`);
  }
});

test('rankPartners offers each venue at most what it needs', () => {
  const venues = [{ id: 'small', distanceKm: 1, needs: milkNeed(4000, 1500) }];
  const [partner] = rankPartners(OFFER, venues, TODAY);
  assert.equal(partner.takeQty, 4000);
  assert.ok(Math.abs(partner.parts.need - 4000 / 11000) < 1e-9);
});

const QUOTES = [
  { supplierId: 'late-cheap', pricePerUnit: 6000, deliveryFee: 0, leadDays: 3, reliability: 0.85, minQty: 0 },
  { supplierId: 'regular', pricePerUnit: 7500, deliveryFee: 0, leadDays: 1, reliability: 0.95, minQty: 0 },
  { supplierId: 'bulk', pricePerUnit: 7200, deliveryFee: 0, leadDays: 1, reliability: 0.9, minQty: 20000 },
];

test('compareSuppliers ranks a cheaper supplier that arrives too late last', () => {
  const ranked = compareSuppliers(QUOTES, 10000, 'ml', 2);
  assert.deepEqual(ranked.map((r) => r.supplierId), ['regular', 'bulk', 'late-cheap']);
  assert.equal(ranked[2].onTime, false);
});

test('compareSuppliers raises the order to the supplier minimum', () => {
  const bulk = compareSuppliers(QUOTES, 10000, 'ml', 2).find((r) => r.supplierId === 'bulk');
  assert.equal(bulk?.orderQty, 20000);
  assert.equal(bulk?.totalTyiyn, 144000);
});

test('jointPurchase: three cafés ordering 10 L each reach the 30 L price', () => {
  const tiers = [
    { minQty: 30000, pricePerUnit: 6200 },
    { minQty: 0, pricePerUnit: 7500 },
    { minQty: 20000, pricePerUnit: 6800 },
  ];
  const orders = [{ venueId: 'a', qty: 10000 }, { venueId: 'b', qty: 10000 }, { venueId: 'c', qty: 10000 }];
  const result = jointPurchase(orders, tiers, 'ml');
  assert.equal(result.totalQty, 30000);
  assert.equal(result.tierPrice, 6200);
  assert.deepEqual(result.perVenue[0], { venueId: 'a', qty: 10000, costTyiyn: 62000, soloCostTyiyn: 75000, savingsTyiyn: 13000 });
  assert.ok(result.perVenue.every((v) => v.savingsTyiyn > 0));
});

test('suggestOrder covers lead time plus safety days minus stock on hand', () => {
  assert.equal(suggestOrder({ onHand: 2000, dailyForecast: [1000, 1000, 1000, 1000], leadDays: 2, safetyDays: 1 }), 1000);
  assert.equal(suggestOrder({ onHand: 9000, dailyForecast: [1000, 1000, 1000], leadDays: 1, safetyDays: 1 }), 0);
  assert.equal(suggestOrder({ onHand: 0, dailyForecast: [333.4, 333.4], leadDays: 1, safetyDays: 1 }), 667);
});

const PREV = { revenueTyiyn: 10_000_000, foodCostTyiyn: 3_000_000, foodCostAtPrevPricesTyiyn: 3_000_000, writeOffTyiyn: 200_000, shortageTyiyn: 100_000 };
const CURR = { revenueTyiyn: 10_100_000, foodCostTyiyn: 3_200_000, foodCostAtPrevPricesTyiyn: 3_030_000, writeOffTyiyn: 400_000, shortageTyiyn: 250_000 };

test('explainProfitChange causes add up exactly to the profit change', () => {
  const result = explainProfitChange(PREV, CURR);
  assert.equal(result.totalTyiyn, -450_000);
  assert.equal(result.causes.reduce((sum, c) => sum + c.amountTyiyn, 0), result.totalTyiyn);
});

test('explainProfitChange lists the worst causes first, each with an action', () => {
  const { causes } = explainProfitChange(PREV, CURR);
  assert.deepEqual(causes.slice(0, 3).map((c) => c.key).sort(), ['shortages', 'supplierPrices', 'writeOffs']);
  assert.deepEqual(causes[0], { key: 'writeOffs', amountTyiyn: -200_000, action: 'markdown-or-network' });
  assert.equal(causes.find((c) => c.key === 'supplierPrices')?.amountTyiyn, -170_000);
  assert.equal(causes.find((c) => c.key === 'revenue')?.amountTyiyn, 100_000);
});

const INGREDIENTS = [
  { id: 'milk', unit: 'ml', names: { en: ['milk'], ru: ['молок'] } },
  { id: 'oat', unit: 'ml', names: { en: ['oat milk', 'oat'], ru: ['овсян'] } },
  { id: 'coffee', unit: 'g', names: { en: ['coffee'], ru: ['кофе', 'зерн'] } },
  { id: 'cream', unit: 'ml', names: { en: ['cream'], ru: ['сливк', 'сливок'] } },
  { id: 'croissant', unit: 'pcs', names: { en: ['croissant'], ru: ['круассан'] } },
  { id: 'tea', unit: 'g', names: { en: ['tea'], ru: ['чай', 'чая'] } },
];

test('parseCommand understands a Russian stock question', () => {
  assert.deepEqual(parseCommand('Сколько осталось молока?', INGREDIENTS), { intent: 'stock', ingredientId: 'milk' });
});

test('parseCommand understands an English stock question', () => {
  assert.deepEqual(parseCommand('How much milk is left', INGREDIENTS), { intent: 'stock', ingredientId: 'milk' });
});

test('parseCommand reads a Russian delivery in litres', () => {
  assert.deepEqual(parseCommand('добавь 10 литров молока', INGREDIENTS), { intent: 'add', ingredientId: 'milk', qty: 10000, unit: 'ml' });
});

test('parseCommand reads an English delivery in kilograms', () => {
  assert.deepEqual(parseCommand('add 2.5 kg coffee', INGREDIENTS), { intent: 'add', ingredientId: 'coffee', qty: 2500, unit: 'g' });
});

test('parseCommand parses comma decimals and units', () => {
  assert.deepEqual(parseCommand('принял 1,5 литра сливок', INGREDIENTS), { intent: 'add', ingredientId: 'cream', qty: 1500, unit: 'ml' });
});

test('parseCommand reads a bare number in the ingredient\'s own unit', () => {
  assert.deepEqual(parseCommand('добавь 12 круассанов', INGREDIENTS), { intent: 'add', ingredientId: 'croissant', qty: 12, unit: 'pcs' });
  assert.deepEqual(parseCommand('add 3 milk', INGREDIENTS), { intent: 'add', ingredientId: 'milk', qty: 3000, unit: 'ml' });
});

test('parseCommand prefers the longest ingredient name and whole-word starts', () => {
  assert.deepEqual(parseCommand('how much oat milk is left', INGREDIENTS), { intent: 'stock', ingredientId: 'oat' });
  assert.deepEqual(parseCommand('how much is left instead', INGREDIENTS), { intent: 'stock' });
});

test('parseCommand reads Russian "овсяного молока" as oat milk, not milk', () => {
  assert.deepEqual(parseCommand('добавь 2 литра овсяного молока', INGREDIENTS), { intent: 'add', ingredientId: 'oat', qty: 2000, unit: 'ml' });
  assert.deepEqual(parseCommand('сколько осталось овсяного молока', INGREDIENTS), { intent: 'stock', ingredientId: 'oat' });
});

test('parseCommand reads thousands separators, not decimals', () => {
  assert.deepEqual(parseCommand('add 1,500 ml of milk', INGREDIENTS), { intent: 'add', ingredientId: 'milk', qty: 1500, unit: 'ml' });
  assert.deepEqual(parseCommand('add 2,000 grams of coffee', INGREDIENTS), { intent: 'add', ingredientId: 'coffee', qty: 2000, unit: 'g' });
  assert.deepEqual(parseCommand('добавь 1 500 мл молока', INGREDIENTS), { intent: 'add', ingredientId: 'milk', qty: 1500, unit: 'ml' });
  assert.deepEqual(parseCommand('добавь 1 500 мл молока', INGREDIENTS), { intent: 'add', ingredientId: 'milk', qty: 1500, unit: 'ml' });
  assert.deepEqual(parseCommand('принял 1,5 литра сливок', INGREDIENTS), { intent: 'add', ingredientId: 'cream', qty: 1500, unit: 'ml' });
});

test('parseCommand does not read "лимона" as litres', () => {
  assert.deepEqual(parseCommand('добавь 2 лимона', INGREDIENTS), { intent: 'add' });
});

test('parseCommand recognises expiry, sales and unknown requests', () => {
  assert.deepEqual(parseCommand('какие продукты истекают', INGREDIENTS), { intent: 'expiring' });
  assert.deepEqual(parseCommand("show today's sales", INGREDIENTS), { intent: 'sales' });
  assert.deepEqual(parseCommand('сколько продаж сегодня', INGREDIENTS), { intent: 'sales' });
  assert.deepEqual(parseCommand('hello', INGREDIENTS), { intent: 'unknown' });
});
