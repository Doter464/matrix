// @ts-check

/** @typedef {'expired-salvage' | 'expires-soon-high' | 'expires-soon' | 'slow-mover' | 'none'} MarkdownReason */

/** @param {number} tyiyn */
const roundToSom = (tyiyn) => Math.round(tyiyn / 100) * 100;
/** @param {number} tyiyn */
const ceilToSom = (tyiyn) => Math.ceil(tyiyn / 100) * 100;

/**
 * Picks the discount from how soon the stock expires and how much of it the
 * forecast says will not sell. Rules, in order:
 *   expires today or earlier → 50% (salvage, may go below cost)
 *   1 day left               → 40% if at least half is surplus, else 25%
 *   2–3 days left            → 25% if at least half is surplus, else 15%
 *   later                    → 10% if at least 30% is surplus, else nothing
 * Except for salvage, the new price never drops below the unit cost.
 * @param {{ price: number, unitCost: number, surplusQty: number, stockQty: number, daysLeft: number }} input
 *   price and unitCost in tyiyn per portion
 * @returns {{ discountPct: number, newPrice: number, reason: MarkdownReason }}
 */
export function suggestMarkdown({ price, unitCost, surplusQty, stockQty, daysLeft }) {
  const none = { discountPct: 0, newPrice: price, reason: /** @type {MarkdownReason} */ ('none') };
  if (surplusQty <= 0 || stockQty <= 0) return none;

  const share = surplusQty / stockQty;
  /** @type {[number, MarkdownReason]} */
  let rule;
  if (daysLeft <= 0) rule = [50, 'expired-salvage'];
  else if (daysLeft === 1) rule = share >= 0.5 ? [40, 'expires-soon-high'] : [25, 'expires-soon'];
  else if (daysLeft <= 3) rule = share >= 0.5 ? [25, 'expires-soon-high'] : [15, 'expires-soon'];
  else rule = share >= 0.3 ? [10, 'slow-mover'] : [0, 'none'];

  const [pct, reason] = rule;
  if (pct === 0) return none;

  let newPrice = roundToSom((price * (100 - pct)) / 100);
  if (reason !== 'expired-salvage') newPrice = Math.min(price, Math.max(newPrice, ceilToSom(unitCost)));
  const discountPct = Math.round((1 - newPrice / price) * 100);
  return discountPct === 0 ? none : { discountPct, newPrice, reason };
}
