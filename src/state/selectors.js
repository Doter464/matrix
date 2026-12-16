// @ts-check
// Read-only views of the state for the screens. Forecasts are cached per
// sales history, so re-rendering a screen does not refit the models.

import { onHand, projectedSurplus, expiringWithin, daysUntil } from '../core/inventory.js';
import { fitHoltWinters, forecast, backtest, backtestMany } from '../core/forecast.js';
import { dailyDishSales, dailyIngredientUsage, salesBetween } from '../core/sales.js';
import { ingredientUsage } from '../core/recipes.js';
import { rankPartners } from '../core/matching.js';
import { compareSuppliers, jointPurchase } from '../core/suppliers.js';
import { suggestOrder } from '../core/reorder.js';
import { explainProfitChange } from '../core/anticrisis.js';
import { suggestMarkdown } from '../core/pricing.js';
import { addDays } from '../core/dates.js';
import { costOf } from '../core/money.js';
import { ingredientOf, dishOf } from './lookup.js';

/** @typedef {import('../types.js').State} State */

/** Days of sales history the models learn from. */
const HISTORY_DAYS = 90;
/** Days ahead the forecasts look. */
const HORIZON_DAYS = 14;
/** Stock expiring within this many days is flagged on the Today screen. */
const EXPIRY_ALERT_DAYS = 2;
/** Days from order to delivery assumed when planning purchases. */
const LEAD_DAYS = 1;
/** Surplus goes to the network at this share of what the café paid. */
const ASK_SHARE = 0.8;
/** Smaller surplus is not worth a trip across town (100 som at cost). */
const MIN_OFFER_TYIYN = 10000;

/** @param {number[]} values */
const sum = (values) => values.reduce((total, v) => total + v, 0);

/** @type {WeakMap<object, Map<string, unknown>>} */
const cache = new WeakMap();

/**
 * Caches a value for as long as the sales history is unchanged.
 * @template T
 * @param {State} state
 * @param {string} key
 * @param {() => T} compute
 * @returns {T}
 */
function memo(state, key, compute) {
  let entries = cache.get(state.sales);
  if (!entries) {
    entries = new Map();
    cache.set(state.sales, entries);
  }
  if (!entries.has(key)) entries.set(key, compute());
  return /** @type {T} */ (entries.get(key));
}

/**
 * Forecast use of an ingredient from today on. Today's sales so far are
 * already off the shelf, so they are taken out of today's forecast.
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 * @returns {number[]}
 */
export function usageForecast(state, ingredientId, today) {
  return memo(state, `usage:${ingredientId}:${today}`, () => {
    const history = dailyIngredientUsage(state.sales, state.recipes, ingredientId, today, HISTORY_DAYS);
    const days = forecast(fitHoltWinters(history), HORIZON_DAYS);
    const usedToday = ingredientUsage(salesBetween(state.sales, today, today), state.recipes)[ingredientId] ?? 0;
    days[0] = Math.max(0, days[0] - usedToday);
    return days;
  });
}

/**
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
export function surplusFor(state, ingredientId, today) {
  return projectedSurplus(state.batches, ingredientId, usageForecast(state, ingredientId, today), today);
}

/**
 * Stock that expires by the last surplus date, split into what the forecast
 * uses before then and what it does not. Nothing is at risk without surplus.
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
export function expiringSplit(state, ingredientId, today) {
  const { unit } = ingredientOf(state, ingredientId);
  const surplus = surplusFor(state, ingredientId, today);
  if (surplus.qty === 0) return { unit, expiresOn: undefined, atRisk: 0, used: 0, surplus: 0 };
  const expiresOn = surplus.items.reduce((latest, item) => (item.expiresOn > latest ? item.expiresOn : latest), today);
  const atRisk = sum(state.batches
    .filter((b) => b.ingredientId === ingredientId && b.expiresOn <= expiresOn && daysUntil(b.expiresOn, today) >= 0)
    .map((b) => b.qty));
  return { unit, expiresOn, atRisk, used: Math.max(0, atRisk - surplus.qty), surplus: surplus.qty };
}

/**
 * Whole days the stock lasts at the forecast rate (the horizon length if longer).
 * @param {number} stock
 * @param {number[]} dailyForecast
 */
function daysOfCover(stock, dailyForecast) {
  let left = stock;
  for (let day = 0; day < dailyForecast.length; day += 1) {
    left -= dailyForecast[day];
    if (left < 0) return day;
  }
  return dailyForecast.length;
}

