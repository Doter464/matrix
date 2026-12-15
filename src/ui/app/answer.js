// @ts-check
// Turns a command answer (an i18n key plus raw values) into a sentence.

import { t, tp, formatQty, formatSom, formatDate } from '../../i18n/index.js';
import { ingredientName, priceUnitName, whenText } from './format.js';

/**
 * @param {import('../../state/selectors.js').Answer} answer
 * @returns {string}
 */
export function describeAnswer({ key, params = {}, action }) {
  switch (key) {
    case 'voice.stock':
      return t(key, { ingredient: ingredientName(params.ingredientId), qty: formatQty(params.qty, params.unit) });
    case 'voice.added':
      return t(key, {
        ingredient: ingredientName(params.ingredientId),
        qty: formatQty(params.qty, params.unit),
        date: action ? formatDate(action.payload.expiresOn) : '',
      });
    case 'voice.unitMismatch':
      return t(key, { ingredient: ingredientName(params.ingredientId), unit: priceUnitName(params.unit) });
    case 'voice.sales':
      return t(key, {
        revenue: formatSom(params.revenueTyiyn),
        portions: tp('plural.portions', params.portions),
        yesterday: formatSom(params.yesterdayTyiyn),
      });
    case 'voice.expiring':
      return t(key, {
        list: params.items
          .map((/** @type {{ ingredientId: string, qty: number, unit: import('../../core/units.js').BaseUnit, daysLeft: number }} */ item) => t('voice.expiringItem', {
            ingredient: ingredientName(item.ingredientId),
            qty: formatQty(item.qty, item.unit),
            days: whenText(item.daysLeft),
          }))
          .join(', '),
      });
    default:
      return t(key);
  }
}
