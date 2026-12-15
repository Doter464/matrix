import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splitQty } from '../src/core/units.js';
import { costOf, somToTyiyn, PRICE_BASE } from '../src/core/money.js';
import { mulberry32 } from '../src/core/random.js';

test('splitQty switches millilitres to litres from 1000', () => {
  assert.deepEqual(splitQty(1500, 'ml'), { value: 1.5, unit: 'l' });
});

test('splitQty keeps small millilitre amounts', () => {
  assert.deepEqual(splitQty(800, 'ml'), { value: 800, unit: 'ml' });
});

test('splitQty switches grams to kilograms and rounds to one decimal', () => {
  assert.deepEqual(splitQty(2349, 'g'), { value: 2.3, unit: 'kg' });
});

test('splitQty leaves pieces alone', () => {
  assert.deepEqual(splitQty(12, 'pcs'), { value: 12, unit: 'pcs' });
});

test('PRICE_BASE prices litres, kilograms and single pieces', () => {
  assert.deepEqual(PRICE_BASE, { ml: 1000, g: 1000, pcs: 1 });
});

test('costOf prices 20 L of milk at 75 som per litre as 1500 som', () => {
  assert.equal(costOf(20000, 'ml', 7500), 150000);
});

test('costOf prices pieces per piece', () => {
  assert.equal(costOf(3, 'pcs', 4500), 13500);
});

test('costOf rounds to whole tyiyn', () => {
  assert.equal(costOf(333, 'g', 1000), 333);
  assert.equal(costOf(1, 'ml', 7500), 8);
});

test('somToTyiyn converts som to integer tyiyn', () => {
  assert.equal(somToTyiyn(75), 7500);
  assert.equal(somToTyiyn(12.5), 1250);
});

test('mulberry32 is deterministic for the same seed', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const first = [a(), a(), a(), a(), a()];
  const second = [b(), b(), b(), b(), b()];
  assert.deepEqual(first, second);
});

test('mulberry32 differs between seeds and stays in [0, 1)', () => {
  const a = mulberry32(1);
  const b = mulberry32(2);
  assert.notEqual(a(), b());
  const r = mulberry32(99);
  for (let i = 0; i < 500; i += 1) {
    const value = r();
    assert.ok(value >= 0 && value < 1, `value out of range: ${value}`);
  }
});