/**
 * @typedef {{ kind: 'expiring', ingredientId: string, qty: number, daysLeft: number }
 *   | { kind: 'low', ingredientId: string, qty: number, daysLeft: number }
 *   | { kind: 'shortage', ingredientId: string, qty: number, valueTyiyn: number }} Alert
 */

/**
 * What needs attention this morning: stock about to expire, stock that will
 * not last until the next delivery, and gaps found by the latest count.
 * @param {State} state
 * @param {string} today
 * @returns {Alert[]}
 */
export function todayAlerts(state, today) {
  /** @type {Alert[]} */
  const alerts = [];

  /** @type {Map<string, { qty: number, daysLeft: number }>} */
  const expiring = new Map();
  for (const batch of expiringWithin(state.batches, today, EXPIRY_ALERT_DAYS)) {
    const seen = expiring.get(batch.ingredientId) ?? { qty: 0, daysLeft: Infinity };
    expiring.set(batch.ingredientId, { qty: seen.qty + batch.qty, daysLeft: Math.min(seen.daysLeft, daysUntil(batch.expiresOn, today)) });
  }
  for (const [ingredientId, { qty, daysLeft }] of expiring) alerts.push({ kind: 'expiring', ingredientId, qty, daysLeft });

  for (const ingredient of state.ingredients) {
    const stock = onHand(state.batches, ingredient.id);
    const dailyForecast = usageForecast(state, ingredient.id, today);
    const neededUntilDelivery = sum(dailyForecast.slice(0, LEAD_DAYS + 1));
    if (neededUntilDelivery > 0 && stock < neededUntilDelivery) {
      alerts.push({ kind: 'low', ingredientId: ingredient.id, qty: stock, daysLeft: daysOfCover(stock, dailyForecast) });
    }
  }

  for (const shortage of state.counts.at(-1)?.shortages ?? []) {
    alerts.push({ kind: 'shortage', ingredientId: shortage.ingredientId, qty: shortage.variance, valueTyiyn: shortage.valueTyiyn });
  }
  return alerts;
}

/**
 * Surplus worth offering to the network: stock the forecast says will expire
 * unused, for ingredients some neighbour is about to buy.
 * @param {State} state
 * @param {string} today
 */
export function surplusOffers(state, today) {
  return state.ingredients.flatMap((ingredient) => {
    const wanted = state.neighbors.some((n) => (n.needs[ingredient.id]?.qty ?? 0) > 0);
    if (!wanted) return [];
    const surplus = surplusFor(state, ingredient.id, today);
    if (costOf(surplus.qty, ingredient.unit, ingredient.price) < MIN_OFFER_TYIYN) return [];
    const offer = {
      ingredientId: ingredient.id,
      qty: surplus.qty,
      expiresOn: surplus.items[0].expiresOn,
      pricePerUnit: Math.round(ingredient.price * ASK_SHARE),
    };
    const open = state.deals.find((d) => d.status === 'offered' && d.ingredientId === ingredient.id && d.expiresOn === offer.expiresOn);
    return [{ ...offer, dealId: open?.id, partners: rankPartners(offer, state.neighbors, today) }];
  });
}

/**
 * @param {State} state
 * @param {string} today
 */
export function kpis(state, today) {
  const priceOf = Object.fromEntries(state.dishes.map((d) => [d.id, d.price]));
  /** @param {string} date */
  const revenueOn = (date) => sum(salesBetween(state.sales, date, date).map((s) => s.qty * priceOf[s.dishId]));
  const { curr } = state.periods;
  return {
    revenueTodayTyiyn: revenueOn(today),
    revenueYesterdayTyiyn: revenueOn(addDays(today, -1)),
    foodCostPct: curr.revenueTyiyn > 0 ? curr.foodCostTyiyn / curr.revenueTyiyn : 0,
    savedTyiyn: state.savedTyiyn,
  };
}

/**
 * Last two weeks of a dish's sales, the next two weeks forecast, and the
 * model's backtest error next to the "same day last week" baseline.
 * @param {State} state
 * @param {string} dishId
 * @param {string} today
 */
export function dishForecast(state, dishId, today) {
  return memo(state, `dish:${dishId}:${today}`, () => {
    const series = dailyDishSales(state.sales, dishId, today, HISTORY_DAYS);
    const check = backtest(series);
    return {
      history: series.slice(-HORIZON_DAYS),
      forecast: forecast(fitHoltWinters(series), HORIZON_DAYS),
      wape: check.model.wape,
      baselineWape: check.baseline.wape,
    };
  });
}

