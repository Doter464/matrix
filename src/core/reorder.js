// @ts-check

/**
 * How much to order now so stock lasts until the delivery arrives plus a
 * few safety days: forecast use over that window, minus what is on hand.
 * @param {{ onHand: number, dailyForecast: number[], leadDays: number, safetyDays: number }} input
 * @returns {number} base units to order, never negative
 */
export function suggestOrder({ onHand, dailyForecast, leadDays, safetyDays }) {
  const needed = dailyForecast.slice(0, leadDays + safetyDays).reduce((sum, value) => sum + value, 0);
  return Math.max(0, Math.ceil(needed - onHand));
}
