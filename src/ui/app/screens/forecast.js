// @ts-check
// Forecast & orders: how many portions each dish will sell, how far off the
// forecast has been, what to order and from whom, and the joint coffee order.

import { html } from '../../dom.js';
import { t, tp, formatSom, formatQty, formatPct } from '../../../i18n/index.js';
import { dishForecast, menuAccuracy, ingredientPlan, jointPurchaseOffer } from '../../../state/selectors.js';
import { ingredientOf } from '../../../state/lookup.js';
import { PRICE_BASE } from '../../../core/money.js';
import { tileBars, scoreTiles, stateChip } from '../../tiles.js';
import { dishName, ingredientName, formatPrice, venueLabel } from '../format.js';

/** @typedef {import('../../../types.js').State} State */

/** The forecast horizon, also the longest "will last" the plan reports. */
const HORIZON_DAYS = 14;
const JOINT_INGREDIENT = 'coffee';

/** @param {State} state */
const quotedIngredients = (state) => state.ingredients.filter((i) => state.suppliers.some((s) => s.quotes[i.id])).map((i) => i.id);

/**
 * @param {State} state
 * @param {string} today
 */
function accuracyPanel(state, today) {
  const menu = menuAccuracy(state, today);
  return html`
    <section class="window panel accuracy" aria-labelledby="accuracy-title">
      <h2 id="accuracy-title">${t('forecast.accuracy.title')}</h2>
      <dl class="versus">
        <div class="is-best">
          <dt>${t('forecast.accuracy.model')}</dt>
          <dd class="kpi-value">${formatPct(menu.wape)}</dd>
        </div>
        <div>
          <dt>${t('forecast.accuracy.baseline')}</dt>
          <dd class="kpi-value">${formatPct(menu.baselineWape)}</dd>
        </div>
      </dl>
      <p>${t('forecast.accuracy.body', { model: formatPct(menu.wape), baseline: formatPct(menu.baselineWape) })}</p>
      <p class="note">${t('forecast.accuracy.method')}</p>
    </section>`;
}

/**
 * @param {State} state
 * @param {string} dishId
 * @param {string} today
 */
function dishPanel(state, dishId, today) {
  const result = dishForecast(state, dishId, today);
  const peak = Math.max(...result.history, ...result.forecast);
  const name = dishName(dishId);
  return html`
    <section class="window panel" aria-labelledby="dish-title">
      <div class="panel-head">
        <h2 id="dish-title">${t('forecast.dish.title')}</h2>
        <label class="field field--inline"><span>${t('forecast.dish.pick')}</span>
          <select class="input" data-action="pick-dish">
            ${state.dishes.map((d) => html`<option value="${d.id}" ${d.id === dishId ? 'selected' : ''}>${dishName(d.id)}</option>`)}
          </select>
        </label>
      </div>
      ${tileBars({ actual: result.history, forecast: result.forecast, label: t('forecast.dish.chartLabel', { dish: name }) })}
      <ul class="legend">
        <li><i class="legend-tile sold" aria-hidden="true"></i>${t('forecast.dish.sold')}</li>
        <li><i class="legend-tile ghost" aria-hidden="true"></i>${t('forecast.dish.forecast')}</li>
        <li class="legend-note">${t('forecast.dish.scale', { peak: tp('plural.portions', Math.round(peak)) })}</li>
      </ul>
      <p>${t(result.wape <= result.baselineWape ? 'forecast.dish.better' : 'forecast.dish.worse', {
        dish: name,
        model: formatPct(result.wape),
        baseline: formatPct(result.baselineWape),
      })}</p>
    </section>`;
}

/**
 * @param {State} state
 * @param {string} today
 * @param {string} comparing
 */
