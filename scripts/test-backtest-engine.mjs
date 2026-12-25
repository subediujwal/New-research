import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { backtestFuturesStrategy } from '../src/backtest-engine.js';

const HOUR = 3_600_000;
const DAY = 86_400_000;

function candles(intervalMs, count, direction = 'up', stepScale = 1) {
  let close = 100;
  const rows = [];
  for (let index = 0; index < count; index += 1) {
    const change = direction === 'up'
      ? (index % 2 === 0 ? 1 : -0.5) * stepScale
      : (index % 2 === 0 ? -1 : 0.5) * stepScale;
    const next = close + change;
    const open = close;
    const high = Math.max(open, next) + 0.4 * stepScale;
    const low = Math.min(open, next) - 0.4 * stepScale;
    const openTime = index * intervalMs;
    rows.push([openTime, String(open), String(high), String(low), String(next), '200', openTime + intervalMs - 1]);
    close = next;
  }
  return rows;
}

const raw1h = candles(HOUR, 1_700, 'up', 0.25);
const raw4h = candles(4 * HOUR, 425, 'up', 0.5);
const raw1d = candles(DAY, 70, 'up', 1);
const tradeEvents = raw1h.map((row) => ({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  price: Number(row[4]),
  time: Number(row[6]),
}));
const dataAsOfTime = Number(raw1h.at(-1)[6]) + 1;

// Synthetic fixtures exercise the engine only; production must supply real aggTrades, not candle-derived events.
const report = backtestFuturesStrategy({
  exchange: 'binance_futures',
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents,
  dataAsOfTime,
  maximumHoldingBars: 12,
  feeBpsPerSide: 0,
  slippageBpsPerSide: 0,
});

assert.equal(report.schemaVersion, '1.0');
assert.equal(report.strategyVersion, 'futures-evidence-v1');
assert.equal(report.source.exchange, 'binance_futures');
assert.equal(report.source.tradeTape, 'synthetic_test_fixture');
assert.equal(report.evaluation.method, 'chronological_holdout');
assert.equal(report.evaluation.sourceAsOfTime, dataAsOfTime, 'the report must retain the exact source snapshot cutoff');
assert.equal(report.market.exchange, 'binance_futures');
assert.equal(report.market.symbol, 'BTCUSDT');
assert.ok(report.input.sourceAsOfTime === dataAsOfTime);
assert.equal(report.input.candleCounts['1h'], raw1h.length);

const tempDir = mkdtempSync(join(tmpdir(), 'futures-backtest-cli-'));
try {
  const inputPath = join(tempDir, 'synthetic-input.json');
  writeFileSync(inputPath, JSON.stringify({
    exchange: 'binance_futures',
    symbol: 'BTCUSDT',
    tradeTapeSource: 'synthetic_test_fixture',
    allowSyntheticTestFixture: true,
  }));
  const cliPath = fileURLToPath(new URL('./run-backtest.mjs', import.meta.url));
  const cliSyntax = spawnSync(process.execPath, ['--check', cliPath], { encoding: 'utf8' });
  assert.equal(cliSyntax.status, 0, 'the local backtest CLI must be valid JavaScript');
  const cliResult = spawnSync(process.execPath, [cliPath, inputPath], { encoding: 'utf8' });
  assert.equal(cliResult.status, 2, 'the CLI must reject synthetic test data as a performance input');
  assert.match(cliResult.stderr, /real Binance USD-M Futures aggTrades event tape is required/i);
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}

assert.ok(report.evaluation.startIndex > 0, 'the evaluation period must follow a chronological warmup segment');
assert.ok(report.signals.buy > 0, 'synthetic bullish fixtures should exercise the BUY signal path');
assert.equal(report.signals.sell, 0);
assert.ok(report.trades.count > 0, 'the fixture should produce closed trades');
assert.equal(report.trades.count, report.trades.details.length);
assert.equal(report.trades.count, report.trades.wins + report.trades.losses + report.trades.breakeven);
assert.ok(Number.isFinite(report.trades.expectancyNetR));
assert.ok(Number.isFinite(report.trades.maxDrawdownPct));
assert.ok(report.trades.averageHoldingHours <= 12);
assert.equal(report.assumptions.maximumHoldingBars, 12);
assert.match(report.assumptions.exit, /stop is assumed first/i);
assert.match(report.assumptions.tradeTape, /Binance USD-M Futures aggTrades event tape is required/i);
assert.equal(report.baselines.holdReturnPct, 0);
assert.match(report.baselines.comparisonNote, /not exposure-matched/i);

const withCosts = backtestFuturesStrategy({
  exchange: 'binance_futures', symbol: 'BTCUSDT', raw1h, raw4h, raw1d, tradeEvents, tradeTapeSource: 'synthetic_test_fixture', allowSyntheticTestFixture: true, dataAsOfTime,
  maximumHoldingBars: 12, feeBpsPerSide: 5, slippageBpsPerSide: 2,
});
assert.ok(withCosts.trades.netReturnPct < report.trades.netReturnPct,
  'fees and slippage must reduce the net return relative to the zero-cost fixture');

