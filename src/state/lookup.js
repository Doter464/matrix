// @ts-check

/** @typedef {import('../types.js').State} State */

/**
 * @param {State} state
 * @param {string} id
 * @returns {import('../types.js').Ingredient}
 */
export function ingredientOf(state, id) {
  const ingredient = state.ingredients.find((i) => i.id === id);
  if (!ingredient) throw new Error(`Unknown ingredient: ${id}`);
  return ingredient;
}

/**
 * @param {State} state
 * @param {string} id
 * @returns {import('../types.js').Dish}
 */
export function dishOf(state, id) {
  const dish = state.dishes.find((d) => d.id === id);
  if (!dish) throw new Error(`Unknown dish: ${id}`);
  return dish;
}
