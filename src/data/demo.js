// @ts-check
// A fictional Bishkek coffee shop, built fresh relative to "today" so the
// planted scenario (20 L of milk two days from expiry) is always current.
// Every venue, supplier and number here is demo data and is labelled so in the UI.

import { mulberry32 } from '../core/random.js';
import { addDays, dayOfWeek } from '../core/dates.js';
import { ingredientUsage } from '../core/recipes.js';
import { costOf } from '../core/money.js';
import { salesBetween } from '../core/sales.js';

/** @typedef {import('../types.js').State} State */
/** @typedef {import('../types.js').Ingredient} Ingredient */
/** @typedef {import('../types.js').Sale} Sale */
/** @typedef {import('../types.js').Period} Period */

/** Bump when the demo's shape changes, so saved demos are rebuilt. */
export const DEMO_VERSION = 1;

const HISTORY_DAYS = 90;
const PERIOD_DAYS = 28;

/** @type {Ingredient[]} */
const INGREDIENTS = [
  { id: 'milk', unit: 'ml', price: 7500, shelfLifeDays: 7, names: { en: ['milk'], ru: ['молок'] } },
  { id: 'cream', unit: 'ml', price: 32000, shelfLifeDays: 7, names: { en: ['cream'], ru: ['сливк', 'сливок'] } },
  { id: 'oat', unit: 'ml', price: 22000, shelfLifeDays: 30, names: { en: ['oat milk', 'oat'], ru: ['овсян'] } },
  { id: 'coffee', unit: 'g', price: 180000, shelfLifeDays: 180, names: { en: ['coffee', 'beans'], ru: ['кофе', 'зерн'] } },
  { id: 'sugar', unit: 'g', price: 9000, shelfLifeDays: 365, names: { en: ['sugar'], ru: ['сахар'] } },
  { id: 'tea', unit: 'g', price: 120000, shelfLifeDays: 365, names: { en: ['tea'], ru: ['чай', 'чая', 'чаю'] } },
  { id: 'croissant', unit: 'pcs', price: 4500, shelfLifeDays: 2, names: { en: ['croissant'], ru: ['круассан'] } },
  { id: 'cheesecake', unit: 'pcs', price: 9000, shelfLifeDays: 4, names: { en: ['cheesecake'], ru: ['чизкейк'] } },
  { id: 'bread', unit: 'g', price: 12000, shelfLifeDays: 4, names: { en: ['bread'], ru: ['хлеб'] } },
  { id: 'ham', unit: 'g', price: 70000, shelfLifeDays: 10, names: { en: ['ham'], ru: ['ветчин'] } },
  { id: 'cheese', unit: 'g', price: 85000, shelfLifeDays: 30, names: { en: ['cheese'], ru: ['сыр'] } },
  { id: 'lettuce', unit: 'g', price: 30000, shelfLifeDays: 5, names: { en: ['lettuce', 'salad'], ru: ['салат'] } },
];

/** Menu with the average portions sold on a weekday (used only to generate history). */
const DISHES = [
  { id: 'cappuccino', price: 18000, perDay: 8 },
  { id: 'latte', price: 20000, perDay: 4 },
  { id: 'flatWhite', price: 20000, perDay: 2 },
  { id: 'americano', price: 12000, perDay: 6 },
  { id: 'raf', price: 24000, perDay: 2 },
  { id: 'oatLatte', price: 24000, perDay: 2 },
  { id: 'blackTea', price: 9000, perDay: 4 },
  { id: 'croissant', price: 12000, perDay: 9 },
  { id: 'cheesecake', price: 22000, perDay: 2.5 },
  { id: 'sandwich', price: 26000, perDay: 5 },
];

/** Techcards: base units of each ingredient per portion. */
const RECIPES = {
  cappuccino: [{ ingredientId: 'milk', qty: 180 }, { ingredientId: 'coffee', qty: 18 }],
  latte: [{ ingredientId: 'milk', qty: 250 }, { ingredientId: 'coffee', qty: 18 }],
  flatWhite: [{ ingredientId: 'milk', qty: 150 }, { ingredientId: 'coffee', qty: 36 }],
  americano: [{ ingredientId: 'coffee', qty: 18 }],
  raf: [{ ingredientId: 'cream', qty: 150 }, { ingredientId: 'coffee', qty: 18 }, { ingredientId: 'sugar', qty: 10 }],
  oatLatte: [{ ingredientId: 'oat', qty: 250 }, { ingredientId: 'coffee', qty: 18 }],
  blackTea: [{ ingredientId: 'tea', qty: 5 }],
  croissant: [{ ingredientId: 'croissant', qty: 1 }],
  cheesecake: [{ ingredientId: 'cheesecake', qty: 1 }],
  sandwich: [
    { ingredientId: 'bread', qty: 100 },
    { ingredientId: 'ham', qty: 50 },
    { ingredientId: 'cheese', qty: 30 },
    { ingredientId: 'lettuce', qty: 20 },
  ],
};

