import assert from 'node:assert/strict';
import { isValidFuturesSymbol, parseCompletedCandles, candleSeriesProblem, cooldownMs, formatPrice, isSnapshotStale } from '../src/research-engine.js';

assert.equal(isValidFuturesSymbol('BTCUSDT'), true);
assert.equal(isValidFuturesSymbol('ETHUSDT'), true);
assert.equal(isValidFuturesSymbol('BTC'), false);
assert.equal(isValidFuturesSymbol('BTCUSDT/../time'), false);

const candle = (openTime, closeTime, close = 10) => [
  openTime, '9', '11', '8', String(close), '100', closeTime,
];
const rows = [
  candle(1_000, 1_999, 10),
  candle(2_000, 2_999, 10.5),
  candle(3_000, 3_999, 11),
];

const completed = parseCompletedCandles(rows, 3_000);
assert.equal(completed.length, 2, 'forming candle must be excluded');
assert.equal(completed[0].time, 1_000);
assert.equal(completed[1].closeTime, 2_999);
assert.equal(parseCompletedCandles(rows, Number.NaN).length, 0);
assert.equal(parseCompletedCandles([['bad']], 10_000).length, 0);
assert.equal(parseCompletedCandles([candle(1_000, 2_000, 12)], 3_000).length, 0,
  'invalid OHLC ranges must be excluded');
console.log('Research engine tests passed: completed-candle filtering and invalid OHLC rejection.');

const series = [0, 1000, 2000].map((time) => ({ time, closeTime: time + 999 }));
assert.equal(candleSeriesProblem(series, 1000, 3500), '');
assert.equal(candleSeriesProblem([series[0], series[2]], 1000, 3500), 'gap');
assert.equal(candleSeriesProblem([series[1], series[0]], 1000, 3500), 'gap', 'out-of-order history is rejected');
assert.equal(candleSeriesProblem(series, 1000, 70_000), 'stale');
assert.equal(candleSeriesProblem([], 1000, 1), 'empty');
assert.equal(cooldownMs(200, null), 0);
assert.equal(cooldownMs(429, '7'), 7000);
assert.equal(cooldownMs(429, null), 60_000);
assert.equal(cooldownMs(418, null), 120_000);
assert.equal(cooldownMs(451, null), 300_000);
assert.equal(formatPrice(0.00000012345), '0.00000012345', 'tiny prices must not round to zero');
assert.equal(isSnapshotStale(0, 1, true), false);
assert.equal(isSnapshotStale(1, 2, true), true);
assert.equal(isSnapshotStale(1, 200_000, false), true);
assert.equal(isSnapshotStale(1, 2, false), false);
console.log('Freshness, gap, cooldown and price-format tests passed.');