/**
 * Forecast error across the whole menu, pooled over dishes.
 * @param {State} state
 * @param {string} today
 */
export function menuAccuracy(state, today) {
  return memo(state, `menu:${today}`, () => {
    const result = backtestMany(state.dishes.map((dish) => dailyDishSales(state.sales, dish.id, today, HISTORY_DAYS)));
    return { wape: result.model.wape, baselineWape: result.baseline.wape };
  });
}

/**
 * Purchase plan for one ingredient. Stock is ordered for about a third of its
 * shelf life ahead, between 2 days and 2 weeks, so perishables are bought often
 * and dry goods in bulk.
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
export function ingredientPlan(state, ingredientId, today) {
  const ingredient = ingredientOf(state, ingredientId);
  const dailyForecast = usageForecast(state, ingredientId, today);
  const stock = onHand(state.batches, ingredientId);
  const usableStock = stock - surplusFor(state, ingredientId, today).qty;
  const coverDays = Math.min(14, Math.max(2, Math.round(ingredient.shelfLifeDays / 3)));
  const suggestedQty = suggestOrder({ onHand: usableStock, dailyForecast, leadDays: LEAD_DAYS, safetyDays: coverDays });
  const regularQty = Math.ceil(sum(dailyForecast.slice(0, LEAD_DAYS + coverDays)));
  const daysUntilNeeded = daysOfCover(usableStock, dailyForecast);
  const quotes = state.suppliers.flatMap((s) => (s.quotes[ingredientId] ? [{ supplierId: s.id, ...s.quotes[ingredientId] }] : []));
  return {
    ingredientId,
    unit: ingredient.unit,
    onHand: stock,
    dailyForecast,
    coverDays,
    suggestedQty,
    regularQty,
    daysUntilNeeded,
    suppliers: compareSuppliers(quotes, suggestedQty || regularQty, ingredient.unit, daysUntilNeeded),
  };
}

/**
 * A joint order with the neighbours who are about to buy the same thing,
 * sized at the café's regular order.
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
export function jointPurchaseOffer(state, ingredientId, today) {
  const { unit, regularQty } = ingredientPlan(state, ingredientId, today);
  const joinedOrder = state.jointOrders.find((o) => o.ingredientId === ingredientId && o.date === today);
  const myQty = joinedOrder?.qty ?? regularQty;
  const orders = [
    { venueId: 'me', qty: myQty },
    ...state.neighbors.flatMap((n) => ((n.needs[ingredientId]?.qty ?? 0) > 0 ? [{ venueId: n.id, qty: n.needs[ingredientId].qty }] : [])),
  ];
  const result = jointPurchase(orders, state.priceTiers[ingredientId] ?? [], unit);
  const mine = /** @type {(typeof result.perVenue)[number]} */ (result.perVenue.find((v) => v.venueId === 'me'));
  return { ...result, ingredientId, unit, mine, joined: Boolean(joinedOrder) };
}

/**
 * What each dish costs to make by its techcard, and what is left of the price.
 * @param {State} state
 */
export function recipeCosts(state) {
  return state.dishes.map((dish) => {
    const lines = state.recipes[dish.id].map(({ ingredientId, qty }) => {
      const { unit, price } = ingredientOf(state, ingredientId);
      return { ingredientId, qty, unit, costTyiyn: costOf(qty, unit, price) };
    });
    const costTyiyn = sum(lines.map((line) => line.costTyiyn));
    return {
      dishId: dish.id,
      priceTyiyn: dish.price,
      costTyiyn,
      margin: dish.price > 0 ? (dish.price - costTyiyn) / dish.price : 0,
      lines,
    };
  });
}

/**
 * @typedef {'out' | 'risk' | 'soon' | 'fresh'} StockState
 *   out: nothing on hand; risk: expired, or the forecast says some will expire
 *   unused; soon: the oldest batch expires within two days; fresh: otherwise
 */

/**
 * One row per ingredient for the Stock screen, batches oldest first.
 * @param {State} state
 * @param {string} today
 */
