import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDemoState, DEMO_VERSION } from '../src/data/demo.js';
import { SOURCES } from '../src/data/sources.js';
import { COMPETITORS, ROWS } from '../src/data/competitors.js';
import { projectedSurplus } from '../src/core/inventory.js';
import { explainProfitChange } from '../src/core/anticrisis.js';
import { backtestMany, fitHoltWinters, forecast } from '../src/core/forecast.js';
import { rankPartners } from '../src/core/matching.js';
import { dailyDishSales, dailyIngredientUsage } from '../src/core/sales.js';
import { addDays } from '../src/core/dates.js';

const TODAY = '2026-12-14';
const state = createDemoState({ today: TODAY });

test('demo state is the same every time for the same seed and day', () => {
  assert.deepEqual(createDemoState({ today: TODAY }), state);
  assert.equal(state.version, DEMO_VERSION);
  assert.equal(state.createdOn, TODAY);
});

test('demo has 90 days of sales history ending yesterday', () => {
  const dates = [...new Set(state.sales.map((s) => s.date))].sort();
  assert.equal(dates.length, 90);
  assert.equal(dates[0], '2026-09-15');
  assert.equal(dates.at(-1), '2026-12-13');
});

test('demo plants 20 L of milk that expires in two days', () => {
  const event = state.batches.find((b) => b.ingredientId === 'milk' && b.qty === 20000);
  assert.equal(event?.expiresOn, '2026-12-16');
});

test('every techcard uses known ingredients and every dish has one', () => {
  const ingredientIds = new Set(state.ingredients.map((i) => i.id));
  for (const dish of state.dishes) {
    const recipe = state.recipes[dish.id];
    assert.ok(recipe && recipe.length > 0, `no techcard for ${dish.id}`);
    for (const line of recipe) assert.ok(ingredientIds.has(line.ingredientId), `${dish.id} uses unknown ${line.ingredientId}`);
  }
});

// The demo's sales depend on which weekday "today" is, so the story is checked
// for all seven variants a visitor can meet.
const WEEK_OF_DEMOS = Array.from({ length: 7 }, (_, i) => {
  const today = addDays(TODAY, i);
  return { today, demo: createDemoState({ today }) };
});

/** @param {{ today: string, demo: ReturnType<typeof createDemoState> }} variant */
function milkSurplus({ today, demo }) {
  const usage = dailyIngredientUsage(demo.sales, demo.recipes, 'milk', today, 90);
  return projectedSurplus(demo.batches, 'milk', forecast(fitHoltWinters(usage), 7), today);
}

test('most, but not all, of the 20 L event milk is forecast to go unused, on any weekday', () => {
  for (const variant of WEEK_OF_DEMOS) {
    const { qty, items } = milkSurplus(variant);
    assert.ok(qty >= 8000 && qty <= 16000, `${variant.today}: surplus ${qty}`);
    assert.deepEqual(items.map((i) => i.batchId), ['b-milk-event']);
  }
});

test('the closest neighbour that needs milk ranks first for the surplus', () => {
  const offer = { ingredientId: 'milk', qty: milkSurplus(WEEK_OF_DEMOS[0]).qty, expiresOn: '2026-12-16', pricePerUnit: 6000 };
  assert.equal(rankPartners(offer, state.neighbors, TODAY)[0].venueId, 'n1');
});

test('the anti-crisis story: profit fell, and milk prices, write-offs and shortages are among the causes', () => {
  for (const { today, demo } of WEEK_OF_DEMOS) {
    const { totalTyiyn, causes } = explainProfitChange(demo.periods.prev, demo.periods.curr);
    const amount = (key) => causes.find((c) => c.key === key)?.amountTyiyn ?? 0;
    assert.ok(totalTyiyn < 0, `${today}: profit change ${totalTyiyn}`);
    for (const key of ['supplierPrices', 'writeOffs', 'shortages']) {
      assert.ok(amount(key) < 0, `${today}: ${key} = ${amount(key)}`);
    }
  }
});

test('Holt-Winters beats "same day last week" across the whole menu, on any weekday', () => {
  for (const { today, demo } of WEEK_OF_DEMOS) {
    const result = backtestMany(demo.dishes.map((dish) => dailyDishSales(demo.sales, dish.id, today, 90)));
    assert.ok(result.model.wape < result.baseline.wape, `${today}: model ${result.model.wape} vs baseline ${result.baseline.wape}`);
  }
});

test('the comparison covers iiko, Poster and r_keeper on every row', () => {
  assert.deepEqual(COMPETITORS.map((c) => c.id), ['iiko', 'poster', 'rkeeper']);
  for (const competitor of COMPETITORS) {
    assert.deepEqual(Object.keys(competitor.cells).sort(), [...ROWS].sort(), competitor.id);
  }
});

test('every yes or partial competitor cell links its source; nothing is claimed as missing', () => {
  for (const competitor of COMPETITORS) {
    for (const [row, cell] of Object.entries(competitor.cells)) {
      assert.ok(['yes', 'partial', 'no-public'].includes(cell.value), `${competitor.id}.${row}: ${cell.value}`);
      if (cell.value === 'no-public') continue;
      assert.match(cell.sourceUrl ?? '', /^https:\/\//, `${competitor.id}.${row} has no source`);
      if (cell.value === 'partial') assert.ok(cell.noteKey?.startsWith('compare.note.'), `${competitor.id}.${row} needs a note`);
    }
  }
});

test('every source has a label key and an https link; a stated year is recent', () => {
  assert.equal(SOURCES.length, 6);
  for (const source of SOURCES) {
    assert.match(source.url, /^https:\/\//);
    assert.ok(source.labelKey.startsWith('source.'));
    if (source.year !== undefined) assert.ok(source.year >= 2023);
  }
});
