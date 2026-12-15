// @ts-check
// Stock: everything on hand batch by batch, deliveries in, write-offs out,
// and the stock count that turns gaps into named shortages.

import { html } from '../../dom.js';
import { t, formatSom, formatQty, formatDate, formatPct } from '../../../i18n/index.js';
import { stockRows } from '../../../state/selectors.js';
import { ingredientOf } from '../../../state/lookup.js';
import { costOf } from '../../../core/money.js';
import { addDays, daysUntil } from '../../../core/dates.js';
import { stateChip } from '../../tiles.js';
import { ingredientName, priceUnitName, fromDisplayQty, parseDecimal, qtyInputValue, whenText } from '../format.js';

/** @typedef {import('../../../types.js').State} State */
/** @typedef {{ ingredientId: string, amount: string, expiresOn: string, price: string, error?: string }} ReceiveDraft */

const STATE_CHIP = /** @type {const} */ ({ out: 'lost', risk: 'risk', soon: 'soon', fresh: 'fresh' });
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Moves focus to the control a step leads to, once it is on the page. @param {string} selector */
function focusFirst(selector) {
  const target = document.querySelector(selector);
  if (target instanceof HTMLElement) target.focus();
}

/**
 * A fresh delivery form for an ingredient: its shelf life and today's price.
 * @param {State} state
 * @param {string} ingredientId
 * @param {string} today
 * @returns {ReceiveDraft}
 */
function freshDraft(state, ingredientId, today) {
  const ingredient = ingredientOf(state, ingredientId);
  return { ingredientId, amount: '', expiresOn: addDays(today, ingredient.shelfLifeDays), price: String(ingredient.price / 100) };
}

/**
 * @param {State} state
 * @param {ReturnType<typeof stockRows>[number]} row
 * @param {string} today
 */
function stateLabel(state, row, today) {
  if (row.state === 'out') return t('stock.state.out');
  if (row.state === 'risk' && row.surplusQty > 0) return t('stock.state.surplus', { qty: formatQty(row.surplusQty, row.unit) });
  if (row.state === 'risk' || row.state === 'soon') return t('today.alert.expires', { when: whenText(row.daysLeft ?? 0) });
  return t('state.fresh');
}

/**
 * @param {State} state
 * @param {ReturnType<typeof stockRows>[number]} row
 * @param {{ counting: boolean, confirm?: string, today: string }} options
 */
function stockRow(state, row, { counting, confirm, today }) {
  const name = ingredientName(row.ingredientId);
  const inputId = `count-${row.ingredientId}`;
  return html`<tr>
    <th scope="row">${counting ? html`<label for="${inputId}">${name}</label>` : name}</th>
    <td class="num">${counting
      ? html`<span class="count-field"><input class="input input--count" id="${inputId}" name="${row.ingredientId}" inputmode="decimal" autocomplete="off"
          value="${qtyInputValue(row.onHand, row.unit)}"><span>${priceUnitName(row.unit)}</span></span>`
      : formatQty(row.onHand, row.unit)}</td>
    <td>
      ${row.batches.length === 0
        ? html`<span class="muted">${t('stock.noBatches')}</span>`
        : html`<ul class="batches">${row.batches.map((batch) => html`<li>
            <span>${t('stock.batch', { qty: formatQty(batch.qty, row.unit), date: formatDate(batch.expiresOn) })}</span>
            ${counting
              ? ''
              : confirm === batch.id
                ? html`<span class="confirm">
                    <button class="btn btn--small btn--danger" type="button" data-action="write-off" data-id="${batch.id}">${t('stock.writeOff.confirm', {
                      qty: formatQty(batch.qty, row.unit),
                      value: formatSom(costOf(batch.qty, row.unit, batch.unitCost)),
                    })}</button>
                    <button class="btn btn--small btn--quiet" type="button" data-action="cancel-write-off" data-id="${batch.id}">${t('stock.cancel')}</button>
                  </span>`
                : html`<button class="link-button" type="button" data-action="ask-write-off" data-id="${batch.id}"
                    aria-label="${t('stock.writeOff.label', { ingredient: name, date: formatDate(batch.expiresOn) })}">${t('stock.writeOff')}</button>`}
          </li>`)}</ul>`}
    </td>
    <td>${stateChip(STATE_CHIP[row.state], stateLabel(state, row, today))}</td>
  </tr>`;
}

/**
 * @param {State} state
 * @param {ReceiveDraft} draft
 */
