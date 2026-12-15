// @ts-check

/**
 * Money for one period, all in tyiyn.
 * @typedef {object} Period
 * @property {number} revenueTyiyn
 * @property {number} foodCostTyiyn ingredient cost of the dishes sold, at that period's prices
 * @property {number} foodCostAtPrevPricesTyiyn the same dishes priced at the previous period's ingredient prices
 * @property {number} writeOffTyiyn expired or spoiled stock thrown away
 * @property {number} shortageTyiyn stock missing at counts beyond what the techcards explain
 */

/** @typedef {'revenue' | 'supplierPrices' | 'volume' | 'writeOffs' | 'shortages'} CauseKey */
/** @typedef {'review-menu' | 'compare-suppliers' | 'none' | 'markdown-or-network' | 'check-portions'} CauseAction */

/** @param {Period} p */
const profitOf = (p) => p.revenueTyiyn - p.foodCostTyiyn - p.writeOffTyiyn - p.shortageTyiyn;

/**
 * Splits the change in profit between two periods into causes that add up to
 * it exactly. Food cost is split into "suppliers charged more" (same dishes,
 * new prices vs old prices) and "we sold a different amount".
 * @param {Period} prev
 * @param {Period} curr
 * @returns {{ totalTyiyn: number, causes: { key: CauseKey, amountTyiyn: number, action: CauseAction }[] }}
 *   causes sorted worst first
 */
export function explainProfitChange(prev, curr) {
  /** @type {{ key: CauseKey, amountTyiyn: number, action: CauseAction }[]} */
  const causes = [
    { key: 'revenue', amountTyiyn: curr.revenueTyiyn - prev.revenueTyiyn, action: 'review-menu' },
    { key: 'supplierPrices', amountTyiyn: -(curr.foodCostTyiyn - curr.foodCostAtPrevPricesTyiyn), action: 'compare-suppliers' },
    { key: 'volume', amountTyiyn: -(curr.foodCostAtPrevPricesTyiyn - prev.foodCostTyiyn), action: 'none' },
    { key: 'writeOffs', amountTyiyn: -(curr.writeOffTyiyn - prev.writeOffTyiyn), action: 'markdown-or-network' },
    { key: 'shortages', amountTyiyn: -(curr.shortageTyiyn - prev.shortageTyiyn), action: 'check-portions' },
  ];
  return {
    totalTyiyn: profitOf(curr) - profitOf(prev),
    causes: causes.sort((a, b) => a.amountTyiyn - b.amountTyiyn),
  };
}
