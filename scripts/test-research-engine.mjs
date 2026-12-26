import assert from 'node:assert/strict';
import { isValidFuturesSymbol, parseCompletedCandles, normalizeBybitCandles, normalizeBybitTicker } from '../src/research-engine.js';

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


const bybitRows = [
  ['3000', '10', '12', '9', '11', '4', '44'],
  ['1000', '9', '11', '8', '10', '3', '30'],
  ['5000', '11', '13', '10', '12', '5', '60'],
];
const normalizedBybit = normalizeBybitCandles(bybitRows, 1000);
assert.deepEqual(normalizedBybit.map(row => row[0]), [1000, 3000, 5000]);
assert.equal(normalizedBybit[0][6], 1999);
assert.equal(parseCompletedCandles(normalizedBybit, 5000).length, 2);
assert.deepEqual(normalizeBybitCandles('invalid', 60000), []);
assert.deepEqual(normalizeBybitCandles(bybitRows, 0), []);
const bybitTicker = normalizeBybitTicker({
  symbol: 'BTCUSDT', lastPrice: '50000', price24hPcnt: '-0.025',
  turnover24h: '1200000000', fundingRate: '0.0001',
});
assert.equal(bybitTicker.priceChangePercent, -2.5);
assert.equal(bybitTicker.quoteVolume, 1200000000);
assert.equal(normalizeBybitTicker({symbol:'BTCUSDT'}), null);
console.log('Bybit fallback normalization tests passed.');
