// @ts-check

/**
 * @typedef {object} HoltWintersModel
 * @property {number} alpha level smoothing
 * @property {number} beta trend smoothing
 * @property {number} gamma seasonal smoothing
 * @property {number} level level after the last observation
 * @property {number} trend trend after the last observation
 * @property {number[]} seasonals seasonal offsets; index 0 is the next period to forecast
 * @property {number} season season length (7 for a week of daily sales)
 */

const GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9];

/** @param {number[]} values */
const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length;

/**
 * Runs additive Holt-Winters over the series with fixed parameters.
 * @param {number[]} series
 * @param {number} season
 * @param {number} alpha
 * @param {number} beta
 * @param {number} gamma
 */
function smooth(series, season, alpha, beta, gamma) {
  const first = series.slice(0, season);
  let level = mean(first);
  let trend = (mean(series.slice(season, 2 * season)) - level) / season;
  const seasonals = first.map((value) => value - level);
  let sse = 0;

  for (let t = season; t < series.length; t += 1) {
    const y = series[t];
    const slot = t % season;
    const predicted = level + trend + seasonals[slot];
    sse += (y - predicted) ** 2;
    const previousLevel = level;
    level = alpha * (y - seasonals[slot]) + (1 - alpha) * (level + trend);
    trend = beta * (level - previousLevel) + (1 - beta) * trend;
    seasonals[slot] = gamma * (y - level) + (1 - gamma) * seasonals[slot];
  }

  const nextSlot = series.length % season;
  const rotated = [...seasonals.slice(nextSlot), ...seasonals.slice(0, nextSlot)];
  return { level, trend, seasonals: rotated, sse };
}

/**
 * Fits additive Holt-Winters, choosing alpha, beta and gamma by grid search on one-step-ahead squared error.
 * @param {number[]} series daily values, oldest first
 * @param {{ season?: number }} [options]
 * @returns {HoltWintersModel}
 */
export function fitHoltWinters(series, { season = 7 } = {}) {
  if (series.length < 2 * season) {
    throw new RangeError(`Holt-Winters needs at least ${2 * season} points, got ${series.length}`);
  }
  let best = null;
  for (const alpha of GRID) {
    for (const beta of GRID) {
      for (const gamma of GRID) {
        const fit = smooth(series, season, alpha, beta, gamma);
        if (best === null || fit.sse < best.sse) best = { alpha, beta, gamma, ...fit };
      }
    }
  }
  const { alpha, beta, gamma, level, trend, seasonals } = /** @type {NonNullable<typeof best>} */ (best);
  return { alpha, beta, gamma, level, trend, seasonals, season };
}

/**
 * @param {HoltWintersModel} model
 * @param {number} horizon number of future periods
 * @returns {number[]} never negative
 */
export function forecast(model, horizon) {
  return Array.from({ length: horizon }, (_, k) =>
    Math.max(0, model.level + (k + 1) * model.trend + model.seasonals[k % model.season]));
}

/**
 * Baseline: "same day last week".
 * @param {number[]} series
 * @param {number} horizon
 * @param {number} [season]
 * @returns {number[]}
 */
export function seasonalNaive(series, horizon, season = 7) {
  const lastSeason = series.slice(-season);
  return Array.from({ length: horizon }, (_, k) => lastSeason[k % season]);
}

/**
 * Weighted absolute percentage error: sum of |error| over sum of |actual|.
 * Unlike MAPE it stays defined when single days are zero.
 * @param {number[]} actual
 * @param {number[]} predicted
 * @returns {number}
 */
export function wape(actual, predicted) {
  if (actual.length !== predicted.length) {
    throw new RangeError(`wape needs equal lengths, got ${actual.length} and ${predicted.length}`);
  }
  let error = 0;
  let total = 0;
  actual.forEach((value, i) => {
    error += Math.abs(value - predicted[i]);
    total += Math.abs(value);
  });
  if (total === 0) return error === 0 ? 0 : Infinity;
  return error / total;
}

/**
 * Trains on everything except the last `holdout` days and scores both the model and the baseline on them.
 * @param {number[]} series
 * @param {{ holdout?: number, season?: number }} [options]
 */
export function backtest(series, { holdout = 14, season = 7 } = {}) {
  const train = series.slice(0, -holdout);
  const actual = series.slice(-holdout);
  const predicted = forecast(fitHoltWinters(train, { season }), holdout);
  const baselinePredicted = seasonalNaive(train, holdout, season);
  return {
    model: { wape: wape(actual, predicted) },
    baseline: { wape: wape(actual, baselinePredicted) },
    actual,
    predicted,
    baselinePredicted,
  };
}

/**
 * Backtests several series (e.g. every dish on the menu) and pools their
 * errors into one WAPE, so busy dishes weigh more than rare ones. A single
 * small series is noisy; the pooled figure is the honest quality measure.
 * @param {number[][]} seriesList
 * @param {{ holdout?: number, season?: number }} [options]
 */
export function backtestMany(seriesList, options) {
  const results = seriesList.map((series) => backtest(series, options));
  const actual = results.flatMap((r) => r.actual);
  return {
    model: { wape: wape(actual, results.flatMap((r) => r.predicted)) },
    baseline: { wape: wape(actual, results.flatMap((r) => r.baselinePredicted)) },
  };
}