/** Demand by weekday, Sunday first: busier at the weekend. */
const WEEKDAY = [1.3, 0.95, 0.95, 1.0, 1.0, 1.15, 1.3];

/** Stock on hand: [batch id, ingredient, quantity, days until expiry]. */
const BATCHES = /** @type {const} */ ([
  ['b-milk-event', 'milk', 20000, 2], // ordered for an event that was cancelled
  ['b-milk', 'milk', 7000, 6], // the regular order: about what the café uses in the days after the event milk
  ['b-cream', 'cream', 1500, 4],
  ['b-oat', 'oat', 3000, 20],
  ['b-coffee', 'coffee', 4000, 120],
  ['b-sugar', 'sugar', 5000, 300],
  ['b-tea', 'tea', 500, 200],
  ['b-croissant', 'croissant', 24, 1],
  ['b-cheesecake', 'cheesecake', 10, 2],
  ['b-bread', 'bread', 2000, 3],
  ['b-ham', 'ham', 400, 5],
  ['b-cheese', 'cheese', 1000, 12],
  ['b-lettuce', 'lettuce', 600, 3],
]);

/** @type {import('../types.js').Supplier[]} */
const SUPPLIERS = [
  {
    id: 'farm',
    quotes: {
      milk: { pricePerUnit: 7500, deliveryFee: 0, leadDays: 1, reliability: 0.95, minQty: 0 },
      cream: { pricePerUnit: 32000, deliveryFee: 0, leadDays: 1, reliability: 0.95, minQty: 0 },
    },
  },
  {
    id: 'wholesale',
    quotes: {
      milk: { pricePerUnit: 6900, deliveryFee: 30000, leadDays: 3, reliability: 0.85, minQty: 0 },
      coffee: { pricePerUnit: 172000, deliveryFee: 30000, leadDays: 4, reliability: 0.85, minQty: 5000 },
    },
  },
  {
    id: 'distributor',
    quotes: {
      milk: { pricePerUnit: 7200, deliveryFee: 0, leadDays: 1, reliability: 0.9, minQty: 20000 },
      coffee: { pricePerUnit: 180000, deliveryFee: 0, leadDays: 2, reliability: 0.95, minQty: 0 },
    },
  },
];

/** Roaster's price for coffee beans by total order, per kilogram. */
const PRICE_TIERS = {
  coffee: [
    { minQty: 0, pricePerUnit: 180000 },
    { minQty: 10000, pricePerUnit: 165000 },
    { minQty: 25000, pricePerUnit: 150000 },
  ],
};

/** Anonymous venues in the network: what they are about to buy and how fast they use it. */
/** @type {import('../types.js').Neighbor[]} */
const NEIGHBORS = [
  {
    id: 'n1', type: 'cafe', distanceKm: 1.2,
    needs: {
      milk: { qty: 12000, dailyUsage: 4000, buyPrice: 7800 },
      coffee: { qty: 6000, dailyUsage: 600, buyPrice: 180000 },
    },
  },
  {
    id: 'n2', type: 'coffeeShop', distanceKm: 3.5,
    needs: {
      milk: { qty: 15000, dailyUsage: 2000, buyPrice: 7500 },
      coffee: { qty: 8000, dailyUsage: 700, buyPrice: 178000 },
    },
  },
  { id: 'n3', type: 'restaurant', distanceKm: 0.6, needs: { milk: { qty: 4000, dailyUsage: 1500, buyPrice: 8000 } } },
  { id: 'n4', type: 'bakery', distanceKm: 2.0, needs: { coffee: { qty: 7000, dailyUsage: 400, buyPrice: 182000 } } },
  { id: 'n5', type: 'canteen', distanceKm: 6.0, needs: { milk: { qty: 20000, dailyUsage: 5000, buyPrice: 7200 } } },
];

/**
 * The planted anti-crisis story: in the last four weeks the dairy raised milk
 * from 65 to 75 som a litre (+15%), croissant write-offs doubled, and baristas
 * over-pour milk in cappuccino by about 6%. The anti-crisis screen has to find
 * these causes on its own.
 */
