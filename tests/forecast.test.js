import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitHoltWinters, forecast, seasonalNaive, wape, backtest, backtestMany } from '../src/core/forecast.js';
import { mulberry32 } from '../src/core/random.js';

const WEEK = [0, 5, 10, 15, 30, 40, -20];

/** 90 days of trended, weekly-seasonal sales with seeded noise. */
function trendedWeeklySeries() {
  const rand = mulberry32(7);
  return Array.from({ length: 90 }, (_, t) => 100 + 0.5 * t + WEEK[t % 7] + (rand() - 0.5) * 10);
}

test('wape is total absolute error over total actual', () => {
  assert.equal(wape([10, 10], [8, 12]), 0.2);
});

test('wape of all-zero actuals with no error is 0', () => {
  assert.equal(wape([0, 0], [0, 0]), 0);
});

test('wape rejects series of different lengths', () => {
  assert.throws(() => wape([1], [1, 2]), RangeError);
});

test('seasonalNaive repeats the last season', () => {
  const series = Array.from({ length: 14 }, (_, i) => i + 1);
  assert.deepEqual(seasonalNaive(series, 7), [8, 9, 10, 11, 12, 13, 14]);
});

test('fitHoltWinters needs at least two full seasons', () => {
  assert.throws(() => fitHoltWinters(Array.from({ length: 13 }, () => 5)), RangeError);
});

test('forecast returns the requested horizon with no negative values', () => {
  const declining = Array.from({ length: 28 }, (_, t) => Math.max(0, 30 - t * 1.2) + (t % 7));
  const result = forecast(fitHoltWinters(declining), 14);
  assert.equal(result.length, 14);
  assert.ok(result.every((value) => value >= 0), `negative value in ${result}`);
});

test('fitted smoothing parameters stay inside (0, 1)', () => {
  const model = fitHoltWinters(trendedWeeklySeries());
  for (const key of /** @type {const} */ (['alpha', 'beta', 'gamma'])) {
    assert.ok(model[key] > 0 && model[key] < 1, `${key} = ${model[key]}`);
  }
  assert.equal(model.seasonals.length, 7);
});

test('backtestMany pools the errors of several series into one WAPE', () => {
  const a = trendedWeeklySeries();
  const b = a.map((value) => value * 2);
  const ra = backtest(a);
  const rb = backtest(b);
  const pooled = backtestMany([a, b]);
  assert.equal(pooled.model.wape, wape([...ra.actual, ...rb.actual], [...ra.predicted, ...rb.predicted]));
  assert.equal(pooled.baseline.wape, wape([...ra.actual, ...rb.actual], [...ra.baselinePredicted, ...rb.baselinePredicted]));
});

test('Holt-Winters beats seasonal naive on trended weekly data', () => {
  const result = backtest(trendedWeeklySeries());
  assert.equal(result.actual.length, 14);
  assert.equal(result.predicted.length, 14);
  assert.ok(result.model.wape < result.baseline.wape,
    `model ${result.model.wape} should beat baseline ${result.baseline.wape}`);
});
