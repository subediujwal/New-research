import assert from 'node:assert/strict';
import {
  buildFuturesResearch,
  isValidFuturesSymbol,
  parseCompletedCandles,
  rankMarketMovers,
} from '../src/research-engine.js';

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

const completed = parseCompletedCandles(rows, 3_000, 1_000);
assert.equal(completed.length, 2, 'forming candle must be excluded');
assert.equal(completed[0].time, 1_000);
assert.equal(completed[1].closeTime, 2_999);
assert.equal(parseCompletedCandles(rows, Number.NaN, 1_000).length, 0);
assert.equal(parseCompletedCandles([['bad']], 10_000, 1_000).length, 0);
assert.equal(parseCompletedCandles([candle(1_000, 2_000, 12)], 3_000, 1_000).length, 0,
  'invalid OHLC ranges must be excluded');

const clock = 70 * 86_400_000;
function makeCandles(intervalMs, direction = 'up', count = 60, lastVolume = 200, startPrice, stepScale = 1) {
  let close = startPrice ?? (direction === 'up' ? 100 : 200);
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    const change = direction === 'up'
      ? (i % 2 === 0 ? 1 : -0.5) * stepScale
      : (i % 2 === 0 ? -1 : 0.5) * stepScale;
    const next = close + change;
    const open = close;
    const high = Math.max(open, next) + 0.4;
    const low = Math.min(open, next) - 0.4;
    const volume = i === count - 1 ? lastVolume : 100;
    const openTime = i * intervalMs;
    const closeTime = openTime + intervalMs - 1;
    rows.push([openTime, String(open), String(high), String(low), String(next), String(volume), closeTime]);
    close = next;
  }
  return rows;
}
function build(overrides = {}) {
  const tradeServerTime = clock + 10_000;
  const raw1h = overrides.raw1h ?? makeCandles(3_600_000, 'up');
  const latestPrice = String(Number(raw1h.at(-1)?.[4] ?? 130));
  const defaults = {
    ticker: { symbol: 'BTCUSDT', lastPrice: latestPrice, priceChangePercent: '2.5', quoteVolume: '1000000000' },
    raw1h,
    raw4h: makeCandles(14_400_000, 'up'),
    raw1d: makeCandles(86_400_000, 'up'),
    funding: { lastFundingRate: '0.0001' },
    trades: [{ id: 7, price: latestPrice, time: tradeServerTime - 1_000 }],
    tradeSymbol: 'BTCUSDT',
    candleServerTime: clock,
    tradeServerTime,
    tradeReceivedAt: 1_800_000_000_000,
    tradeError: '',
    bookTicker: { symbol: 'BTCUSDT', bidPrice: '129.9', askPrice: '130.1', bidQty: '2', askQty: '3', time: tradeServerTime - 1_000 },
    bookServerTime: tradeServerTime,
    bookReceivedAt: 1_800_000_000_000,
    bookError: '',
  };
  return buildFuturesResearch({ ...defaults, ...overrides });
}

const bullish = build();
assert.equal(bullish.signal, 'BUY', 'aligned 1h/4h/1d evidence and a fresh trade may produce BUY');
assert.equal(bullish.tradeVerified, true);
assert.equal(bullish.trend1d, 'BULLISH');
assert.equal(bullish.price, bullish.bars.at(-1).close, 'verified trade price is the signal reference');
assert.ok(bullish.stop > 0 && bullish.stop < bullish.price);
assert.ok(bullish.target > bullish.price);
assert.ok(bullish.score >= 60 && bullish.score <= 95);
assert.equal(bullish.tradeReceivedAt, 1_800_000_000_000);
assert.equal(bullish.bookFresh, true);
assert.ok(Math.abs(bullish.spreadBps - 15.3846153846) < 0.0001);
assert.ok(Math.abs(bullish.bidNotionalUsd - 259.8) < 1e-9, 'bid notional should match the decimal fixture within floating-point precision');
assert.ok(Math.abs(bullish.askNotionalUsd - 390.3) < 1e-9, 'ask notional should match the decimal fixture within floating-point precision');
assert.equal(bullish.bookAgeMs, 1_000);

