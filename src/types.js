// @ts-check
// Shared JSDoc types for the app state. This file has no runtime code.

/** @typedef {import('./core/units.js').BaseUnit} BaseUnit */
/** @typedef {import('./core/inventory.js').Batch} Batch */
/** @typedef {import('./core/sales.js').Sale} Sale */
/** @typedef {import('./core/recipes.js').Recipes} Recipes */
/** @typedef {import('./core/anticrisis.js').Period} Period */
/** @typedef {import('./core/matching.js').Venue} Venue */
/** @typedef {import('./core/shortages.js').Shortage} Shortage */

/**
 * @typedef {object} Ingredient
 * @property {string} id display name comes from i18n key `ing.<id>`
 * @property {BaseUnit} unit
 * @property {number} price current purchase price, tyiyn per litre / kilogram / piece
 * @property {number} shelfLifeDays how long a fresh delivery keeps
 * @property {{ en: string[], ru: string[] }} names word stems a spoken command may use
 */

/**
 * @typedef {object} Dish
 * @property {string} id display name comes from i18n key `dish.<id>`
 * @property {number} price menu price, tyiyn per portion
 */

/**
 * @typedef {object} QuoteTerms
 * @property {number} pricePerUnit
 * @property {number} deliveryFee
 * @property {number} leadDays
 * @property {number} reliability
 * @property {number} minQty
 */

/** @typedef {{ id: string, quotes: Record<string, QuoteTerms> }} Supplier display name from `supplier.<id>` */

/** @typedef {Venue & { type: string }} Neighbor anonymous venue in the network; `type` names it via `venueType.<type>` */

/**
 * @typedef {object} Deal
 * @property {string} id
 * @property {string} ingredientId
 * @property {number} qty
 * @property {string} expiresOn
 * @property {number} pricePerUnit asking price
 * @property {'offered' | 'accepted'} status
 * @property {string} [venueId] set once a partner accepts
 * @property {string} createdOn
 */

/** @typedef {{ date: string, counts: Record<string, number>, shortages: Shortage[] }} Count */
/** @typedef {{ ingredientId: string, qty: number, date: string }} JointOrder */

/**
 * @typedef {object} State
 * @property {number} version
 * @property {string} createdOn ISO date the demo was built for
 * @property {{ nameKey: string }} venue
 * @property {Ingredient[]} ingredients
 * @property {Dish[]} dishes
 * @property {Recipes} recipes
 * @property {Batch[]} batches
 * @property {Sale[]} sales
 * @property {Supplier[]} suppliers
 * @property {Record<string, { minQty: number, pricePerUnit: number }[]>} priceTiers
 * @property {Neighbor[]} neighbors
 * @property {{ prev: Period, curr: Period }} periods
 * @property {Deal[]} deals
 * @property {Count[]} counts
 * @property {JointOrder[]} jointOrders
 * @property {{ date: string, ingredientId: string, qty: number, valueTyiyn: number }[]} shortfalls sales recorded beyond stock
 * @property {number} savedTyiyn write-offs avoided through the network
 * @property {number} seq last id number handed out to a batch or deal
 */

export {};
