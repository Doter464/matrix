// @ts-check
// Today: what the morning needs. The surplus offer leads, because acting on it
// today is what saves the stock.

import { html } from '../../dom.js';
import { t, tp, formatSom, formatPct, formatQty, formatDate } from '../../../i18n/index.js';
import { todayAlerts, surplusOffers, expiringSplit, kpis } from '../../../state/selectors.js';
import { ingredientOf } from '../../../state/lookup.js';
import { costOf, PRICE_BASE } from '../../../core/money.js';
import { stateChip } from '../../tiles.js';
import { ingredientName, whenText } from '../format.js';

/** @typedef {import('../../../types.js').State} State */
/** @typedef {import('../../../state/selectors.js').Alert} Alert */

const EXAMPLES = ['today.example.stock', 'today.example.expiring', 'today.example.add', 'today.example.sales'];
const MAX_QTY_TILES = 40;

/**
 * The expiring stock as tiles, one per litre / kilogram / piece (or more when large).
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
function batchSplit(state, ingredientId, today) {
  const { unit, atRisk, used, surplus } = expiringSplit(state, ingredientId, today);
  const step = PRICE_BASE[unit] * Math.max(1, Math.ceil(atRisk / PRICE_BASE[unit] / MAX_QTY_TILES));
  return {
    unit,
    used,
    surplus,
    step,
    usedTiles: Math.round(used / step),
    surplusTiles: Math.max(1, Math.round(surplus / step)),
  };
}

/**
 * @param {State} state
 * @param {ReturnType<typeof surplusOffers>[number]} offer
 * @param {string} today
 */
function offerCard(state, offer, today) {
  const ingredient = ingredientOf(state, offer.ingredientId);
  const split = batchSplit(state, offer.ingredientId, today);
  const qty = formatQty(offer.qty, ingredient.unit);
  const headingId = `offer-${offer.ingredientId}`;
  return html`
    <section class="window offer-card" aria-labelledby="${headingId}">
      <h2 id="${headingId}">${t('today.offer.title', { ingredient: ingredientName(offer.ingredientId), qty })}</h2>
      <p>${t('today.offer.body', { date: formatDate(offer.expiresOn), value: formatSom(costOf(offer.qty, ingredient.unit, ingredient.price)) })}</p>
      <div class="qty-tiles" role="img" aria-label="${t('today.offer.tilesLabel', { used: formatQty(split.used, split.unit), surplus: formatQty(split.surplus, split.unit) })}">
        ${Array.from({ length: split.usedTiles }, () => html`<i class="used"></i>`)}${Array.from({ length: split.surplusTiles }, () => html`<i class="surplus"></i>`)}
      </div>
      <ul class="legend">
        <li><i class="legend-tile used" aria-hidden="true"></i>${t('today.offer.legendUsed')}</li>
        <li><i class="legend-tile surplus" aria-hidden="true"></i>${t('today.offer.legendSurplus')}</li>
        <li class="legend-note">${t('today.offer.tileSize', { qty: formatQty(split.step, split.unit) })}</li>
      </ul>
      <p>${t('today.offer.need', { venues: tp('plural.venues', offer.partners.length) })}</p>
      <div class="actions">
        ${offer.dealId
          ? html`<a class="btn btn--outline" href="#/network">${t('today.offer.open')}</a>`
          : html`<button class="btn btn--primary" type="button" data-action="offer" data-id="${offer.ingredientId}">${t('today.offer.cta')}</button>`}
      </div>
    </section>`;
}

/**
 * @param {State} state
 * @param {Alert} alert
 */
function alertRow(state, alert) {
  const { unit } = ingredientOf(state, alert.ingredientId);
  const name = html`<span class="row-name">${ingredientName(alert.ingredientId)}</span>`;
  switch (alert.kind) {
    case 'expiring':
      return html`<li>${stateChip(alert.daysLeft <= 0 ? 'risk' : 'soon', t('today.alert.expires', { when: whenText(alert.daysLeft) }))}${name}<span class="row-figure">${formatQty(alert.qty, unit)}</span></li>`;
    case 'low':
      return html`<li>${stateChip('risk', t('today.alert.runsOut', { when: whenText(alert.daysLeft) }))}${name}<span class="row-figure">${t('today.alert.left', { qty: formatQty(alert.qty, unit) })}</span></li>`;
    default:
      return html`<li>${stateChip('risk', t('today.alert.shortage'))}${name}<span class="row-figure">${t('today.alert.missing', { qty: formatQty(alert.qty, unit), value: formatSom(alert.valueTyiyn) })}</span></li>`;
  }
}

/** @param {ReturnType<typeof kpis>} figures */
function kpiStrip(figures) {
  return html`
    <dl class="kpis window">
      <div>
        <dt>${t('today.kpi.revenue')}</dt>
        <dd class="kpi-value">${formatSom(figures.revenueYesterdayTyiyn)}</dd>
        <dd class="kpi-note">${t('today.kpi.revenueToday', { value: formatSom(figures.revenueTodayTyiyn) })}</dd>
      </div>
      <div>
        <dt>${t('today.kpi.foodCost')}</dt>
        <dd class="kpi-value">${formatPct(figures.foodCostPct)}</dd>
        <dd class="kpi-note">${t('today.kpi.foodCostNote')}</dd>
      </div>
      <div>
        <dt>${t('today.kpi.saved')}</dt>
        <dd class="kpi-value">${formatSom(figures.savedTyiyn)}</dd>
        <dd class="kpi-note">${t('today.kpi.savedNote')}</dd>
      </div>
    </dl>`;
}

/** @type {import('../screen.js').Screen} */
export const todayScreen = {
  id: 'today',
  titleKey: 'screen.today',
  view(state, ctx) {
    const offers = surplusOffers(state, ctx.today);
    const alerts = todayAlerts(state, ctx.today);
    return html`
      <header class="screen-head">
        <h1>${t('screen.today')}</h1>
        <p class="lede">${t('today.lede')}</p>
      </header>
      ${kpiStrip(kpis(state, ctx.today))}
      <div class="split">
        <div class="stack">
          ${offers.map((offer) => offerCard(state, offer, ctx.today))}
          <section class="window panel" aria-labelledby="alerts-title">
            <h2 id="alerts-title">${t('today.alerts.title')}</h2>
            ${alerts.length > 0
              ? html`<ul class="rows">${alerts.map((alert) => alertRow(state, alert))}</ul>`
              : html`<p class="empty">${t('today.alerts.empty')}</p>`}
          </section>
        </div>
        <aside class="window panel" aria-labelledby="ask-title">
          <h2 id="ask-title">${t('today.ask.title')}</h2>
          <p>${t('today.ask.body')}</p>
          <ul class="examples">
            ${EXAMPLES.map((key) => html`<li><button class="example" type="button" data-action="run-example" data-text="${t(key)}">${t(key)}</button></li>`)}
          </ul>
          <p class="note">${t('app.voice.note')}</p>
        </aside>
      </div>`;
  },
  handlers: {
    offer(ctx, element) {
      const offer = surplusOffers(ctx.getState(), ctx.today).find((o) => o.ingredientId === element.dataset.id);
      if (!offer) return;
      const { ingredientId, qty, expiresOn, pricePerUnit } = offer;
      ctx.dispatch('offerSurplus', { ingredientId, qty, expiresOn, pricePerUnit, date: ctx.today });
      ctx.navigate('network');
    },
  },
};
