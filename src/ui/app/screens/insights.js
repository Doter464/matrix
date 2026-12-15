// @ts-check
// Insights: why profit changed between the last two 4-week periods, split
// into causes that add up exactly, and the discounts worth making today.

import { html } from '../../dom.js';
import { t, formatSom, formatPct, formatDate } from '../../../i18n/index.js';
import { profitExplanation, markdownSuggestions } from '../../../state/selectors.js';
import { addDays } from '../../../core/dates.js';
import { stateChip } from '../../tiles.js';
import { dishName, whenText } from '../format.js';

/** Tiles in the longest cause bar. */
const BAR_TILES = 24;

/** @param {number} tyiyn */
const signedSom = (tyiyn) => (tyiyn > 0 ? `+${formatSom(tyiyn)}` : tyiyn < 0 ? `−${formatSom(-tyiyn)}` : formatSom(0));

/** @type {import('../screen.js').Screen} */
export const insightsScreen = {
  id: 'insights',
  titleKey: 'screen.insights',
  view(state, ctx) {
    const { totalTyiyn, causes } = profitExplanation(state);
    const largest = Math.max(1, ...causes.map((c) => Math.abs(c.amountTyiyn)));
    const markdowns = markdownSuggestions(state, ctx.today);
    const periodStart = addDays(ctx.today, -28);
    return html`
      <header class="screen-head">
        <h1>${t('screen.insights')}</h1>
        <p class="lede">${t('insights.lede')}</p>
      </header>
      <section class="window panel" aria-labelledby="profit-title">
        <h2 id="profit-title">${t('insights.profit.title', { from: formatDate(periodStart), to: formatDate(addDays(ctx.today, -1)) })}</h2>
        <p class="kpi-value ${totalTyiyn < 0 ? 'is-loss' : ''}">${signedSom(totalTyiyn)}</p>
        <ol class="causes">
          ${causes.map((cause) => {
            const tiles = cause.amountTyiyn === 0 ? 0 : Math.max(1, Math.round((Math.abs(cause.amountTyiyn) / largest) * BAR_TILES));
            return html`<li>
              <span class="cause-name">${t(`cause.${cause.key}`)}</span>
              <span class="cause-bar ${cause.amountTyiyn < 0 ? 'is-loss' : 'is-gain'}" aria-hidden="true">${Array.from({ length: tiles }, () => html`<i></i>`)}</span>
              <span class="cause-amount">${signedSom(cause.amountTyiyn)}</span>
              <span class="cause-action">${t(`action.${cause.action}`)}</span>
            </li>`;
          })}
        </ol>
        <p class="note">${t('insights.profit.note')}</p>
      </section>
      <section class="window panel" aria-labelledby="markdown-title">
        <h2 id="markdown-title">${t('insights.markdown.title')}</h2>
        ${markdowns.length === 0
          ? html`<p class="empty">${t('insights.markdown.empty')}</p>`
          : html`<ul class="rows">${markdowns.map((m) => html`<li>
              ${stateChip(m.daysLeft <= 1 ? 'risk' : 'soon', t(`reason.${m.reason}`))}
              <span class="row-name">${t('insights.markdown.row', {
                dish: dishName(m.dishId),
                qty: m.surplusQty,
                when: whenText(m.daysLeft),
              })}</span>
              <span class="row-figure">${t('insights.markdown.price', {
                old: formatSom(m.price),
                price: formatSom(m.newPrice),
                pct: formatPct(m.discountPct / 100),
              })}</span>
            </li>`)}</ul>
            <p class="note">${t('insights.markdown.note')}</p>`}
      </section>`;
  },
};