function orderTable(state, today, comparing) {
  const quoted = new Set(quotedIngredients(state));
  const plans = state.ingredients
    .map((i) => ingredientPlan(state, i.id, today))
    .sort((a, b) => Number(b.suggestedQty > 0) - Number(a.suggestedQty > 0) || a.daysUntilNeeded - b.daysUntilNeeded);
  return html`
    <section class="stack" aria-labelledby="orders-title">
      <h2 id="orders-title" class="section-title">${t('forecast.orders.title')}</h2>
      <div class="table-scroll window"><table class="table">
        <caption class="visually-hidden">${t('forecast.orders.caption')}</caption>
        <thead><tr>
          <th scope="col">${t('stock.col.product')}</th>
          <th scope="col" class="num">${t('stock.col.onHand')}</th>
          <th scope="col" class="num">${t('forecast.orders.lasts')}</th>
          <th scope="col" class="num">${t('forecast.orders.order')}</th>
          <th scope="col"><span class="visually-hidden">${t('forecast.orders.suppliers')}</span></th>
        </tr></thead>
        <tbody>${plans.map((plan) => html`<tr>
          <th scope="row">${ingredientName(plan.ingredientId)}</th>
          <td class="num">${formatQty(plan.onHand, plan.unit)}</td>
          <td class="num">${plan.daysUntilNeeded >= HORIZON_DAYS ? t('forecast.orders.longer', { days: tp('plural.days', HORIZON_DAYS) }) : tp('plural.days', plan.daysUntilNeeded)}</td>
          <td class="num">${plan.suggestedQty > 0 ? html`<strong>${formatQty(plan.suggestedQty, plan.unit)}</strong>` : html`<span class="muted">${t('forecast.orders.none')}</span>`}</td>
          <td>${quoted.has(plan.ingredientId)
            ? html`<button class="link-button" type="button" data-action="compare" data-id="${plan.ingredientId}"
                aria-pressed="${plan.ingredientId === comparing ? 'true' : 'false'}">${t('forecast.orders.compare')}</button>`
            : ''}</td>
        </tr>`)}</tbody>
      </table></div>
      <p class="note">${t('forecast.orders.note')}</p>
    </section>`;
}

/**
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 */
function supplierPanel(state, ingredientId, today) {
  const plan = ingredientPlan(state, ingredientId, today);
  const ingredient = ingredientOf(state, ingredientId);
  return html`
    <section class="window panel" aria-labelledby="suppliers-title">
      <h2 id="suppliers-title">${t('forecast.suppliers.title', { ingredient: ingredientName(ingredientId), qty: formatQty(plan.suppliers[0]?.orderQty ?? 0, plan.unit) })}</h2>
      <div class="table-scroll"><table class="table">
        <caption class="visually-hidden">${t('forecast.suppliers.caption')}</caption>
        <thead><tr>
          <th scope="col">${t('forecast.suppliers.supplier')}</th>
          <th scope="col" class="num">${t('forecast.suppliers.price')}</th>
          <th scope="col" class="num">${t('forecast.suppliers.arrives')}</th>
          <th scope="col">${t('forecast.suppliers.reliability')}</th>
          <th scope="col" class="num">${t('forecast.suppliers.total')}</th>
        </tr></thead>
        <tbody>${plan.suppliers.map((quote, index) => html`<tr>
          <th scope="row">
            <span class="supplier-name">${t(`supplier.${quote.supplierId}`)}</span>
            ${index === 0 && quote.onTime ? stateChip('fresh', t('forecast.suppliers.best')) : ''}
            ${quote.onTime ? '' : stateChip('risk', t('forecast.suppliers.late'))}
            ${quote.minQty > 0
              ? html`<span class="muted small block">${t('forecast.suppliers.min', { qty: formatQty(quote.minQty, ingredient.unit) })}</span>`
              : ''}
          </th>
          <td class="num">${formatPrice(quote.pricePerUnit, ingredient.unit)}${quote.deliveryFee > 0
            ? html`<span class="muted small block">${t('forecast.suppliers.fee', { fee: formatSom(quote.deliveryFee) })}</span>`
            : ''}</td>
          <td class="num">${tp('plural.days', quote.leadDays)}</td>
          <td><span class="margin">${scoreTiles(quote.reliability)}<span>${formatPct(quote.reliability)}</span></span></td>
          <td class="num"><strong>${formatSom(quote.totalTyiyn)}</strong></td>
        </tr>`)}</tbody>
      </table></div>
      <p class="note">${t('forecast.suppliers.note', { days: tp('plural.days', plan.daysUntilNeeded) })}</p>
    </section>`;
}

/**
 * @param {State} state
 * @param {string} today
 */
