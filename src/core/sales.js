// @ts-check
import { addDays } from './dates.js';

/** @typedef {{ date: string, dishId: string, qty: number }} Sale portions of one dish sold on one day */
/** @typedef {import('./recipes.js').Recipes} Recipes */

/**
 * Sums a value per day for the `days` days before today, oldest first.
 * Today is left out: it is not over yet, so it would look like a slow day.
 * @param {Sale[]} sales
 * @param {string} todayIso
 * @param {number} days
 * @param {(sale: Sale) => number} valueOf
 * @returns {number[]}
 */
function dailySeries(sales, todayIso, days, valueOf) {
  const first = addDays(todayIso, -days);
  /** @type {Map<string, number>} */
  const byDate = new Map();
  for (const sale of sales) {
    if (sale.date >= first && sale.date < todayIso) {
      byDate.set(sale.date, (byDate.get(sale.date) ?? 0) + valueOf(sale));
    }
  }
  return Array.from({ length: days }, (_, i) => byDate.get(addDays(first, i)) ?? 0);
}

/**
 * Portions of one dish sold per day.
 * @param {Sale[]} sales
 * @param {string} dishId
 * @param {string} todayIso
 * @param {number} days
 */
export function dailyDishSales(sales, dishId, todayIso, days) {
  return dailySeries(sales, todayIso, days, (sale) => (sale.dishId === dishId ? sale.qty : 0));
}

/**
 * Base units of one ingredient used per day, by the techcards of the dishes sold.
 * @param {Sale[]} sales
 * @param {Recipes} recipes
 * @param {string} ingredientId
 * @param {string} todayIso
 * @param {number} days
 */
export function dailyIngredientUsage(sales, recipes, ingredientId, todayIso, days) {
  /** @type {Record<string, number>} */
  const perPortion = {};
  for (const [dishId, lines] of Object.entries(recipes)) {
    perPortion[dishId] = lines.reduce((sum, line) => (line.ingredientId === ingredientId ? sum + line.qty : sum), 0);
  }
  return dailySeries(sales, todayIso, days, (sale) => (perPortion[sale.dishId] ?? 0) * sale.qty);
}

/**
 * @param {Sale[]} sales
 * @param {string} fromIso first day, inclusive
 * @param {string} toIso last day, inclusive
 */
export function salesBetween(sales, fromIso, toIso) {
  return sales.filter((sale) => sale.date >= fromIso && sale.date <= toIso);
}
