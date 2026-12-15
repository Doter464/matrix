import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, dayOfWeek } from '../src/core/dates.js';
import { dailyDishSales, dailyIngredientUsage, salesBetween } from '../src/core/sales.js';

test('addDays crosses month and year boundaries', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('dayOfWeek: 14 December 2026 is a Monday', () => {
  assert.equal(dayOfWeek('2026-12-14'), 1);
});

const SALES = [
  { date: '2026-12-12', dishId: 'latte', qty: 3 },
  { date: '2026-12-13', dishId: 'latte', qty: 4 },
  { date: '2026-12-13', dishId: 'latte', qty: 1 },
  { date: '2026-12-13', dishId: 'cappuccino', qty: 2 },
  { date: '2026-12-14', dishId: 'latte', qty: 9 },
];
const RECIPES = {
  latte: [{ ingredientId: 'milk', qty: 250 }],
  cappuccino: [{ ingredientId: 'milk', qty: 180 }, { ingredientId: 'coffee', qty: 18 }],
};

test('dailyDishSales returns one value per day before today, oldest first', () => {
  assert.deepEqual(dailyDishSales(SALES, 'latte', '2026-12-14', 3), [0, 3, 5]);
});

test('dailyIngredientUsage converts dishes sold into ingredient use per day', () => {
  assert.deepEqual(dailyIngredientUsage(SALES, RECIPES, 'milk', '2026-12-14', 3), [0, 750, 1610]);
  assert.deepEqual(dailyIngredientUsage(SALES, RECIPES, 'coffee', '2026-12-14', 2), [0, 36]);
});

test('salesBetween keeps sales from the first date through the last, inclusive', () => {
  assert.equal(salesBetween(SALES, '2026-12-13', '2026-12-14').length, 4);
});