function jointPanel(state, today) {
  const offer = jointPurchaseOffer(state, JOINT_INGREDIENT, today);
  const tiers = [...(state.priceTiers[JOINT_INGREDIENT] ?? [])].sort((a, b) => a.minQty - b.minQty);
  const listPrice = tiers[0]?.pricePerUnit ?? offer.tierPrice;
  const step = PRICE_BASE[offer.unit];
  const others = offer.perVenue.filter((v) => v.venueId !== 'me');
  return html`
    <section class="window panel joint" aria-labelledby="joint-title">
      <h2 id="joint-title">${t('forecast.joint.title', { ingredient: ingredientName(JOINT_INGREDIENT) })}</h2>
      <p>${t('forecast.joint.body', {
        venues: tp('plural.venues', others.length),
        total: formatQty(offer.totalQty, offer.unit),
        price: formatPrice(offer.tierPrice, offer.unit),
        list: formatPrice(listPrice, offer.unit),
      })}</p>
      <div class="pool" role="img" aria-label="${t('forecast.joint.poolLabel', { mine: formatQty(offer.mine.qty, offer.unit), total: formatQty(offer.totalQty, offer.unit) })}">
        ${offer.perVenue.map((venue) => Array.from({ length: Math.max(1, Math.round(venue.qty / step)) }, () => html`<i class="${venue.venueId === 'me' ? 'me' : 'them'}"></i>`))}
      </div>
      <ul class="legend">
        <li><i class="legend-tile me" aria-hidden="true"></i>${t('forecast.joint.you')}</li>
        <li><i class="legend-tile needs" aria-hidden="true"></i>${t('network.legend.needs')}</li>
        <li class="legend-note">${t('today.offer.tileSize', { qty: formatQty(step, offer.unit) })}</li>
      </ul>
      <ol class="tiers">${tiers.map((tier) => html`<li class="${tier.pricePerUnit === offer.tierPrice ? 'is-reached' : ''}">
        <span>${tier.minQty > 0 ? t('forecast.joint.tier', { qty: formatQty(tier.minQty, offer.unit) }) : t('forecast.joint.tierBase')}</span>
        <span>${formatPrice(tier.pricePerUnit, offer.unit)}</span>
        ${tier.pricePerUnit === offer.tierPrice ? stateChip('rescued', t('forecast.joint.reached')) : ''}
      </li>`)}</ol>
      <ul class="rows">
        <li>${stateChip('rescued', t('forecast.joint.you'))}<span class="row-name">${t('forecast.joint.mine', {
          qty: formatQty(offer.mine.qty, offer.unit),
          cost: formatSom(offer.mine.costTyiyn),
          solo: formatSom(offer.mine.soloCostTyiyn),
        })}</span><span class="row-figure">${t('forecast.joint.saves', { value: formatSom(offer.mine.savingsTyiyn) })}</span></li>
        ${others.map((venue) => {
          const neighbor = state.neighbors.find((n) => n.id === venue.venueId);
          return html`<li>${stateChip('fresh', neighbor ? venueLabel(neighbor) : venue.venueId)}<span class="row-name">${formatQty(venue.qty, offer.unit)}</span><span class="row-figure">${t('forecast.joint.saves', { value: formatSom(venue.savingsTyiyn) })}</span></li>`;
        })}
      </ul>
      <div class="actions">
        ${offer.joined
          ? stateChip('rescued', t('forecast.joint.joined'))
          : html`<button class="btn btn--primary" type="button" data-action="join" data-qty="${offer.mine.qty}">${t('forecast.joint.join')}</button>`}
      </div>
      <p class="note">${t('forecast.joint.note')}</p>
    </section>`;
}

/** @type {import('../screen.js').Screen} */
export const forecastScreen = {
  id: 'forecast',
  titleKey: 'screen.forecast',
  view(state, ctx) {
    const dishId = ctx.ui.dishId ?? state.dishes[0].id;
    const comparing = ctx.ui.compare ?? quotedIngredients(state)[0];
    return html`
      <header class="screen-head">
        <h1>${t('screen.forecast')}</h1>
        <p class="lede">${t('forecast.lede')}</p>
      </header>
      <div class="split">
        <div class="stack">
          ${dishPanel(state, dishId, ctx.today)}
          ${orderTable(state, ctx.today, comparing)}
          ${comparing ? supplierPanel(state, comparing, ctx.today) : ''}
        </div>
        <div class="stack">
          ${accuracyPanel(state, ctx.today)}
          ${jointPanel(state, ctx.today)}
        </div>
      </div>`;
  },
  handlers: {
    'pick-dish'(ctx, element) {
      ctx.ui.dishId = /** @type {HTMLSelectElement} */ (element).value;
      ctx.rerender();
    },
    compare(ctx, element) {
      ctx.ui.compare = element.dataset.id;
      ctx.rerender();
      document.getElementById('suppliers-title')?.scrollIntoView({ block: 'nearest' });
    },
    join(ctx, element) {
      const qty = Number(element.dataset.qty);
      if (!(qty > 0)) return;
      ctx.dispatch('joinPurchase', { ingredientId: JOINT_INGREDIENT, qty, date: ctx.today });
      ctx.notify(t('forecast.joint.done', { qty: formatQty(qty, ingredientOf(ctx.getState(), JOINT_INGREDIENT).unit) }));
    },
  },
};