function receiveForm(state, draft) {
  const ingredient = ingredientOf(state, draft.ingredientId);
  const unit = priceUnitName(ingredient.unit);
  return html`
    <form class="window panel receive" data-action="receive" aria-labelledby="receive-title" novalidate>
      <h2 id="receive-title">${t('stock.receive.title')}</h2>
      <label class="field"><span>${t('stock.receive.product')}</span>
        <select class="input" name="ingredientId" data-action="receive-field">
          ${state.ingredients.map((i) => html`<option value="${i.id}" ${i.id === draft.ingredientId ? 'selected' : ''}>${ingredientName(i.id)}</option>`)}
        </select>
      </label>
      <label class="field"><span>${t('stock.receive.amount', { unit })}</span>
        <input class="input" name="amount" inputmode="decimal" autocomplete="off" data-action="receive-field" value="${draft.amount}"
          aria-invalid="${draft.error === 'amount' ? 'true' : 'false'}" ${draft.error === 'amount' ? html`aria-describedby="receive-error"` : ''}>
      </label>
      <label class="field"><span>${t('stock.receive.expires')}</span>
        <input class="input" type="date" name="expiresOn" data-action="receive-field" value="${draft.expiresOn}"
          aria-invalid="${draft.error === 'expiresOn' ? 'true' : 'false'}" ${draft.error === 'expiresOn' ? html`aria-describedby="receive-error"` : ''}>
      </label>
      <label class="field"><span>${t('stock.receive.price', { unit })}</span>
        <input class="input" name="price" inputmode="decimal" autocomplete="off" data-action="receive-field" value="${draft.price}"
          aria-invalid="${draft.error === 'price' ? 'true' : 'false'}" ${draft.error === 'price' ? html`aria-describedby="receive-error"` : ''}>
      </label>
      ${draft.error ? html`<p class="error" id="receive-error" role="alert">${t(`stock.receive.error.${draft.error}`)}</p>` : ''}
      <button class="btn btn--primary" type="submit">${t('stock.receive.submit')}</button>
    </form>`;
}

/** @param {State} state */
function lastCount(state) {
  const last = state.counts.at(-1);
  if (!last) return '';
  return html`
    <section class="window panel" aria-labelledby="count-title">
      <h2 id="count-title" tabindex="-1">${t('stock.count.resultTitle', { date: formatDate(last.date) })}</h2>
      ${last.shortages.length === 0
        ? html`<p class="empty">${t('stock.count.clean')}</p>`
        : html`<ul class="rows">${last.shortages.map((s) => {
          const { unit } = ingredientOf(state, s.ingredientId);
          return html`<li>${stateChip('risk', t('today.alert.shortage'))}<span class="row-name">${ingredientName(s.ingredientId)}</span><span class="row-figure">${t('stock.count.row', {
            qty: formatQty(s.variance, unit),
            pct: formatPct(s.variancePct),
            value: formatSom(s.valueTyiyn),
          })}</span></li>`;
        })}</ul>
          <p class="note">${t('stock.count.note')}</p>`}
    </section>`;
}

