// @ts-check
// Network: the surplus offer, the venues ranked for it with the reasons in
// words, and the deals already done. Confirmation is simulated with a short
// wait, standing in for the other venue pressing "Accept".

import { html } from '../../dom.js';
import { t, formatSom, formatQty, formatDate, formatNumber, formatPct } from '../../../i18n/index.js';
import { surplusOffers } from '../../../state/selectors.js';
import { ingredientOf } from '../../../state/lookup.js';
import { costOf } from '../../../core/money.js';
import { scoreTiles, stateChip } from '../../tiles.js';
import { mosaicPanel, networkBlocks, pathToNeighbor } from '../../mosaic.js';
import { ingredientName, formatPrice, venueLabel } from '../format.js';

/** @typedef {import('../../../types.js').State} State */
/** @typedef {ReturnType<typeof surplusOffers>[number]} Offer */
/** @typedef {Offer['partners'][number]} Match */

/** How long the simulated partner takes to confirm. */
const CONFIRM_MS = 1200;

/** @param {State} state @param {string} venueId */
const neighborOf = (state, venueId) => {
  const venue = state.neighbors.find((n) => n.id === venueId);
  if (!venue) throw new Error(`Unknown venue: ${venueId}`);
  return venue;
};

/**
 * The reasons behind a match, each as tiles and a sentence.
 * @param {State} state
 * @param {Offer} offer
 * @param {Match} match
 */
function reasons(state, offer, match) {
  const { unit } = ingredientOf(state, offer.ingredientId);
  const venue = neighborOf(state, match.venueId);
  const need = venue.needs[offer.ingredientId];
  const rows = [
    { key: 'need', share: match.parts.need, text: t('network.why.need', { take: formatQty(match.takeQty, unit), offer: formatQty(offer.qty, unit) }) },
    { key: 'distance', share: match.parts.distance, text: t('network.why.distance', { km: formatNumber(venue.distanceKm) }) },
    {
      key: 'timing',
      share: match.parts.timing,
      text: match.parts.timing >= 1 ? t('network.why.timingFull') : t('network.why.timingPart', { share: formatPct(match.parts.timing) }),
    },
    { key: 'price', share: match.parts.savings, text: t('network.why.price', { ask: formatPrice(offer.pricePerUnit, unit), buy: formatPrice(need.buyPrice, unit) }) },
  ];
  return html`<dl class="reasons">${rows.map((row) => html`
    <div>
      <dt>${t(`network.reason.${row.key}`)}</dt>
      <dd>${scoreTiles(row.share)}<span>${row.text}</span></dd>
    </div>`)}</dl>`;
}

/**
 * @param {State} state
 * @param {Offer} offer
 * @param {Match} match
 * @param {{ venueId: string } | undefined} pending
 */
function matchCard(state, offer, match, pending) {
  const { unit } = ingredientOf(state, offer.ingredientId);
  const label = venueLabel(neighborOf(state, match.venueId));
  const waiting = pending?.venueId === match.venueId;
  return html`
    <li class="window match${waiting ? ' is-waiting' : ''}">
      <div class="match-head">
        <h3>${label}</h3>
        <p class="match-score">${t('network.match.score', { score: Math.round(match.score * 100) })}</p>
      </div>
      ${reasons(state, offer, match)}
      <div class="match-foot">
        <p>${t('network.match.takes', { qty: formatQty(match.takeQty, unit) })}</p>
        ${waiting
          ? html`<button class="btn btn--primary" type="button" disabled aria-busy="true">${t('network.waiting')}</button>`
          : html`<button class="btn btn--primary" type="button" data-action="choose" data-id="${match.venueId}" data-ingredient="${offer.ingredientId}"
              aria-label="${t('network.chooseLabel', { venue: label })}" ${pending ? 'disabled' : ''}>${t('network.choose')}</button>`}
      </div>
    </li>`;
}

/**
 * @param {State} state
 * @param {Offer} offer
 * @param {{ venueId: string } | undefined} pending
 */
function offerSection(state, offer, pending) {
  const ingredient = ingredientOf(state, offer.ingredientId);
  const headingId = `network-offer-${offer.ingredientId}`;
  return html`
    <section class="stack" aria-labelledby="${headingId}">
      <div class="window offer">
        <div class="offer-main">
          <h2 id="${headingId}">${t('network.offer.title', { ingredient: ingredientName(offer.ingredientId), qty: formatQty(offer.qty, ingredient.unit) })}</h2>
          <p>${t('network.offer.terms', {
            date: formatDate(offer.expiresOn),
            price: formatPrice(offer.pricePerUnit, ingredient.unit),
            paid: formatPrice(ingredient.price, ingredient.unit),
          })}</p>
        </div>
        ${offer.dealId
          ? stateChip('soon', t('network.offer.published'))
          : html`<div class="offer-publish">
              <button class="btn btn--primary" type="button" data-action="publish" data-id="${offer.ingredientId}">${t('network.offer.publish')}</button>
              <p class="note">${t('network.offer.publishNote')}</p>
            </div>`}
      </div>
      ${offer.dealId
        ? html`<h2 class="section-title">${t('network.matches.title')}</h2>
          <ol class="matches">${offer.partners.map((match) => matchCard(state, offer, match, pending))}</ol>`
        : ''}
    </section>`;
}

