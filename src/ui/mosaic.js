// @ts-check
// The neighbourhood as a 15 x 15 mosaic panel. Every venue is a 2 x 2 glazed
// block; a deal is drawn as ochre tesserae laid tile by tile from our block to
// the partner's. Positions are schematic but keep the venues' order by distance.

import { html } from './dom.js';

/** @typedef {{ row: number, col: number }} Block top-left cell of a 2 x 2 venue */
/** @typedef {[number, number]} Cell [row, col] */

export const PANEL_SIZE = 15;

/** Our café. */
export const OUR_BLOCK = Object.freeze({ row: 5, col: 1 });

/** Demo neighbours, placed so that nearer venues sit closer on the panel. */
export const NEIGHBOR_BLOCKS = Object.freeze({
  n3: { row: 3, col: 4 },
  n1: { row: 1, col: 8 },
  n4: { row: 9, col: 10 },
  n2: { row: 6, col: 12 },
  n5: { row: 12, col: 13 },
});

const MUTED = ['', 'm2', 'm3'];

/** @param {number} row @param {number} col */
const key = (row, col) => `${row}:${col}`;

/** @param {Block} block @returns {Cell[]} */
const cellsOf = (block) => [[block.row, block.col], [block.row, block.col + 1], [block.row + 1, block.col], [block.row + 1, block.col + 1]];

/** @param {Block} block @returns {Cell} */
const centerOf = (block) => [block.row + 0.5, block.col + 0.5];

/**
 * Cells sharing an edge with the block.
 * @param {Block} block
 * @param {number} size
 * @returns {Cell[]}
 */
function edgeNeighbours(block, size) {
  const { row: r, col: c } = block;
  /** @type {Cell[]} */
  const cells = [[r - 1, c], [r - 1, c + 1], [r + 2, c], [r + 2, c + 1], [r, c - 1], [r + 1, c - 1], [r, c + 2], [r + 1, c + 2]];
  return cells.filter(([row, col]) => row >= 0 && col >= 0 && row < size && col < size);
}

/** @param {Cell[]} cells @param {Cell} point */
function nearest(cells, point) {
  return cells.reduce((best, cell) => {
    const d = (cell[0] - point[0]) ** 2 + (cell[1] - point[1]) ** 2;
    const bestD = (best[0] - point[0]) ** 2 + (best[1] - point[1]) ** 2;
    return d < bestD ? cell : best;
  });
}

/**
 * A shortest tile-by-tile path from one venue to another that never crosses a
 * venue. Among equally short paths it prefers the staircase look of the
 * mosaic: step along whichever axis has further to go.
 * @param {Block} from
 * @param {Block} to
 * @param {Block[]} obstacles other venues (may include `from` and `to`)
 * @param {number} [size]
 * @returns {Cell[]} empty if there is no way through
 */
export function pathBetween(from, to, obstacles, size = PANEL_SIZE) {
  const blocked = new Set([from, to, ...obstacles].flatMap(cellsOf).map(([r, c]) => key(r, c)));
  /** @param {Cell} cell */
  const free = ([r, c]) => r >= 0 && c >= 0 && r < size && c < size && !blocked.has(key(r, c));

  const starts = edgeNeighbours(from, size).filter(free);
  const goals = edgeNeighbours(to, size).filter(free);
  if (starts.length === 0 || goals.length === 0) return [];
  const start = nearest(starts, centerOf(to));
  const goal = nearest(goals, centerOf(from));

  // Distance of every reachable cell to the goal (breadth-first search).
  /** @type {Map<string, number>} */
  const distance = new Map([[key(...goal), 0]]);
  /** @type {Cell[]} */
  const queue = [goal];
  for (let head = 0; head < queue.length; head += 1) {
    const [r, c] = queue[head];
    /** @type {Cell[]} */
    const next = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]];
    for (const cell of next) {
      if (free(cell) && !distance.has(key(...cell))) {
        distance.set(key(...cell), /** @type {number} */ (distance.get(key(r, c))) + 1);
        queue.push(cell);
      }
    }
  }
  if (!distance.has(key(...start))) return [];

  /** @type {Cell[]} */
  const path = [start];
  let [r, c] = start;
  while (r !== goal[0] || c !== goal[1]) {
    const here = /** @type {number} */ (distance.get(key(r, c)));
    const rowFirst = Math.abs(goal[0] - r) > Math.abs(goal[1] - c);
    /** @type {Cell[]} */
    const vertical = [[r - 1, c], [r + 1, c]];
    /** @type {Cell[]} */
    const horizontal = [[r, c - 1], [r, c + 1]];
    const options = rowFirst ? [...vertical, ...horizontal] : [...horizontal, ...vertical];
    const step = /** @type {Cell} */ (options.find((cell) => distance.get(key(...cell)) === here - 1));
    [r, c] = step;
    path.push(step);
  }
  return path;
}

/**
 * @param {{ blocks: (Block & { glaze: string })[], path?: Cell[], label: string, size?: number, animate?: boolean }} input
 */
export function mosaicPanel({ blocks, path = [], label, size = PANEL_SIZE, animate = false }) {
  /** @type {Map<string, string>} */
  const glazeAt = new Map();
  for (const block of blocks) for (const [r, c] of cellsOf(block)) glazeAt.set(key(r, c), block.glaze);
  const stepAt = new Map(path.map(([r, c], i) => [key(r, c), i]));

  const cells = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const glaze = glazeAt.get(key(r, c));
      const step = stepAt.get(key(r, c));
      if (glaze) cells.push(html`<i class="v-${glaze}"></i>`);
      else if (step !== undefined) cells.push(html`<i class="path" style="--i:${step}"></i>`);
      else {
        const muted = MUTED[(r * 7 + c * 3) % 3];
        cells.push(muted ? html`<i class="${muted}"></i>` : html`<i></i>`);
      }
    }
  }
  return html`<div class="mosaic${animate ? ' is-animating' : ''}" style="--cols:${size};--rows:${size}" role="img" aria-label="${label}">${cells}</div>`;
}

/**
 * Our block (brick while surplus is at risk, cobalt once rescued) and the
 * neighbours: turquoise for venues that need the product, ink for the rest.
 * @param {{ rescued?: boolean, active?: Set<string> }} [options]
 */
export function networkBlocks({ rescued = false, active = new Set() } = {}) {
  return [
    { ...OUR_BLOCK, glaze: rescued ? 'cobalt' : 'brick' },
    ...Object.entries(NEIGHBOR_BLOCKS).map(([id, block]) => ({ ...block, glaze: active.has(id) ? 'turquoise' : 'ink' })),
  ];
}

/**
 * The path for a deal with a neighbour, or none for an unknown venue.
 * @param {string} venueId
 * @returns {Cell[]}
 */
export function pathToNeighbor(venueId) {
  const target = NEIGHBOR_BLOCKS[/** @type {keyof typeof NEIGHBOR_BLOCKS} */ (venueId)];
  return target ? pathBetween(OUR_BLOCK, target, Object.values(NEIGHBOR_BLOCKS)) : [];
}
