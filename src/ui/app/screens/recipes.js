// @ts-check
// Techcards: what goes into each portion, what it costs at today's purchase
// prices, and what is left of the menu price. Read-only in the demo.

import { html } from '../../dom.js';
import { t, formatSom, formatQty, formatPct } from '../../../i18n/index.js';
import { recipeCosts } from '../../../state/selectors.js';
import { scoreTiles } from '../../tiles.js';
import { dishName, ingredientName } from '../format.js';

/** @type {import('../screen.js').Screen} */
export const recipesScreen = {
  id: 'recipes',
  titleKey: 'screen.recipes',
  view(state) {
    const rows = recipeCosts(state);
    return html`
      <header class="screen-head">
        <h1>${t('screen.recipes')}</h1>
        <p class="lede">${t('recipes.lede')}</p>
      </header>
      <div class="table-scroll window"><table class="table">
        <caption class="visually-hidden">${t('recipes.caption')}</caption>
        <thead><tr>
          <th scope="col">${t('recipes.col.dish')}</th>
          <th scope="col">${t('recipes.col.composition')}</th>
          <th scope="col" class="num">${t('recipes.col.cost')}</th>
          <th scope="col" class="num">${t('recipes.col.price')}</th>
          <th scope="col">${t('recipes.col.margin')}</th>
        </tr></thead>
        <tbody>${rows.map((row) => html`<tr>
          <th scope="row">${dishName(row.dishId)}</th>
          <td><ul class="composition">${row.lines.map((line) => html`<li>
            <span>${ingredientName(line.ingredientId)}</span>
            <span class="muted">${formatQty(line.qty, line.unit)} · ${formatSom(line.costTyiyn)}</span>
          </li>`)}</ul></td>
          <td class="num">${formatSom(row.costTyiyn)}</td>
          <td class="num">${formatSom(row.priceTyiyn)}</td>
          <td><span class="margin">${scoreTiles(row.margin)}<span>${formatPct(row.margin)}</span></span></td>
        </tr>`)}</tbody>
      </table></div>
      <p class="note">${t('recipes.note')}</p>`;
  },
};