export function stockRows(state, today) {
  return state.ingredients.map((ingredient) => {
    const batches = state.batches
      .filter((b) => b.ingredientId === ingredient.id)
      .sort((a, b) => a.expiresOn.localeCompare(b.expiresOn));
    const stock = onHand(state.batches, ingredient.id);
    const daysLeft = batches.length > 0 ? daysUntil(batches[0].expiresOn, today) : null;
    const surplusQty = stock > 0 ? surplusFor(state, ingredient.id, today).qty : 0;
    /** @type {StockState} */
    let stockState = 'fresh';
    if (stock === 0 || daysLeft === null) stockState = 'out';
    else if (daysLeft <= 0 || surplusQty > 0) stockState = 'risk';
    else if (daysLeft <= EXPIRY_ALERT_DAYS) stockState = 'soon';
    return { ingredientId: ingredient.id, unit: ingredient.unit, onHand: stock, daysLeft, surplusQty, state: stockState, batches };
  });
}

/** @param {State} state */
export function profitExplanation(state) {
  return explainProfitChange(state.periods.prev, state.periods.curr);
}

/**
 * Discounts for ready-made items (sold as bought, like croissants) that the
 * forecast says will not sell before they expire.
 * @param {State} state
 * @param {string} today
 */
export function markdownSuggestions(state, today) {
  return state.dishes.flatMap((dish) => {
    const recipe = state.recipes[dish.id];
    if (recipe.length !== 1) return [];
    const ingredient = ingredientOf(state, recipe[0].ingredientId);
    if (ingredient.unit !== 'pcs') return [];
    const surplus = surplusFor(state, ingredient.id, today);
    if (surplus.qty <= 0) return [];
    const daysLeft = daysUntil(surplus.items[0].expiresOn, today);
    const suggestion = suggestMarkdown({
      price: dish.price,
      unitCost: ingredient.price * recipe[0].qty,
      surplusQty: surplus.qty,
      stockQty: onHand(state.batches, ingredient.id),
      daysLeft,
    });
    if (suggestion.discountPct === 0) return [];
    return [{ dishId: dish.id, ingredientId: ingredient.id, surplusQty: surplus.qty, daysLeft, price: dish.price, ...suggestion }];
  });
}

/**
 * @typedef {object} Answer
 * @property {string} key i18n key of the reply
 * @property {Record<string, any>} [params] raw values; the screen formats them
 * @property {{ type: 'receive', payload: { ingredientId: string, qty: number, expiresOn: string, unitCost: number } }} [action]
 *   a change the command asks for, for the screen to dispatch
 */

/**
 * Answers a parsed voice or text command from the current state.
 * @param {State} state
 * @param {import('../core/commands.js').Command} command
 * @param {string} today
 * @returns {Answer}
 */
export function answerCommand(state, command, today) {
  switch (command.intent) {
    case 'stock': {
      if (!command.ingredientId) return { key: 'voice.whichIngredient' };
      const { id, unit } = ingredientOf(state, command.ingredientId);
      return { key: 'voice.stock', params: { ingredientId: id, qty: onHand(state.batches, id), unit } };
    }
    case 'add': {
      if (!command.ingredientId) return { key: 'voice.whichIngredient' };
      const ingredient = ingredientOf(state, command.ingredientId);
      if (command.qty === undefined) return { key: 'voice.addHowMuch', params: { ingredientId: ingredient.id } };
      if (command.unit !== ingredient.unit) return { key: 'voice.unitMismatch', params: { ingredientId: ingredient.id, unit: ingredient.unit } };
      return {
        key: 'voice.added',
        params: { ingredientId: ingredient.id, qty: command.qty, unit: ingredient.unit },
        action: {
          type: 'receive',
          payload: { ingredientId: ingredient.id, qty: command.qty, expiresOn: addDays(today, ingredient.shelfLifeDays), unitCost: ingredient.price },
        },
      };
    }
    case 'sales': {
      const totals = kpis(state, today);
      const portions = sum(salesBetween(state.sales, today, today).map((s) => s.qty));
      return { key: 'voice.sales', params: { revenueTyiyn: totals.revenueTodayTyiyn, portions, yesterdayTyiyn: totals.revenueYesterdayTyiyn } };
    }
    case 'expiring': {
      const items = todayAlerts(state, today).filter((a) => a.kind === 'expiring');
      if (items.length === 0) return { key: 'voice.nothingExpiring' };
      return {
        key: 'voice.expiring',
        params: { items: items.map(({ ingredientId, qty, daysLeft }) => ({ ingredientId, qty, unit: ingredientOf(state, ingredientId).unit, daysLeft })) },
      };
    }
    default:
      return { key: 'voice.unknown' };
  }
}

export { dishOf };
