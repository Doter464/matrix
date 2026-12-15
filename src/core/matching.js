// @ts-check
import { daysUntil } from './inventory.js';

/**
 * How much each reason counts when ranking partners for a surplus offer.
 * They sum to 1, so a score is a weighted average of parts in [0, 1].
 */
export const WEIGHTS = Object.freeze({ need: 0.35, distance: 0.25, timing: 0.25, savings: 0.15 });

/** Beyond this distance the "close by" part is worth nothing. */
const MAX_KM = 5;

/** @param {number} x */
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * @typedef {object} SurplusOffer
 * @property {string} ingredientId
 * @property {number} qty base units on offer
 * @property {string} expiresOn ISO date
 * @property {number} pricePerUnit asking price, tyiyn per litre / kilogram / piece
 */

/**
 * @typedef {object} Venue
 * @property {string} id
 * @property {number} distanceKm
 * @property {Record<string, { qty: number, dailyUsage: number, buyPrice: number }>} needs
 *   what the venue is about to buy, how fast it uses it, and what it usually pays
 */

/**
 * @typedef {object} PartnerMatch
 * @property {string} venueId
 * @property {number} score
 * @property {{ need: number, distance: number, timing: number, savings: number }} parts each in [0, 1]
 * @property {number} takeQty how much of the offer this venue would take
 */

/**
 * Ranks venues for a surplus offer. Every part of the score is kept, so the
 * screen can say in words why a venue is on top.
 *   need     – share of the offer the venue needs
 *   distance – 1 next door, 0 at 5 km or more
 *   timing   – can the venue use it up before it expires
 *   savings  – how much cheaper the offer is than its usual price
 * @param {SurplusOffer} offer
 * @param {Venue[]} venues
 * @param {string} todayIso
 * @returns {PartnerMatch[]} best first
 */
export function rankPartners(offer, venues, todayIso) {
  const daysLeft = Math.max(0, daysUntil(offer.expiresOn, todayIso));
  return venues
    .filter((venue) => (venue.needs[offer.ingredientId]?.qty ?? 0) > 0)
    .map((venue) => {
      const need = venue.needs[offer.ingredientId];
      const takeQty = Math.min(need.qty, offer.qty);
      const parts = {
        need: takeQty / offer.qty,
        distance: clamp01(1 - venue.distanceKm / MAX_KM),
        timing: clamp01((need.dailyUsage * (daysLeft + 1)) / takeQty),
        savings: clamp01((need.buyPrice - offer.pricePerUnit) / need.buyPrice),
      };
      const score = WEIGHTS.need * parts.need + WEIGHTS.distance * parts.distance
        + WEIGHTS.timing * parts.timing + WEIGHTS.savings * parts.savings;
      return { venueId: venue.id, score, parts, takeQty };
    })
    .sort((a, b) => b.score - a.score);
}
