// @ts-check
// The network band: the hero's deal told as five numbered panels, then a joint
// order. Every figure comes from the same demo morning as the app.

import { html } from '../dom.js';
import { t, tp, formatQty, formatSom, formatDate } from '../../i18n/index.js';
import { PRICE_BASE } from '../../core/money.js';
import { stateChip } from '../tiles.js';
import { ingredientName, formatPrice, venueLabel } from '../app/format.js';
import { splitTiles, rankingList, venueName } from './hero-mosaic.js';

/** @typedef {import('./hero-mosaic.js').HeroStory} HeroStory */
/** @typedef {import('../../types.js').State} State */
/**
 * @typedef {ReturnType<typeof import('../../state/selectors.js').jointPurchaseOffer> & {
 *   tiers: { minQty: number, pricePerUnit: number }[],
 *   venues: State['neighbors'],
 * }} JointStory
 */

/** Ochre tiles between the two venues in the "both confirm" panel. */
const ROUTE_TILES = 6;

/** The anonymous offer as the neighbours see it. @param {HeroStory} story */
function offerSlip(story) {
  const { offer, ingredient, split } = story;
  const rows = [
    ['product', ingredientName(offer.ingredientId)],
    ['qty', formatQty(split.surplus, ingredient.unit)],
    ['useBy', formatDate(offer.expiresOn)],
    ['price', formatPrice(offer.pricePerUnit, ingredient.unit)],
    ['from', t('landing.network.slip.hidden')],
  ];
  return html`<dl class="slip">${rows.map(([key, value]) => html`<div><dt>${t(`landing.network.slip.${key}`)}</dt><dd>${value}</dd></div>`)}</dl>`;
}

/** Our block, the route and the partner's block, as one row of tesserae. */
export function routeStrip() {
  return html`<div class="route-strip" aria-hidden="true"><i class="v-brick"></i><i class="v-brick"></i>${Array.from({ length: ROUTE_TILES }, () => html`<i class="path"></i>`)}<i class="v-turquoise"></i><i class="v-turquoise"></i></div>`;
}

/** @param {HeroStory} story */
function dealSteps(story) {
  const { offer, ingredient, split, chosen } = story;
  const unit = ingredient.unit;
  const name = ingredientName(offer.ingredientId);
  const steps = [
    {
      key: 'see',
      body: t('landing.network.see.body', { total: formatQty(split.atRisk, unit), ingredient: name.toLowerCase(), date: formatDate(offer.expiresOn), used: formatQty(split.used, unit), surplus: formatQty(split.surplus, unit) }),
      visual: splitTiles(split),
    },
    { key: 'offer', body: t('landing.network.offer.body', { ingredient: name.toLowerCase() }), visual: offerSlip(story) },
    { key: 'rank', body: t('landing.network.rank.body'), visual: rankingList(story) },
    {
      key: 'confirm',
      body: t('landing.network.confirm.body', { venue: venueName(story, chosen.venueId), qty: formatQty(chosen.takeQty, unit) }),
      visual: routeStrip(),
    },
    {
      key: 'saved',
      body: t('landing.network.saved.body', { qty: formatQty(chosen.takeQty, unit), ingredient: name.toLowerCase() }),
      visual: html`<p class="step-figure">${formatSom(story.savedTyiyn)}</p>`,
    },
  ];
  return html`<ol class="deal-steps">${steps.map((step, i) => html`
    <li class="window deal-step">
      <span class="deal-step-number" aria-hidden="true">${i + 1}</span>
      <h3>${t(`landing.network.${step.key}.title`)}</h3>
      <div class="deal-step-visual">${step.visual}</div>
      <p>${step.body}</p>
    </li>`)}</ol>`;
}

/** @param {JointStory} joint */
function jointOrder(joint) {
  const step = PRICE_BASE[joint.unit];
  const listPrice = joint.tiers[0]?.pricePerUnit ?? joint.tierPrice;
  const others = joint.perVenue.filter((v) => v.venueId !== 'me');
  /** @param {string} venueId */
  const label = (venueId) => {
    if (venueId === 'me') return t('landing.joint.you');
    const venue = joint.venues.find((v) => v.id === venueId);
    return venue ? venueLabel(venue) : venueId;
  };
  return html`
    <section class="window joint" aria-labelledby="joint-title">
      <div class="joint-main">
        <h3 id="joint-title">${t('landing.joint.title', { ingredient: ingredientName(joint.ingredientId).toLowerCase() })}</h3>
        <p>${t('landing.joint.body', {
          venues: tp('plural.venues', others.length),
          total: formatQty(joint.totalQty, joint.unit),
          price: formatPrice(joint.tierPrice, joint.unit),
          list: formatPrice(listPrice, joint.unit),
        })}</p>
        <div class="pool" role="img" aria-label="${t('landing.joint.poolLabel', { total: formatQty(joint.totalQty, joint.unit) })}">
          ${joint.perVenue.map((venue) => Array.from({ length: Math.max(1, Math.round(venue.qty / step)) }, () => html`<i class="${venue.venueId === 'me' ? 'me' : 'them'}"></i>`))}
        </div>
        <ol class="tiers">${joint.tiers.map((tier) => html`<li class="${tier.pricePerUnit === joint.tierPrice ? 'is-reached' : ''}">
          <span>${tier.minQty > 0 ? t('forecast.joint.tier', { qty: formatQty(tier.minQty, joint.unit) }) : t('forecast.joint.tierBase')}</span>
          <span>${formatPrice(tier.pricePerUnit, joint.unit)}</span>
          ${tier.pricePerUnit === joint.tierPrice ? stateChip('rescued', t('forecast.joint.reached')) : ''}
        </li>`)}</ol>
      </div>
      <div class="table-scroll">
        <table class="table">
          <caption class="visually-hidden">${t('landing.joint.caption')}</caption>
          <thead><tr>
            <th scope="col">${t('landing.joint.col.venue')}</th>
            <th scope="col" class="num">${t('landing.joint.col.qty')}</th>
            <th scope="col" class="num">${t('landing.joint.col.saves')}</th>
          </tr></thead>
          <tbody>${joint.perVenue.map((venue) => html`<tr>
            <th scope="row"><i class="legend-tile ${venue.venueId === 'me' ? 'me' : 'needs'}" aria-hidden="true"></i> ${label(venue.venueId)}</th>
            <td class="num">${formatQty(venue.qty, joint.unit)}</td>
            <td class="num">${formatSom(venue.savingsTyiyn)}</td>
          </tr>`)}</tbody>
        </table>
      </div>
    </section>`;
}

/**
 * @param {HeroStory | null} story
 * @param {JointStory} joint
 */
export function networkSection(story, joint) {
  return html`
    <section class="band" id="network" aria-labelledby="network-title">
      <div class="section-inner">
        <header class="section-head">
          <h2 id="network-title">${t('landing.network.title')}</h2>
          <p>${t('landing.network.lead')}</p>
        </header>
        ${story ? dealSteps(story) : ''}
        ${jointOrder(joint)}
        <p class="band-note">${t('landing.network.unique')}</p>
      </div>
    </section>`;
}
