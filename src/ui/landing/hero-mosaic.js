// @ts-check
// The hero: this morning's surplus milk in the demo café, offered to the
// neighbourhood by the same matching code the app uses. Three phases: the
// offer waits, the route is laid tile by tile, the deal is confirmed.

import { html } from '../dom.js';
import { t, tp, formatQty, formatSom, formatDate, formatNumber } from '../../i18n/index.js';
import { surplusOffers, expiringSplit } from '../../state/selectors.js';
import { ingredientOf } from '../../state/lookup.js';
import { costOf, PRICE_BASE } from '../../core/money.js';
import { stateChip } from '../tiles.js';
import { mosaicPanel, networkBlocks, pathToNeighbor } from '../mosaic.js';
import { ingredientName, formatPrice, venueLabel } from '../app/format.js';

/** @typedef {import('../../types.js').State} State */
/** @typedef {'idle' | 'running' | 'done'} HeroPhase */
/** @typedef {NonNullable<ReturnType<typeof heroStory>>} HeroStory */

/** Each tile of the route glazes this long after the one before (css/base.css). */
const TILE_MS = 60;
/** How long one tile takes to glaze (css/base.css). */
const GLAZE_MS = 320;

/**
 * The first surplus offer of the morning and where it goes: the venues ranked
 * by `rankPartners`, the best one chosen, and the route to it.
 * @param {State} state
 * @param {string} today
 */
export function heroStory(state, today) {
  const offer = surplusOffers(state, today)[0];
  const chosen = offer?.partners[0];
  if (!offer || !chosen) return null;
  const ingredient = ingredientOf(state, offer.ingredientId);
  return {
    offer,
    ingredient,
    split: expiringSplit(state, offer.ingredientId, today),
    partners: offer.partners,
    chosen,
    venues: state.neighbors,
    path: pathToNeighbor(chosen.venueId),
    savedTyiyn: costOf(chosen.takeQty, ingredient.unit, ingredient.price),
  };
}

/** How long the route takes to draw, so the counter finishes with it. @param {HeroStory} story */
export const routeMs = (story) => story.path.length * TILE_MS + GLAZE_MS;

/** @param {HeroStory} story @param {string} venueId */
export function venueName(story, venueId) {
  const venue = story.venues.find((v) => v.id === venueId);
  return venue ? venueLabel(venue) : venueId;
}

/**
 * The expiring stock as tiles, one per litre / kilogram / piece.
 * @param {HeroStory['split']} split
 */
export function splitTiles(split) {
  const step = PRICE_BASE[split.unit];
  const used = Math.round(split.used / step);
  const surplus = Math.max(1, Math.round(split.surplus / step));
  return html`<div class="qty-tiles" role="img" aria-label="${t('landing.tiles.label', { used: formatQty(split.used, split.unit), surplus: formatQty(split.surplus, split.unit) })}">
    ${Array.from({ length: used }, () => html`<i class="used"></i>`)}${Array.from({ length: surplus }, () => html`<i class="surplus"></i>`)}
  </div>`;
}

/**
 * The venues ranked for the offer, the chosen one marked.
 * @param {HeroStory} story
 */
export function rankingList(story) {
  return html`<ol class="ranking">${story.partners.map((match) => html`
    <li class="${match.venueId === story.chosen.venueId ? 'is-chosen' : ''}">
      <span class="ranking-name">${venueName(story, match.venueId)}</span>
      <span class="ranking-score">${t('landing.hero.score', { score: Math.round(match.score * 100) })}</span>
    </li>`)}</ol>`;
}

/** @param {HeroStory} story @param {HeroPhase} phase */
function windowContent(story, phase) {
  const { offer, ingredient, split, chosen } = story;
  const unit = ingredient.unit;
  const ingredientText = ingredientName(offer.ingredientId);
  if (phase === 'idle') {
    return html`
      ${stateChip('soon', t('landing.hero.expires', { date: formatDate(offer.expiresOn) }))}
      <h2 id="offer-title" tabindex="-1">${t('landing.hero.offerTitle', { ingredient: ingredientText, qty: formatQty(split.atRisk, unit) })}</h2>
      <p>${t('landing.hero.offerBody', { used: formatQty(split.used, unit) })}</p>
      ${splitTiles(split)}
      <p class="surplus-row"><span>${t('landing.hero.surplus')}</span><b class="surplus-figure">${formatQty(split.surplus, unit)}</b></p>
      <button class="btn btn--primary btn--block" type="button" data-action="hero-offer">${t('landing.hero.offerCta')}</button>
      <p class="note">${t('landing.hero.offerNote')}</p>`;
  }
  const saved = html`<p class="saved">
      <span class="saved-label">${t('landing.hero.saved')}</span>
      <span class="saved-value" data-count-to="${story.savedTyiyn}">${formatSom(phase === 'done' ? story.savedTyiyn : 0)}</span>
    </p>`;
  if (phase === 'running') {
    return html`
      <h2 id="offer-title" tabindex="-1">${t('landing.hero.rankedTitle', { venues: tp('plural.venues', story.partners.length), ingredient: ingredientText.toLowerCase() })}</h2>
      ${rankingList(story)}
      <p class="status">${t('landing.hero.waiting', { venue: venueName(story, chosen.venueId) })}</p>
      ${saved}`;
  }
  return html`
    <h2 id="offer-title" tabindex="-1">${t('landing.hero.doneTitle', { venue: venueName(story, chosen.venueId) })}</h2>
    ${saved}
    <p class="note">${t('landing.hero.doneNote', { qty: formatQty(chosen.takeQty, unit), price: formatPrice(offer.pricePerUnit, unit) })}</p>
    <button class="btn btn--quiet btn--small" type="button" data-action="hero-reset">${t('landing.hero.again')}</button>`;
}

/**
 * The neighbourhood panel with the offer window set into it.
 * @param {HeroStory} story
 * @param {HeroPhase} phase
 */
export function heroView(story, phase) {
  const started = phase !== 'idle';
  const done = phase === 'done';
  const active = new Set(done ? [story.chosen.venueId] : story.partners.map((p) => p.venueId));
  return html`
    <div class="stage-panel">
      <p class="demo-label stage-label">${t('landing.demoData')}</p>
      ${mosaicPanel({
        blocks: networkBlocks({ rescued: done, active }),
        path: started ? story.path : [],
        label: t('landing.hero.mapLabel', { venues: formatNumber(story.venues.length) }),
        animate: phase === 'running',
      })}
      <section class="window offer-window" aria-labelledby="offer-title">${windowContent(story, phase)}</section>
    </div>
    <ul class="legend stage-legend">
      <li><i class="legend-tile ${done ? 'rescued' : 'ours'}" aria-hidden="true"></i>${t(done ? 'landing.legend.rescued' : 'landing.legend.ours')}</li>
      <li><i class="legend-tile needs" aria-hidden="true"></i>${t(done ? 'landing.legend.partner' : 'landing.legend.needs', { ingredient: ingredientName(story.offer.ingredientId).toLowerCase() })}</li>
      <li><i class="legend-tile other" aria-hidden="true"></i>${t('landing.legend.other')}</li>
      ${started ? html`<li><i class="legend-tile route" aria-hidden="true"></i>${t('landing.legend.route')}</li>` : ''}
    </ul>`;
}