const STORY = {
  prev: { milkPrice: 6500, croissantWriteOffsPerDay: 2.5, cappuccinoOverpour: 0.01 },
  curr: { milkPrice: 7500, croissantWriteOffsPerDay: 5, cappuccinoOverpour: 0.06 },
};

/**
 * Poisson-distributed count (Knuth's method): portions sold per day vary the
 * way independent customer orders do, so a dish averaging 8 a day sells
 * anywhere from about 4 to 13.
 * @param {number} mean
 * @param {() => number} rand
 */
function poisson(mean, rand) {
  const limit = Math.exp(-mean);
  let count = 0;
  let product = rand();
  while (product > limit) {
    count += 1;
    product *= rand();
  }
  return count;
}

/**
 * @param {() => number} rand
 * @param {string} today
 * @returns {Sale[]}
 */
function generateSales(rand, today) {
  /** @type {Sale[]} */
  const sales = [];
  for (let i = 0; i < HISTORY_DAYS; i += 1) {
    const date = addDays(today, i - HISTORY_DAYS);
    // Grew a little through the autumn, flat for the last two months.
    const trend = 0.97 + 0.03 * Math.min(1, i / (HISTORY_DAYS - 2 * PERIOD_DAYS));
    const weekday = WEEKDAY[dayOfWeek(date)];
    for (const dish of DISHES) {
      const qty = poisson(dish.perDay * weekday * trend, rand);
      if (qty > 0) sales.push({ date, dishId: dish.id, qty });
    }
  }
  return sales;
}

/**
 * @param {Sale[]} sales
 * @param {string} from
 * @param {string} to
 * @param {typeof STORY.prev} story
 * @returns {Period}
 */
function buildPeriod(sales, from, to, story) {
  const lines = salesBetween(sales, from, to);
  const usage = ingredientUsage(lines, RECIPES);
  /** @param {number} milkPrice */
  const foodCostAt = (milkPrice) => INGREDIENTS.reduce((sum, ingredient) => {
    const price = ingredient.id === 'milk' ? milkPrice : ingredient.price;
    return sum + costOf(usage[ingredient.id] ?? 0, ingredient.unit, price);
  }, 0);
  const priceOf = Object.fromEntries(DISHES.map((dish) => [dish.id, dish.price]));
  const cappuccinoMilk = lines.reduce((sum, line) => (line.dishId === 'cappuccino' ? sum + line.qty * 180 : sum), 0);

  return {
    revenueTyiyn: lines.reduce((sum, line) => sum + line.qty * priceOf[line.dishId], 0),
    foodCostTyiyn: foodCostAt(story.milkPrice),
    foodCostAtPrevPricesTyiyn: foodCostAt(STORY.prev.milkPrice),
    writeOffTyiyn: costOf(Math.round(story.croissantWriteOffsPerDay * PERIOD_DAYS), 'pcs', 4500),
    shortageTyiyn: costOf(Math.round(cappuccinoMilk * story.cappuccinoOverpour), 'ml', story.milkPrice),
  };
}

/**
 * @param {{ seed?: number, today: string }} options
 * @returns {State}
 */
export function createDemoState({ seed = 42, today }) {
  const sales = generateSales(mulberry32(seed), today);
  const priceOf = Object.fromEntries(INGREDIENTS.map((i) => [i.id, i.price]));
  return {
    version: DEMO_VERSION,
    createdOn: today,
    venue: { nameKey: 'demo.venueName' },
    ingredients: structuredClone(INGREDIENTS),
    dishes: DISHES.map(({ id, price }) => ({ id, price })),
    recipes: structuredClone(RECIPES),
    batches: BATCHES.map(([id, ingredientId, qty, daysLeft]) => ({
      id, ingredientId, qty, expiresOn: addDays(today, daysLeft), unitCost: priceOf[ingredientId],
    })),
    sales,
    suppliers: structuredClone(SUPPLIERS),
    priceTiers: structuredClone(PRICE_TIERS),
    neighbors: structuredClone(NEIGHBORS),
    periods: {
      prev: buildPeriod(sales, addDays(today, -2 * PERIOD_DAYS), addDays(today, -PERIOD_DAYS - 1), STORY.prev),
      curr: buildPeriod(sales, addDays(today, -PERIOD_DAYS), addDays(today, -1), STORY.curr),
    },
    deals: [],
    counts: [],
    jointOrders: [],
    shortfalls: [],
    savedTyiyn: 0,
    seq: 0,
  };
}
