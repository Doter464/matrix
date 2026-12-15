// @ts-check
// Sell: the point of sale. Each sale takes its ingredients from stock by the
// techcards, oldest batch first, and the screen shows exactly what was taken.

import { html, raw } from '../../dom.js';
import { t, tp, formatSom, formatQty } from '../../../i18n/index.js';
import { ingredientUsage } from '../../../core/recipes.js';
import { onHand } from '../../../core/inventory.js';
import { ingredientOf } from '../../../state/lookup.js';
import { stateChip } from '../../tiles.js';
import { dishName, ingredientName } from '../format.js';

/** @typedef {import('../../../types.js').State} State */
/** @typedef {{ portions: number, revenueTyiyn: number, usage: Record<string, number>, shortfalls: { ingredientId: string, qty: number }[] }} SaleResult */

const MINUS = raw('<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><rect x="1" y="5" width="10" height="2" fill="currentColor"/></svg>');
const PLUS = raw('<svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><rect x="1" y="5" width="10" height="2" fill="currentColor"/><rect x="5" y="1" width="2" height="10" fill="currentColor"/></svg>');

/** @param {Record<string, number>} ticket */
const ticketLines = (ticket) => Object.entries(ticket).filter(([, qty]) => qty > 0).map(([dishId, qty]) => ({ dishId, qty }));

/**
 * @param {State} state
 * @param {SaleResult} result
 */
function resultPanel(state, result) {
  return html`
    <section class="window panel sale-result" aria-labelledby="sale-title">
      <h2 id="sale-title" tabindex="-1">${t('pos.result.title', { portions: tp('plural.portions', result.portions), revenue: formatSom(result.revenueTyiyn) })}</h2>
      <p>${t('pos.result.body')}</p>
      <ul class="rows">
        ${Object.entries(result.usage).map(([ingredientId, qty]) => {
          const { unit } = ingredientOf(state, ingredientId);
          return html`<li><span class="row-name">${ingredientName(ingredientId)}</span><span>${t('pos.result.taken', { qty: formatQty(qty, unit) })}</span><span class="row-figure">${t('pos.result.left', { qty: formatQty(onHand(state.batches, ingredientId), unit) })}</span></li>`;
        })}
      </ul>
      ${result.shortfalls.length > 0
        ? html`<div class="warning" role="alert">
            ${stateChip('risk', t('pos.shortfall.title'))}
            <ul>${result.shortfalls.map(({ ingredientId, qty }) => html`<li>${t('pos.shortfall.row', {
              ingredient: ingredientName(ingredientId),
              qty: formatQty(qty, ingredientOf(state, ingredientId).unit),
            })}</li>`)}</ul>
            <p>${t('pos.shortfall.body')}</p>
          </div>`
        : ''}
    </section>`;
}

/** @type {import('../screen.js').Screen} */
export const posScreen = {
  id: 'pos',
  titleKey: 'screen.pos',
  view(state, ctx) {
    /** @type {Record<string, number>} */
    const ticket = ctx.ui.ticket ?? {};
    const lines = ticketLines(ticket);
    const priceOf = Object.fromEntries(state.dishes.map((d) => [d.id, d.price]));
    const total = lines.reduce((sum, line) => sum + line.qty * priceOf[line.dishId], 0);
    return html`
      <header class="screen-head">
        <h1>${t('screen.pos')}</h1>
        <p class="lede">${t('pos.lede')}</p>
      </header>
      <div class="split">
        <section aria-labelledby="menu-title">
          <h2 id="menu-title" class="visually-hidden">${t('pos.menu')}</h2>
          <ul class="menu-grid">
            ${state.dishes.map((dish) => html`<li>
              <button class="dish-tile" type="button" data-action="add-dish" data-id="${dish.id}" aria-label="${t('pos.addLabel', { dish: dishName(dish.id) })}">
                <span class="dish-name">${dishName(dish.id)}</span>
                <span class="dish-price">${formatSom(dish.price)}</span>
                ${ticket[dish.id] ? html`<span class="dish-count">${ticket[dish.id]}</span>` : ''}
              </button>
            </li>`)}
          </ul>
        </section>
        <div class="stack">
        <aside class="window panel ticket" aria-labelledby="ticket-title">
          <h2 id="ticket-title">${t('pos.ticket')}</h2>
          ${lines.length === 0
            ? html`<p class="empty">${t('pos.empty')}</p>`
            : html`<ul class="ticket-lines">${lines.map(({ dishId, qty }) => html`<li>
                <span class="row-name">${dishName(dishId)}</span>
                <span class="stepper">
                  <button class="step" type="button" data-action="remove-dish" data-id="${dishId}" aria-label="${t('pos.removeLabel', { dish: dishName(dishId) })}">${MINUS}</button>
                  <span class="step-qty">${qty}</span>
                  <button class="step" type="button" data-action="add-dish" data-id="${dishId}" aria-label="${t('pos.addLabel', { dish: dishName(dishId) })}">${PLUS}</button>
                </span>
                <span class="row-figure">${formatSom(qty * priceOf[dishId])}</span>
              </li>`)}</ul>`}
          <p class="ticket-total"><span>${t('pos.total')}</span><span>${formatSom(total)}</span></p>
          <div class="actions">
            <button class="btn btn--primary" type="button" data-action="sell" ${lines.length === 0 ? 'disabled' : ''}>${t('pos.sell')}</button>
            <button class="btn btn--quiet" type="button" data-action="clear-ticket" ${lines.length === 0 ? 'disabled' : ''}>${t('pos.clear')}</button>
          </div>
        </aside>
        ${ctx.ui.lastSale ? resultPanel(state, ctx.ui.lastSale) : ''}
        </div>
      </div>`;
  },
  handlers: {
    'add-dish'(ctx, element) {
      const id = element.dataset.id ?? '';
      ctx.ui.ticket = { ...ctx.ui.ticket, [id]: (ctx.ui.ticket?.[id] ?? 0) + 1 };
      ctx.rerender();
    },
    'remove-dish'(ctx, element) {
      const id = element.dataset.id ?? '';
      ctx.ui.ticket = { ...ctx.ui.ticket, [id]: Math.max(0, (ctx.ui.ticket?.[id] ?? 0) - 1) };
      ctx.rerender();
    },
    'clear-ticket'(ctx) {
      ctx.ui.ticket = {};
      ctx.rerender();
    },
    sell(ctx) {
      const lines = ticketLines(ctx.ui.ticket ?? {});
      if (lines.length === 0) return;
      const state = ctx.getState();
      const priceOf = Object.fromEntries(state.dishes.map((d) => [d.id, d.price]));
      const before = state.shortfalls.length;
      ctx.ui.ticket = {};
      ctx.ui.lastSale = undefined;
      ctx.dispatch('sell', { lines, date: ctx.today });
      const shortfalls = ctx.getState().shortfalls.slice(before).map(({ ingredientId, qty }) => ({ ingredientId, qty }));
      const usage = ingredientUsage(lines, state.recipes);
      for (const { ingredientId, qty } of shortfalls) usage[ingredientId] -= qty;
      /** @type {SaleResult} */
      ctx.ui.lastSale = {
        portions: lines.reduce((sum, line) => sum + line.qty, 0),
        revenueTyiyn: lines.reduce((sum, line) => sum + line.qty * priceOf[line.dishId], 0),
        usage,
        shortfalls,
      };
      ctx.rerender();
      const title = document.getElementById('sale-title');
      title?.scrollIntoView({ block: 'nearest' });
      title?.focus({ preventScroll: true });
    },
  },
};