/** @param {State} state */
function rescuedList(state) {
  const accepted = state.deals.filter((d) => d.status === 'accepted');
  return html`
    <section class="window panel" aria-labelledby="rescued-title">
      <h2 id="rescued-title">${t('network.rescued.title')}</h2>
      ${accepted.length === 0
        ? html`<p class="empty">${t('network.rescued.empty')}</p>`
        : html`<ul class="rows">${accepted.map((deal) => {
          const { unit, price } = ingredientOf(state, deal.ingredientId);
          return html`<li>${stateChip('rescued', t('state.rescued'))}<span class="row-name">${t('network.rescued.row', {
            ingredient: ingredientName(deal.ingredientId),
            qty: formatQty(deal.qty, unit),
            venue: deal.venueId ? venueLabel(neighborOf(state, deal.venueId)) : '',
          })}</span><span class="row-figure">${formatSom(costOf(deal.qty, unit, price))}</span></li>`;
        })}</ul>`}
      <p class="total">${t('network.rescued.total', { value: formatSom(state.savedTyiyn) })}</p>
    </section>`;
}

/**
 * The neighbourhood panel: who needs the product, and the route of the
 * chosen or best match.
 * @param {State} state
 * @param {Offer | undefined} offer
 * @param {{ venueId: string } | undefined} pending
 */
function neighbourhood(state, offer, pending) {
  const lastDeal = state.deals.filter((d) => d.status === 'accepted').at(-1);
  const rescued = !offer && Boolean(lastDeal);
  const target = pending?.venueId ?? (offer?.dealId ? offer.partners[0]?.venueId : undefined) ?? (rescued ? lastDeal?.venueId : undefined);
  const active = new Set(offer ? offer.partners.map((p) => p.venueId) : target ? [target] : []);
  return html`
    <section class="window panel" aria-labelledby="map-title">
      <h2 id="map-title">${t('network.map.title')}</h2>
      ${mosaicPanel({ blocks: networkBlocks({ rescued, active }), path: target ? pathToNeighbor(target) : [], label: t('network.map.label'), animate: Boolean(pending) })}
      <ul class="legend">
        <li><i class="legend-tile ${rescued ? 'rescued' : 'ours'}" aria-hidden="true"></i>${t(rescued ? 'network.legend.rescued' : 'network.legend.ours')}</li>
        <li><i class="legend-tile needs" aria-hidden="true"></i>${t('network.legend.needs')}</li>
        <li><i class="legend-tile other" aria-hidden="true"></i>${t('network.legend.other')}</li>
        ${target ? html`<li><i class="legend-tile route" aria-hidden="true"></i>${t('network.legend.route')}</li>` : ''}
      </ul>
      <p class="note">${t('network.map.note')}</p>
    </section>`;
}

/** @type {import('../screen.js').Screen} */
export const networkScreen = {
  id: 'network',
  titleKey: 'screen.network',
  view(state, ctx) {
    const offers = surplusOffers(state, ctx.today);
    const pending = ctx.ui.pending;
    return html`
      <header class="screen-head">
        <h1>${t('screen.network')}</h1>
        <p class="lede">${t('network.lede')}</p>
      </header>
      <div class="split split--wide-aside">
        <div class="stack">
          ${offers.length > 0
            ? offers.map((offer) => offerSection(state, offer, pending))
            : html`<section class="window panel empty-state">
                <h2>${t('network.empty.title')}</h2>
                <p>${t('network.empty.body')}</p>
              </section>`}
        </div>
        <div class="stack">
          ${neighbourhood(state, offers[0], pending)}
          ${rescuedList(state)}
        </div>
      </div>`;
  },
  handlers: {
    publish(ctx, element) {
      const offer = surplusOffers(ctx.getState(), ctx.today).find((o) => o.ingredientId === element.dataset.id);
      if (!offer) return;
      const { ingredientId, qty, expiresOn, pricePerUnit } = offer;
      ctx.dispatch('offerSurplus', { ingredientId, qty, expiresOn, pricePerUnit, date: ctx.today });
    },
    choose(ctx, element) {
      if (ctx.ui.pending) return;
      const venueId = element.dataset.id ?? '';
      const ingredientId = element.dataset.ingredient ?? '';
      const ui = ctx.ui;
      ui.pending = { venueId };
      ctx.rerender();
      window.setTimeout(() => {
        ui.pending = undefined;
        const state = ctx.getState();
        const offer = surplusOffers(state, ctx.today).find((o) => o.ingredientId === ingredientId);
        const match = offer?.partners.find((p) => p.venueId === venueId);
        if (!offer?.dealId || !match) {
          ctx.rerender();
          ctx.notify(t('network.gone'));
          return;
        }
        const { unit, price } = ingredientOf(state, ingredientId);
        ctx.dispatch('acceptDeal', { dealId: offer.dealId, venueId, qty: match.takeQty });
        ctx.notify(t('network.accepted', {
          ingredient: ingredientName(ingredientId),
          qty: formatQty(match.takeQty, unit),
          venue: venueLabel(neighborOf(state, venueId)),
          value: formatSom(costOf(match.takeQty, unit, price)),
        }));
      }, CONFIRM_MS);
    },
  },
};
