import { buildFuturesResearch, isValidFuturesSymbol, parseCompletedCandles } from './research-engine.js';

const HOUR_MS = 3_600_000;
const FOUR_HOURS_MS = 14_400_000;
const DAY_MS = 86_400_000;
const STRATEGY_VERSION = 'futures-evidence-v1';
const Z_95 = 1.96;

function wilsonInterval(wins, losses) {
  const n = wins + losses;
  if (!n) return null;
  const p = wins / n;
  const z2 = Z_95 * Z_95;
  const denominator = 1 + z2 / n;
  const centre = (p + z2 / (2 * n)) / denominator;
  const margin = Z_95 * Math.sqrt((p * (1 - p) / n) + (z2 / (4 * n * n))) / denominator;
  return [Math.max(0, centre - margin), Math.min(1, centre + margin)];
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
}

function sampleStdDev(values) {
  if (values.length < 2) return null;
  const average = mean(values);
  return Math.sqrt(values.reduce((sum, value) => sum + ((value - average) ** 2), 0) / (values.length - 1));
}

function summarizeTrades(trades, evaluationBars, buySignals, sellSignals, barsSkippedWhilePositionOpen, gapSkipped, options, bars1h, symbol, candleCounts, tradeEventCount, tradeTapeSource) {
  const wins = trades.filter((trade) => trade.netR > 1e-12);
  const losses = trades.filter((trade) => trade.netR < -1e-12);
  const breakeven = trades.length - wins.length - losses.length;
  const winRs = wins.map((trade) => trade.netR);
  const lossRs = losses.map((trade) => trade.netR);
  const netRs = trades.map((trade) => trade.netR);
  const grossWins = winRs.reduce((sum, value) => sum + value, 0);
  const grossLosses = Math.abs(lossRs.reduce((sum, value) => sum + value, 0));
  const expectancyR = mean(netRs);
  const stdDevR = sampleStdDev(netRs);
  const standardErrorR = stdDevR === null ? null : stdDevR / Math.sqrt(netRs.length);
  const equity = [];
  let balance = 1;
  let peak = 1;
  let maxDrawdown = 0;
  for (const trade of trades) {
    balance *= Math.max(0, 1 + trade.netR * options.riskFraction);
    peak = Math.max(peak, balance);
    const drawdown = peak > 0 ? (peak - balance) / peak : 0;
    maxDrawdown = Math.max(maxDrawdown, drawdown);
    equity.push(balance);
  }
  const first = bars1h[options.evaluationStartIndex];
  const last = bars1h.at(-1);
  const buyHoldReturnPct = first && last
    ? ((last.close / first.open) - 1) * 100
    : null;
  const tradeCount = trades.length;
  return {
    schemaVersion: '1.0',
    strategyVersion: STRATEGY_VERSION,
    market: { exchange: 'binance_futures', symbol },
    input: { sourceAsOfTime: options.dataAsOfTime, candleCounts, tradeEventCount },
    source: { exchange: 'binance_futures', tradeTape: tradeTapeSource },
    status: tradeCount === 0 ? 'no_trades' : tradeCount < options.minimumTradesForInterpretation ? 'insufficient_sample' : 'evaluated',
    evaluation: {
      method: 'chronological_holdout',
      warmupFraction: options.evaluationStartFraction,
      startIndex: options.evaluationStartIndex,
      startTime: first?.time ?? null,
      endTime: last?.closeTime ?? null,
      sourceAsOfTime: options.dataAsOfTime,
      bars: evaluationBars,
      timeframe: '1h',
    },
    signals: {
      buy: buySignals,
      sell: sellSignals,
      directional: buySignals + sellSignals,
      barsSkippedWhilePositionOpen,
      skippedAfterGap: gapSkipped,
      perEvaluationBar: evaluationBars ? (buySignals + sellSignals) / evaluationBars : 0,
    },
    trades: {
      count: tradeCount,
      wins: wins.length,
      losses: losses.length,
      breakeven,
      winRate: wins.length + losses.length ? wins.length / (wins.length + losses.length) : null,
      winRateWilson95: wilsonInterval(wins.length, losses.length),
      averageWinR: mean(winRs),
      averageLossR: mean(lossRs),
      expectancyNetR: expectancyR,
      expectancy95R: standardErrorR === null ? null : [expectancyR - Z_95 * standardErrorR, expectancyR + Z_95 * standardErrorR],
      profitFactor: grossLosses > 0 ? grossWins / grossLosses : (grossWins > 0 ? null : 0),
      profitFactorStatus: grossLosses === 0 && grossWins > 0 ? 'no_losses_in_sample' : 'calculated',
      averageHoldingHours: mean(trades.map((trade) => trade.holdingHours)),
      averagePlannedRewardRisk: mean(trades.map((trade) => trade.plannedRewardRisk)),
      netReturnPct: (balance - 1) * 100,
      maxDrawdownPct: maxDrawdown * 100,
      equityCurve: equity,
      details: trades,
    },
    baselines: {
      holdReturnPct: 0,
      buyAndHoldReturnPct: buyHoldReturnPct,
      comparisonNote: 'Buy-and-hold is an unlevered price-only reference; it is not exposure-matched to the risk-sized strategy.'
    },
    assumptions: {
      entry: 'Next 1h candle open after a completed-bar signal; no same-close fills.',
      exit: 'Stop/target evaluated on hourly OHLC. If both are touched in one candle, stop is assumed first.',
      maximumHoldingBars: options.maximumHoldingBars,
      feeBpsPerSide: options.feeBpsPerSide,
      slippageBpsPerSide: options.slippageBpsPerSide,
      riskFractionPerTrade: options.riskFraction,
      compounding: 'Equity compounds by net R multiplied by fixed risk fraction per trade.',
      tradeTape: 'A historical Binance USD-M Futures aggTrades event tape is required; candle-derived synthetic events are not valid evidence. The latest symbol-matched event must be no more than 30 seconds old at each signal close and its price must align with the completed 1h candle.',
      excludedCosts: ['funding payments', 'liquidation and margin effects', 'exchange-specific fee tiers', 'spread/depth impact beyond configured slippage', 'taxes'],
      limitations: ['No parameter optimization is performed; the final chronological segment is a holdout, not proof of future performance.', 'OHLC data cannot reveal intrabar event ordering; stop-first is the conservative tie-break.', 'Survivorship bias remains unless the input includes delisted and historical contract-eligibility data.'],
    },
    interpretation: tradeCount < options.minimumTradesForInterpretation
      ? 'Insufficient completed trades for a meaningful performance interpretation. Do not infer profitability from this sample.'
      : 'Historical simulation only. Confidence intervals describe sample uncertainty and do not guarantee future results.',
  };
}