const bearish = build({
  ticker: { symbol: 'BTCUSDT', lastPrice: '170', priceChangePercent: '-2.5', quoteVolume: '1000000000' },
  raw1h: makeCandles(3_600_000, 'down'),
  raw4h: makeCandles(14_400_000, 'down'),
  raw1d: makeCandles(86_400_000, 'down'),
  trades: [{ id: 8, price: String(Number(makeCandles(3_600_000, 'down').at(-1)[4])), time: clock + 9_000 }],
});
assert.equal(bearish.signal, 'SELL', 'aligned bearish evidence and a fresh trade may produce SELL');
assert.ok(bearish.stop > bearish.price);
assert.ok(bearish.target > 0 && bearish.target < bearish.price);

const staleTrade = build({ trades: [{ price: '130', time: clock - 40_000 }] });
assert.equal(staleTrade.signal, 'HOLD');
assert.equal(staleTrade.tradeVerified, false);
assert.equal(staleTrade.stop, 0);
assert.ok(staleTrade.signalReasons.some(reason => reason.includes('stale')));

const futureTrade = build({ trades: [{ price: '130', time: clock + 11_000 }] });
assert.equal(futureTrade.signal, 'HOLD', 'future-dated trade must not authorize a directional scenario');

const mismatchedTrade = build({ tradeSymbol: 'ETHUSDT' });
assert.equal(mismatchedTrade.signal, 'HOLD', 'a different requested symbol must not authorize the signal');

const priceGap = build({ trades: [{ price: String(Number(makeCandles(3_600_000, 'up').at(-1)[4]) + 20), time: clock + 9_000 }] });
assert.equal(priceGap.tradeVerified, true);
assert.equal(priceGap.tradePriceAligned, false);
assert.equal(priceGap.signal, 'HOLD', 'a fresh but materially displaced trade price must force HOLD');
assert.ok(priceGap.signalReasons.some(reason => reason.includes('differs materially')));

const unavailableTrade = build({ trades: [], tradeError: 'Recent Futures trades unavailable (HTTP 451).' });
assert.equal(unavailableTrade.signal, 'HOLD');
assert.ok(unavailableTrade.signalReasons.some(reason => reason.includes('451')));

const insufficientDaily = build({ raw1d: makeCandles(86_400_000, 'up', 20) });
assert.equal(insufficientDaily.signal, 'HOLD');
assert.equal(insufficientDaily.trend1d, 'UNAVAILABLE');

const conflictingDaily = build({ raw1d: makeCandles(86_400_000, 'down') });
assert.equal(conflictingDaily.signal, 'HOLD', 'conflicting 1d direction must force HOLD');

const lowVolume = build({ raw1h: makeCandles(3_600_000, 'up', 60, 50) });
assert.equal(lowVolume.signal, 'HOLD', 'relative volume below 1x must force HOLD');

const tiny1h = makeCandles(3_600_000, 'down', 60, 200, 2, 0.01);
const tinyPrice = String(Number(tiny1h.at(-1)[4]));
const invalidRisk = build({
  ticker: { symbol: 'BTCUSDT', lastPrice: tinyPrice, priceChangePercent: '-2.5', quoteVolume: '1000000000' },
  raw1h: tiny1h,
  raw4h: makeCandles(14_400_000, 'down', 60, 200, 2, 0.01),
  raw1d: makeCandles(86_400_000, 'down', 60, 200, 2, 0.01),
  trades: [{ price: tinyPrice, time: clock + 9_000 }],
});
assert.equal(invalidRisk.signal, 'HOLD', 'non-positive target must force HOLD');

console.log('Research engine tests passed: candle finality, fresh trade verification, 1d confirmation, directional risk levels and fail-closed HOLD cases.');