const bothHitBars = raw1h.map((row) => [...row]);
bothHitBars[1_200][2] = '100000';
bothHitBars[1_200][3] = '0.01';
const bothHitTrades = bothHitBars.map((row) => ({
  exchange: 'binance_futures', symbol: 'BTCUSDT', price: Number(row[4]), time: Number(row[6]),
}));
const stopFirst = backtestFuturesStrategy({
  exchange: 'binance_futures', symbol: 'BTCUSDT', raw1h: bothHitBars, raw4h, raw1d,
  tradeEvents: bothHitTrades, tradeTapeSource: 'synthetic_test_fixture', allowSyntheticTestFixture: true, dataAsOfTime, maximumHoldingBars: 12, feeBpsPerSide: 0, slippageBpsPerSide: 0,
});
assert.equal(stopFirst.trades.details[0]?.exitReason, 'stop_and_target_same_bar_stop_first',
  'when one hourly bar touches both levels, the backtest must assume the stop was hit first');

const gapBars = raw1h.map((row) => [...row]);
gapBars[1_200][1] = '100000';
gapBars[1_200][2] = '100001';
gapBars[1_200][3] = '99999';
gapBars[1_200][4] = '100000';
const gapEvents = gapBars.map((row) => ({
  exchange: 'binance_futures', symbol: 'BTCUSDT', price: Number(row[4]), time: Number(row[6]),
}));
const gapReport = backtestFuturesStrategy({
  exchange: 'binance_futures', symbol: 'BTCUSDT', raw1h: gapBars, raw4h, raw1d,
  tradeEvents: gapEvents, tradeTapeSource: 'synthetic_test_fixture', allowSyntheticTestFixture: true, dataAsOfTime, maximumHoldingBars: 12, feeBpsPerSide: 0, slippageBpsPerSide: 0,
});
assert.ok(gapReport.signals.skippedAfterGap > 0, 'entries invalidated by a next-open gap must be skipped rather than filled at an unrealistic price');


const missingTapeSource = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents,
  dataAsOfTime,
});
assert.equal(missingTapeSource.status, 'invalid_input', 'historical trade tape provenance must be explicit');

const unapprovedSyntheticTape = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents,
  tradeTapeSource: 'synthetic_test_fixture',
  dataAsOfTime,
});
assert.equal(unapprovedSyntheticTape.status, 'invalid_input',
  'synthetic fixtures must not be accepted unless the test-only flag is explicitly enabled');


const candleOnly = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT', raw1h, raw4h, raw1d, dataAsOfTime,
});
assert.equal(candleOnly.status, 'insufficient_data', 'candle-only input must not fabricate a fresh trade to pass the signal gate');

const noFreshTrades = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents: [tradeEvents.at(-1)],
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
  feeBpsPerSide: 0,
  slippageBpsPerSide: 0,
});
assert.equal(noFreshTrades.trades.count, 0, 'stale historical trade events must not authorize signals or entries');

const wrongSymbol = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents: [{ ...tradeEvents[0], symbol: 'ETHUSDT' }],
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(wrongSymbol.status, 'invalid_data', 'cross-symbol trade data must be rejected');

const wrongExchange = backtestFuturesStrategy({
  exchange: 'bybit',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents,
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(wrongExchange.status, 'invalid_input', 'other venues must not be mixed into a Binance Futures strategy backtest');

const wrongTradeVenue = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents: [{ ...tradeEvents[0], exchange: 'bybit' }],
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(wrongTradeVenue.status, 'invalid_data', 'trade tape must be from Binance USD-M Futures');

const futureTrade = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h,
  raw1d,
  tradeEvents: [{ exchange: 'binance_futures', symbol: 'BTCUSDT', price: 100, time: dataAsOfTime + 1 }],
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(futureTrade.status, 'invalid_data', 'future-dated events beyond the declared data snapshot must be rejected');

const formingCandle = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h: [...raw1h, [dataAsOfTime, '1', '2', '1', '2', '1', dataAsOfTime + HOUR - 1]],
  raw4h,
  raw1d,
  tradeEvents,
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(formingCandle.status, 'invalid_data', 'unfinished candles must not enter the historical dataset');

const futureHigherTimeframeCandle = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h,
  raw4h: [...raw4h, [dataAsOfTime, '1', '2', '1', '2', '1', dataAsOfTime + 4 * HOUR - 1]],
  raw1d,
  tradeEvents,
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(futureHigherTimeframeCandle.status, 'invalid_data', 'future-dated 4h candles must be excluded from the historical snapshot');

const invalidAssumptions = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT', raw1h, raw4h, raw1d, tradeEvents, tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true, dataAsOfTime, riskFraction: 0.2,
});
assert.equal(invalidAssumptions.status, 'invalid_input', 'risk sizing must remain bounded');

const invalidSymbol = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTC', raw1h, raw4h, raw1d, tradeEvents, tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true, dataAsOfTime,
});
assert.equal(invalidSymbol.status, 'invalid_input');

const insufficient = backtestFuturesStrategy({
  exchange: 'binance_futures',
  symbol: 'BTCUSDT',
  raw1h: candles(HOUR, 80),
  raw4h: candles(4 * HOUR, 20),
  raw1d: candles(DAY, 20),
  tradeEvents: [],
  tradeTapeSource: 'synthetic_test_fixture',
  allowSyntheticTestFixture: true,
  dataAsOfTime,
});
assert.equal(insufficient.status, 'insufficient_data');

console.log('Backtest engine tests passed: chronological holdout, historical trade freshness, no-lookahead entry, costs, risk sizing, baselines and invalid-data rejection.');
