import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n/index.js';
import { describeAnswer } from '../src/ui/app/answer.js';
import { whenText, formatPrice, toDisplayQty, fromDisplayQty } from '../src/ui/app/format.js';
import { pathBetween, mosaicPanel, OUR_BLOCK, NEIGHBOR_BLOCKS } from '../src/ui/mosaic.js';

const plain = (text) => text.replace(/[  ]/g, ' ');

test('describeAnswer reads a stock answer in both languages', () => {
  const answer = { key: 'voice.stock', params: { ingredientId: 'milk', qty: 27000, unit: 'ml' } };
  setLang('en');
  assert.equal(plain(describeAnswer(answer)), 'Milk: 27 L in stock.');
  setLang('ru');
  assert.equal(plain(describeAnswer(answer)), 'Молоко: на складе 27 л.');
  setLang('en');
});

test('describeAnswer names the expiry date of a spoken delivery', () => {
  const answer = {
    key: 'voice.added',
    params: { ingredientId: 'milk', qty: 10000, unit: 'ml' },
    action: { type: 'receive', payload: { ingredientId: 'milk', qty: 10000, expiresOn: '2026-12-21', unitCost: 7500 } },
  };
  assert.equal(plain(describeAnswer(answer)), 'Added 10 L of Milk, use by Dec 21.');
});

test('describeAnswer lists expiring items with when they expire', () => {
  const answer = { key: 'voice.expiring', params: { items: [{ ingredientId: 'croissant', qty: 24, unit: 'pcs', daysLeft: 1 }, { ingredientId: 'milk', qty: 20000, unit: 'ml', daysLeft: 2 }] } };
  assert.equal(plain(describeAnswer(answer)), 'Expiring soon: Croissants 24 pcs (tomorrow), Milk 20 L (in 2 days).');
});

test('whenText and formatPrice speak like people do', () => {
  assert.deepEqual([0, 1, 3].map(whenText), ['today', 'tomorrow', 'in 3 days']);
  assert.equal(plain(formatPrice(7500, 'ml')), '75 som/L');
});

test('pathBetween walks tile by tile from our block to the partner, never through a venue', () => {
  const path = pathBetween(OUR_BLOCK, NEIGHBOR_BLOCKS.n1, Object.values(NEIGHBOR_BLOCKS));
  assert.ok(path.length > 3);
  for (let i = 1; i < path.length; i += 1) {
    const [r0, c0] = path[i - 1];
    const [r1, c1] = path[i];
    assert.equal(Math.abs(r1 - r0) + Math.abs(c1 - c0), 1, `gap at step ${i}`);
  }
  const blocks = [OUR_BLOCK, ...Object.values(NEIGHBOR_BLOCKS)];
  const inside = ([r, c]) => blocks.some((b) => r >= b.row && r <= b.row + 1 && c >= b.col && c <= b.col + 1);
  assert.ok(!path.some(inside), 'path crosses a venue');
});

test('mosaicPanel draws 15 x 15 tiles with a glazed tile for every path step', () => {
  const path = pathBetween(OUR_BLOCK, NEIGHBOR_BLOCKS.n1, Object.values(NEIGHBOR_BLOCKS));
  const out = mosaicPanel({ blocks: [{ ...OUR_BLOCK, glaze: 'brick' }], path, label: 'map' }).value;
  assert.equal(out.split('<i').length - 1, 225);
  assert.equal(out.split('class="path"').length - 1, path.length);
});

test('quantities are typed in litres, kilograms or pieces and stored in ml, g or pcs', () => {
  assert.equal(toDisplayQty(27000, 'ml'), 27);
  assert.equal(toDisplayQty(1250, 'g'), 1.25);
  assert.equal(toDisplayQty(24, 'pcs'), 24);
  assert.equal(fromDisplayQty('12.5', 'ml'), 12500);
  assert.equal(fromDisplayQty('1,25', 'g'), 1250);
  assert.equal(fromDisplayQty(' 3 ', 'pcs'), 3);
  assert.equal(fromDisplayQty('', 'ml'), null);
  assert.equal(fromDisplayQty('abc', 'ml'), null);
  assert.equal(fromDisplayQty('-2', 'ml'), null);
});
