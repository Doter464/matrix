// @ts-check
// Every graphic in Matrix is built from square tesserae, like the mosaic
// panels on Bishkek's Soviet-modernist façades. These helpers return markup;
// css/base.css gives the tiles their size and glaze.

import { html } from './dom.js';

/** @typedef {'fresh' | 'soon' | 'risk' | 'rescued' | 'lost'} TileState */

/**
 * A column of tiles per day: solid for actual days, ghost tiles for the forecast.
 * A small but non-zero day keeps at least one tile.
 * @param {{ actual: number[], forecast: number[], maxTiles?: number, label: string }} input
 */
export function tileBars({ actual, forecast, maxTiles = 10, label }) {
  const peak = Math.max(1, ...actual, ...forecast);
  /** @param {number} value */
  const tilesFor = (value) => (value <= 0 ? 0 : Math.max(1, Math.round((value / peak) * maxTiles)));
  /** @param {number} value @param {boolean} ghost */
  const column = (value, ghost) => html`<span class="tile-col${ghost ? ' is-forecast' : ''}">${Array.from(
    { length: tilesFor(value) },
    () => (ghost ? html`<i class="tile ghost"></i>` : html`<i class="tile"></i>`),
  )}</span>`;
  return html`<div class="tile-bars" role="img" aria-label="${label}">${actual.map((v) => column(v, false))}${forecast.map((v) => column(v, true))}</div>`;
}

/**
 * A row of ten tiles with a share of them glazed, for scores between 0 and 1.
 * @param {number} share
 * @param {number} [total]
 */
export function scoreTiles(share, total = 10) {
  const on = Math.round(Math.min(1, Math.max(0, share)) * total);
  return html`<span class="score-tiles" aria-hidden="true">${Array.from({ length: total }, (_, i) => (i < on ? html`<i class="tile on"></i>` : html`<i class="tile"></i>`))}</span>`;
}

/**
 * @param {TileState} state
 * @param {string} label already translated
 */
export function stateChip(state, label) {
  return html`<span class="chip chip--${state}"><i class="chip-tile" aria-hidden="true"></i>${label}</span>`;
}

/** The 3×3 tessera mark: one brick tile (a venue with surplus), one turquoise (the one that takes it). */
export function logoMark() {
  return html`<span class="logo-mark" aria-hidden="true"><i></i><i class="a"></i><i></i><i></i><i></i><i></i><i></i><i></i><i class="b"></i></span>`;
}