/**
 * Historical, chronological holdout simulation of the current Futures rules.
 * Inputs must be Binance USD-M Futures OHLC rows and a historical Binance Futures
 * aggTrades tape with explicit source/as-of metadata. It never fabricates a trade event.
 */
export function backtestFuturesStrategy({
  exchange,
  symbol,
  raw1h,
  raw4h,
  raw1d,
  tradeEvents,
  tradeTapeSource,
  allowSyntheticTestFixture = false,
  evaluationStartFraction = 0.7,
  maximumHoldingBars = 24,
  feeBpsPerSide = 5,
  slippageBpsPerSide = 2,
  riskFraction = 0.01,
  minimumTradesForInterpretation = 30,
  dataAsOfTime,
} = {}) {
  const empty = (status, reason) => ({ schemaVersion: '1.0', strategyVersion: STRATEGY_VERSION, status, reason, trades: { count: 0, details: [] } });
  if (exchange !== 'binance_futures') return empty('invalid_input', 'Only Binance USD-M Futures candle and trade data are supported.');
  if (!isValidFuturesSymbol(symbol)) return empty('invalid_input', 'A valid USDT perpetual contract symbol is required.');
  if (!Array.isArray(tradeEvents)) return empty('insufficient_data', 'A historical symbol-matched trade-event tape is required; candle-only data cannot reproduce the latest-trade freshness gate.');
  const syntheticTestTape = allowSyntheticTestFixture === true && tradeTapeSource === 'synthetic_test_fixture';
  if (tradeTapeSource !== 'binance_futures_aggTrades' && !syntheticTestTape) return empty('invalid_input', 'A Binance USD-M Futures historical aggTrades tape source is required; synthetic fixtures are test-only.');
  if (!Number.isSafeInteger(dataAsOfTime) || dataAsOfTime <= 0) return empty('invalid_input', 'A source as-of timestamp in integer milliseconds is required to exclude unfinished or future candles and trades.');
  if (!Number.isFinite(evaluationStartFraction) || evaluationStartFraction < 0.5 || evaluationStartFraction >= 0.95 ||
      !Number.isSafeInteger(maximumHoldingBars) || maximumHoldingBars < 1 || maximumHoldingBars > 168 ||
      !Number.isFinite(feeBpsPerSide) || feeBpsPerSide < 0 || feeBpsPerSide > 100 ||
      !Number.isFinite(slippageBpsPerSide) || slippageBpsPerSide < 0 || slippageBpsPerSide > 100 ||
      !Number.isFinite(riskFraction) || riskFraction <= 0 || riskFraction > 0.05 ||
      !Number.isSafeInteger(minimumTradesForInterpretation) || minimumTradesForInterpretation < 1) {
    return empty('invalid_input', 'Backtest assumptions are outside their permitted bounds.');
  }

  const bars1h = parseCompletedCandles(raw1h, dataAsOfTime, HOUR_MS);
  const bars4h = parseCompletedCandles(raw4h, dataAsOfTime, FOUR_HOURS_MS);
  const bars1d = parseCompletedCandles(raw1d, dataAsOfTime, DAY_MS);
  if (bars1h.some((bar) => bar.open <= 0 || bar.high <= 0 || bar.low <= 0 || bar.close <= 0) ||
      bars4h.some((bar) => bar.open <= 0 || bar.high <= 0 || bar.low <= 0 || bar.close <= 0) ||
      bars1d.some((bar) => bar.open <= 0 || bar.high <= 0 || bar.low <= 0 || bar.close <= 0)) {
    return empty('invalid_data', 'Candle prices must all be positive.');
  }
  if (bars1h.length < 100 || bars4h.length < 50 || bars1d.length < 50) {
    return empty('insufficient_data', 'Require at least 100 contiguous 1h, 50 contiguous 4h and 50 contiguous 1d completed candles.');
  }
  if (!Array.isArray(raw1h) || !Array.isArray(raw4h) || !Array.isArray(raw1d) ||
      raw1h.length !== bars1h.length || raw4h.length !== bars4h.length || raw1d.length !== bars1d.length) {
    return empty('invalid_data', 'One or more candle series contains malformed, gapped, duplicated, out-of-order, unfinished or future-dated rows.');
  }

  if (tradeEvents.length === 0) return empty('insufficient_data', 'The historical trade-event tape is empty; latest-trade freshness cannot be reproduced.');
  const events = [...tradeEvents].map((event) => ({
    exchange: event?.exchange,
    symbol: event?.symbol,
    price: Number(event?.price),
    time: Number(event?.time),
  })).sort((a, b) => a.time - b.time);
  if (events.some((event) => event.exchange !== 'binance_futures' || event.symbol !== symbol || !Number.isFinite(event.price) || event.price <= 0 || !Number.isSafeInteger(event.time) || event.time >= dataAsOfTime)) {
    return empty('invalid_data', 'Trade events must be Binance USD-M Futures events with positive prices, integer millisecond timestamps and the exact requested symbol only.');
  }

  const options = {
    evaluationStartFraction,
    evaluationStartIndex: Math.floor(bars1h.length * evaluationStartFraction),
    maximumHoldingBars,
    feeBpsPerSide,
    slippageBpsPerSide,
    riskFraction,
    minimumTradesForInterpretation,
    dataAsOfTime,
  };
  const evaluationBars = bars1h.length - options.evaluationStartIndex;
  const feeRate = feeBpsPerSide / 10_000;
  const slippageRate = slippageBpsPerSide / 10_000;
  const trades = [];
  let eventIndex = 0;
  let latestEvent = null;
  let pendingEntry = null;
  let position = null;
  let buySignals = 0;
  let sellSignals = 0;
  let barsSkippedWhilePositionOpen = 0;
  let gapSkipped = 0;

  const closePosition = (bar, rawExitPrice, reason, index) => {
    const direction = position.side === 'BUY' ? 1 : -1;
    const exitPrice = rawExitPrice * (1 - direction * slippageRate);
    const fees = (position.entryPrice + exitPrice) * feeRate;
    const netPnlPerUnit = direction * (exitPrice - position.entryPrice) - fees;
    const riskPerUnit = Math.abs(position.entryPrice - position.stop);
    const netR = riskPerUnit > 0 ? netPnlPerUnit / riskPerUnit : -1;
    trades.push({
      side: position.side,
      signalTime: position.signalTime,
      entryTime: position.entryTime,
      exitTime: bar.closeTime,
      entryPrice: position.entryPrice,
      exitPrice,
      stop: position.stop,
      target: position.target,
      exitReason: reason,
      holdingHours: index - position.entryIndex + 1,
      plannedRewardRisk: riskPerUnit > 0 ? Math.abs(position.target - position.entryPrice) / riskPerUnit : null,
      grossReturnPct: direction * (rawExitPrice - position.rawEntryPrice) / position.rawEntryPrice * 100,
      netReturnPct: netPnlPerUnit / position.entryPrice * 100,
      netR,
    });
    position = null;
  };

  for (let i = 0; i < bars1h.length; i += 1) {
    const bar = bars1h[i];
    const now = bar.closeTime + 1;
    while (eventIndex < events.length && events[eventIndex].time <= bar.closeTime) {
      latestEvent = events[eventIndex];
      eventIndex += 1;
    }

    if (pendingEntry) {
      const open = bar.open;
      const invalidated = pendingEntry.side === 'BUY'
        ? open <= pendingEntry.stop || open >= pendingEntry.target
        : open >= pendingEntry.stop || open <= pendingEntry.target;
      if (invalidated) {
        gapSkipped += 1;
      } else {
        const direction = pendingEntry.side === 'BUY' ? 1 : -1;
        position = {
          ...pendingEntry,
          rawEntryPrice: open,
          entryPrice: open * (1 + direction * slippageRate),
          entryTime: bar.time,
          entryIndex: i,
        };
      }
      pendingEntry = null;
    }

    if (position) {
      const long = position.side === 'BUY';
      const stopHit = long ? bar.low <= position.stop : bar.high >= position.stop;
      const targetHit = long ? bar.high >= position.target : bar.low <= position.target;
      if (stopHit && targetHit) {
        const stopFill = long ? (bar.open <= position.stop ? bar.open : position.stop)
          : (bar.open >= position.stop ? bar.open : position.stop);
        closePosition(bar, stopFill, 'stop_and_target_same_bar_stop_first', i);
      } else if (stopHit) {
        const stopFill = long ? (bar.open <= position.stop ? bar.open : position.stop)
          : (bar.open >= position.stop ? bar.open : position.stop);
        closePosition(bar, stopFill, 'stop', i);
      } else if (targetHit) {
        const targetFill = long ? (bar.open >= position.target ? bar.open : position.target)
          : (bar.open <= position.target ? bar.open : position.target);
        closePosition(bar, targetFill, 'target', i);
      } else if (i - position.entryIndex + 1 >= maximumHoldingBars) {
        closePosition(bar, bar.close, 'maximum_holding_period', i);
      }
    }

    if (i < options.evaluationStartIndex || i >= bars1h.length - 1) continue;
    if (position || pendingEntry) {
      barsSkippedWhilePositionOpen += 1;
      continue;
    }

    const eventIsFresh = latestEvent && now - latestEvent.time >= 0 && now - latestEvent.time <= 30_000;
    const trade = eventIsFresh ? [{ price: String(latestEvent.price), time: latestEvent.time }] : [];
    const research = buildFuturesResearch({
      ticker: { symbol, lastPrice: String(bar.close), priceChangePercent: '0', quoteVolume: '1' },
      raw1h: raw1h.slice(0, i + 1),
      raw4h: raw4h.filter((row) => Number(row[6]) < now),
      raw1d: raw1d.filter((row) => Number(row[6]) < now),
      funding: { lastFundingRate: '0' },
      trades: trade,
      tradeSymbol: latestEvent?.symbol || '',
      candleServerTime: now,
      tradeServerTime: now,
      tradeReceivedAt: latestEvent?.time ?? null,
    });
    if (!research) continue;
    if (research.signal === 'BUY') buySignals += 1;
    else if (research.signal === 'SELL') sellSignals += 1;
    if (research.signal === 'BUY' || research.signal === 'SELL') {
      pendingEntry = {
        side: research.signal,
        signalTime: bar.closeTime,
        stop: research.stop,
        target: research.target,
      };
    }
  }

  if (position) closePosition(bars1h.at(-1), bars1h.at(-1).close, 'end_of_data', bars1h.length - 1);

  return summarizeTrades(trades, evaluationBars, buySignals, sellSignals, barsSkippedWhilePositionOpen, gapSkipped, options, bars1h, symbol, { '1h': bars1h.length, '4h': bars4h.length, '1d': bars1d.length }, events.length, tradeTapeSource);
}
