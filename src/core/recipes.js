// @ts-check

/** @typedef {{ ingredientId: string, qty: number }} RecipeLine */
/** @typedef {Record<string, RecipeLine[]>} Recipes techcards: dish id → ingredients per portion */

/**
 * How much of each ingredient a set of sold dishes uses, by their techcards.
 * @param {{ dishId: string, qty: number }[]} lines dishes and portions sold
 * @param {Recipes} recipes
 * @returns {Record<string, number>} ingredient id → base-unit quantity
 */
export function ingredientUsage(lines, recipes) {
  /** @type {Record<string, number>} */
  const usage = {};
  for (const { dishId, qty } of lines) {
    const recipe = recipes[dishId];
    if (!recipe) throw new Error(`Unknown dish: ${dishId}`);
    for (const line of recipe) {
      usage[line.ingredientId] = (usage[line.ingredientId] ?? 0) + line.qty * qty;
    }
  }
  return usage;
}