/** @type {import('../screen.js').Screen} */
export const stockScreen = {
  id: 'stock',
  titleKey: 'screen.stock',
  view(state, ctx) {
    const counting = Boolean(ctx.ui.counting);
    /** @type {ReceiveDraft} */
    const draft = ctx.ui.receive ?? (ctx.ui.receive = freshDraft(state, state.ingredients[0].id, ctx.today));
    const rows = stockRows(state, ctx.today);
    const table = html`
      <div class="table-scroll window"><table class="table">
        <caption class="visually-hidden">${t('stock.caption')}</caption>
        <thead><tr>
          <th scope="col">${t('stock.col.product')}</th>
          <th scope="col" class="num">${counting ? t('stock.col.counted') : t('stock.col.onHand')}</th>
          <th scope="col">${t('stock.col.batches')}</th>
          <th scope="col">${t('stock.col.state')}</th>
        </tr></thead>
        <tbody>${rows.map((row) => stockRow(state, row, { counting, confirm: ctx.ui.confirm, today: ctx.today }))}</tbody>
      </table></div>`;
    return html`
      <header class="screen-head screen-head--actions">
        <div>
          <h1>${t('screen.stock')}</h1>
          <p class="lede">${t('stock.lede')}</p>
        </div>
        ${counting ? '' : html`<button class="btn btn--outline" type="button" data-action="start-count">${t('stock.count.start')}</button>`}
      </header>
      <div class="split">
        <div class="stack">
          ${counting
            ? html`<form class="stack" data-action="count" aria-labelledby="counting-title" novalidate>
                <div class="count-bar">
                  <div>
                    <h2 id="counting-title" tabindex="-1">${t('stock.count.title')}</h2>
                    <p class="note">${t('stock.count.help')}</p>
                  </div>
                  <div class="actions">
                    <button class="btn btn--primary" type="submit">${t('stock.count.save')}</button>
                    <button class="btn btn--quiet" type="button" data-action="cancel-count">${t('stock.cancel')}</button>
                  </div>
                </div>
                ${ctx.ui.countError ? html`<p class="error" role="alert">${t('stock.count.error', { list: ctx.ui.countError })}</p>` : ''}
                ${table}
              </form>`
            : table}
          ${lastCount(state)}
        </div>
        ${receiveForm(state, draft)}
      </div>`;
  },
  handlers: {
    'start-count'(ctx) {
      ctx.ui.counting = true;
      ctx.ui.countError = undefined;
      ctx.ui.confirm = undefined;
      ctx.rerender();
      focusFirst('#counting-title');
    },
    'cancel-count'(ctx) {
      ctx.ui.counting = false;
      ctx.ui.countError = undefined;
      ctx.rerender();
    },
    count(ctx, element) {
      const state = ctx.getState();
      const form = /** @type {HTMLFormElement} */ (element);
      /** @type {Record<string, number>} */
      const counts = {};
      const invalid = [];
      for (const ingredient of state.ingredients) {
        const field = /** @type {HTMLInputElement | null} */ (form.elements.namedItem(ingredient.id));
        if (!field) continue;
        const qty = fromDisplayQty(field.value, ingredient.unit);
        if (qty === null) invalid.push(ingredientName(ingredient.id));
        else counts[ingredient.id] = qty;
      }
      if (invalid.length > 0) {
        ctx.ui.countError = invalid.join(', ');
        ctx.rerender();
        return;
      }
      ctx.ui.counting = false;
      ctx.ui.countError = undefined;
      ctx.dispatch('count', { counts, date: ctx.today });
      const shortages = ctx.getState().counts.at(-1)?.shortages.length ?? 0;
      ctx.notify(shortages > 0 ? t('stock.count.saved', { n: shortages }) : t('stock.count.clean'));
      focusFirst('#count-title');
    },
    'ask-write-off'(ctx, element) {
      ctx.ui.confirm = element.dataset.id;
      ctx.rerender();
      focusFirst(`[data-action="write-off"][data-id="${CSS.escape(element.dataset.id ?? '')}"]`);
    },
    'cancel-write-off'(ctx, element) {
      ctx.ui.confirm = undefined;
      ctx.rerender();
      focusFirst(`[data-action="ask-write-off"][data-id="${CSS.escape(element.dataset.id ?? '')}"]`);
    },
    'write-off'(ctx, element) {
      const state = ctx.getState();
      const batch = state.batches.find((b) => b.id === element.dataset.id);
      ctx.ui.confirm = undefined;
      if (!batch) {
        ctx.rerender();
        return;
      }
      const { unit } = ingredientOf(state, batch.ingredientId);
      ctx.dispatch('writeOff', { batchId: batch.id, qty: batch.qty });
      ctx.notify(t('stock.writeOff.done', {
        ingredient: ingredientName(batch.ingredientId),
        qty: formatQty(batch.qty, unit),
        value: formatSom(costOf(batch.qty, unit, batch.unitCost)),
      }));
    },
    'receive-field'(ctx, element) {
      const field = /** @type {HTMLInputElement | HTMLSelectElement} */ (element);
      /** @type {ReceiveDraft} */
      const draft = ctx.ui.receive;
      if (field.name === 'ingredientId') {
        ctx.ui.receive = { ...freshDraft(ctx.getState(), field.value, ctx.today), amount: draft.amount };
        ctx.rerender();
        return;
      }
      ctx.ui.receive = { ...draft, [field.name]: field.value, error: undefined };
    },
    receive(ctx, element) {
      const state = ctx.getState();
      const form = /** @type {HTMLFormElement} */ (element);
      const value = (/** @type {string} */ name) => /** @type {HTMLInputElement} */ (form.elements.namedItem(name)).value;
      /** @type {ReceiveDraft} */
      const draft = { ingredientId: value('ingredientId'), amount: value('amount'), expiresOn: value('expiresOn'), price: value('price') };
      const ingredient = ingredientOf(state, draft.ingredientId);
      const qty = fromDisplayQty(draft.amount, ingredient.unit);
      const priceSom = parseDecimal(draft.price);
      let error;
      if (!qty) error = 'amount';
      else if (!ISO_DATE.test(draft.expiresOn) || daysUntil(draft.expiresOn, ctx.today) < 0) error = 'expiresOn';
      else if (priceSom === null) error = 'price';
      if (error || !qty || priceSom === null) {
        ctx.ui.receive = { ...draft, error };
        ctx.rerender();
        focusFirst('.receive [aria-invalid="true"]');
        return;
      }
      ctx.ui.receive = { ...draft, amount: '' };
      ctx.dispatch('receive', { ingredientId: ingredient.id, qty, expiresOn: draft.expiresOn, unitCost: Math.round(priceSom * 100) });
      ctx.notify(t('voice.added', { ingredient: ingredientName(ingredient.id), qty: formatQty(qty, ingredient.unit), date: formatDate(draft.expiresOn) }));
    },
  },
};