const moverResult = rankMarketMovers([
  { symbol: 'AAAUSDT', lastPrice: '2', priceChangePercent: '18.5', quoteVolume: '500' },
  { symbol: 'BBBUSDT', lastPrice: '4', priceChangePercent: '-22', quoteVolume: '700' },
  { symbol: 'CCCUSDT', lastPrice: '3', priceChangePercent: '18.5', quoteVolume: '900' },
  { symbol: 'DDDUSDT', lastPrice: '5', priceChangePercent: '0', quoteVolume: '1000' },
  { symbol: 'BADUSDT', lastPrice: '0', priceChangePercent: '90', quoteVolume: '1000' },
  { symbol: 'NANUSDT', lastPrice: '2', priceChangePercent: 'Infinity', quoteVolume: '1000' },
  { symbol: 'MISSUSDT', lastPrice: '2', priceChangePercent: '5', quoteVolume: null },
  { symbol: 'AAAUSDT', lastPrice: '2', priceChangePercent: '99', quoteVolume: '9999' },
  { symbol: 'USDCUSDT', lastPrice: '1', priceChangePercent: '0.01', quoteVolume: '10000' },
], new Set(['AAAUSDT', 'BBBUSDT', 'CCCUSDT', 'DDDUSDT', 'BADUSDT', 'NANUSDT', 'MISSUSDT']));
assert.deepEqual(moverResult.gainers.map(row => row.symbol), ['CCCUSDT', 'AAAUSDT'],
  'gainers sort by 24h percentage change and break ties by quote volume');
assert.deepEqual(moverResult.losers.map(row => row.symbol), ['BBBUSDT'],
  'losers sort from the most negative 24h percentage change');
assert.equal(moverResult.gainers.some(row => row.change <= 0), false);
assert.equal(moverResult.losers.some(row => row.change >= 0), false);
assert.equal(rankMarketMovers([], new Set()).gainers.length, 0);
assert.equal(rankMarketMovers(null, new Set()).losers.length, 0);
assert.equal(rankMarketMovers([
  ...Array.from({ length: 15 }, (_, i) => ({
    symbol: 'C' + i + 'USDT', lastPrice: '1', priceChangePercent: String(i + 1), quoteVolume: '1',
  })),
], new Set(Array.from({ length: 15 }, (_, i) => 'C' + i + 'USDT'))).gainers.length, 10,
  'market mover lists are capped at ten');

assert.equal(parseCompletedCandles([
  candle(1_000, 1_999), candle(3_000, 3_999),
], 5_000, 1_000).length, 0, 'a missing interval must invalidate the complete candle window');
assert.equal(parseCompletedCandles([
  candle(1_000, 1_999), candle(2_000, 3_000),
], 5_000, 1_000).length, 0, 'incorrect provider close boundaries must invalidate the window');
assert.equal(parseCompletedCandles([
  candle(1_000, 1_999), candle(2_001, 3_000),
], 5_000, 1_000).length, 0, 'misaligned open times must invalidate the window');
assert.equal(parseCompletedCandles([
  candle(2_000, 2_999), candle(1_000, 1_999),
], 5_000, 1_000).length, 0, 'out-of-order windows must be rejected');

const staleBook = build({
  bookTicker: { symbol: 'BTCUSDT', bidPrice: '129.9', askPrice: '130.1', bidQty: '2', askQty: '3', time: clock - 100_000 },
});
assert.equal(staleBook.bookFresh, false);
assert.ok(staleBook.spreadBps > 0, 'a stale spread may be shown only with an explicit stale status');
assert.match(staleBook.bookError, /stale|timestamp/i);

const mismatchedBook = build({
  bookTicker: { symbol: 'ETHUSDT', bidPrice: '129.9', askPrice: '130.1', bidQty: '2', askQty: '3', time: clock + 9_000 },
});
assert.equal(mismatchedBook.spreadBps, null, 'a different symbol must never contribute spread data');

const crossedBook = build({
  bookTicker: { symbol: 'BTCUSDT', bidPrice: '131', askPrice: '130', bidQty: '2', askQty: '3', time: clock + 9_000 },
});
assert.equal(crossedBook.spreadBps, null, 'crossed or invalid book snapshots are rejected');

const unavailableBook = build({ bookTicker: null, bookError: 'Book ticker unavailable (HTTP 451).' });
assert.equal(unavailableBook.spreadBps, null);
assert.equal(unavailableBook.bookFresh, false);
assert.match(unavailableBook.bookError, /451/);
assert.equal(unavailableBook.signal, 'BUY', 'spread context is not an unvalidated signal gate');
