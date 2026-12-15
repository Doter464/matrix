// @ts-check
// Wording shared by the app screens: names, prices, "in 2 days".

import { t, tp, formatSom, formatNumber, getLang } from '../../i18n/index.js';
import { PRICE_BASE } from '../../core/money.js';

/** @typedef {import('../../core/units.js').BaseUnit} BaseUnit */

/** Unit a price is quoted per: litres, kilograms or pieces. */
const PRICE_UNIT = { ml: 'l', g: 'kg', pcs: 'pcs' };

/** @param {string} id */
export const ingredientName = (id) => t(`ing.${id}`);

/** @param {string} id */
export const dishName = (id) => t(`dish.${id}`);

/**
 * @param {number} tyiyn
 * @param {BaseUnit} unit
 */
export const formatPrice = (tyiyn, unit) => `${formatSom(tyiyn)}/${t(`unit.${PRICE_UNIT[unit]}`)}`;

/** @param {BaseUnit} unit */
export const priceUnitName = (unit) => t(`unit.${PRICE_UNIT[unit]}`);

/** @param {number} daysLeft */
export function whenText(daysLeft) {
  if (daysLeft <= 0) return t('when.today');
  if (daysLeft === 1) return t('when.tomorrow');
  return t('when.inDays', { days: tp('plural.days', daysLeft) });
}

/**
 * Base units (ml, g, pcs) as people type them: litres, kilograms, pieces.
 * @param {number} qty
 * @param {BaseUnit} unit
 */
export const toDisplayQty = (qty, unit) => qty / PRICE_BASE[unit];

/**
 * A typed non-negative number, with a comma or a dot for decimals.
 * Empty, negative or non-numeric input gives null.
 * @param {string} text
 * @returns {number | null}
 */
export function parseDecimal(text) {
  const trimmed = String(text).trim();
  const value = Number(trimmed.replace(',', '.'));
  return trimmed === '' || !Number.isFinite(value) || value < 0 ? null : value;
}

/**
 * Reads a typed amount in litres / kilograms / pieces ("1,5" or "1.5") back
 * into base units.
 * @param {string} text
 * @param {BaseUnit} unit
 * @returns {number | null}
 */
export function fromDisplayQty(text, unit) {
  const value = parseDecimal(text);
  return value === null ? null : Math.round(value * PRICE_BASE[unit]);
}

/**
 * The value an amount field starts with: litres / kilograms / pieces in the
 * page language's decimal style, without thousands separators.
 * @param {number} qty
 * @param {BaseUnit} unit
 */
export function qtyInputValue(qty, unit) {
  return new Intl.NumberFormat(getLang() === 'ru' ? 'ru-RU' : 'en-US', { useGrouping: false, maximumFractionDigits: 3 })
    .format(toDisplayQty(qty, unit));
}

/** @param {{ type: string, distanceKm: number }} venue */
export const venueLabel = (venue) => t('network.venue', { type: t(`venueType.${venue.type}`), km: formatNumber(venue.distanceKm) });
