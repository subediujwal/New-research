export function isValidFuturesSymbol(symbol) {
  return typeof symbol === 'string' && /^[A-Z0-9]{1,20}USDT$/.test(symbol);
}

export function parseCompletedCandles(raw, serverTime, intervalMs) {
  if (!Array.isArray(raw) || !Number.isFinite(serverTime) ||
      !Number.isSafeInteger(intervalMs) || intervalMs <= 0) return [];
  const completed = [];
  let previousOpenTime = null;
  for (const row of raw) {
    if (!Array.isArray(row) || row.length < 7) return [];
    const values = row.slice(0, 7).map(Number);
    if (!values.every(Number.isFinite)) return [];
    const [openTime, open, high, low, close, volume, closeTime] = values;
    if (openTime < 0 || closeTime !== openTime + intervalMs - 1 ||
        openTime % intervalMs !== 0 ||
        high < low || high < open || high < close ||
        low > open || low > close || volume < 0 ||
        (previousOpenTime !== null && openTime - previousOpenTime !== intervalMs)) return [];
    previousOpenTime = openTime;
    if (closeTime < serverTime) {
      completed.push({
        time: openTime, open, high, low, close, volume, closeTime,
      });
    }
  }
  return completed;
}

function ema(values, period) {
  if (values.length < period) return NaN;
  const multiplier = 2 / (period + 1);
  let value = values.slice(0, period).reduce((sum, item) => sum + item, 0) / period;
  for (const item of values.slice(period)) value = (item - value) * multiplier + value;
  return value;
}

function rsi(values, period = 14) {
  if (values.length <= period) return NaN;
  const changes = values.slice(1).map((value, index) => value - values[index]);
  const window = changes.slice(-period);
  const gains = window.reduce((sum, change) => sum + Math.max(0, change), 0) / period;
  const losses = window.reduce((sum, change) => sum + Math.max(0, -change), 0) / period;
  if (losses === 0) return gains === 0 ? 50 : 100;
  return 100 - 100 / (1 + gains / losses);
}

function atr(bars, period = 14) {
  if (bars.length <= period) return NaN;
  const ranges = bars.slice(1).map((bar, index) => Math.max(
    bar.high - bar.low,
    Math.abs(bar.high - bars[index].close),
    Math.abs(bar.low - bars[index].close),
  ));
  const window = ranges.slice(-period);
  return window.reduce((sum, value) => sum + value, 0) / period;
}

function trend(bars) {
  if (bars.length < 50) return 'UNAVAILABLE';
  const closes = bars.map(bar => bar.close);
  const latest = closes.at(-1);
  const fast = ema(closes, 20);
  const slow = ema(closes, 50);
  if (![latest, fast, slow].every(Number.isFinite)) return 'UNAVAILABLE';
  if (latest > fast && fast > slow) return 'BULLISH';
  if (latest < fast && fast < slow) return 'BEARISH';
  return 'MIXED';
}

function latestTrade(trades) {
  if (!Array.isArray(trades) || !trades.length) return null;
  return trades.reduce((latest, trade) => {
    const currentTime = Number(trade?.time);
    const latestTime = Number(latest?.time);
    return Number.isFinite(currentTime) && (!Number.isFinite(latestTime) || currentTime > latestTime) ? trade : latest;
  }, null);
}

export function buildFuturesResearch({
  ticker,
  raw1h,
  raw4h,
  raw1d,
  funding,
  trades,
  tradeSymbol,
  candleServerTime,
  tradeServerTime,
  tradeReceivedAt,
  tradeError = '',
  dailyError = '',
  bookTicker = null,
  bookServerTime,
  bookReceivedAt,
  bookError = '',
  maxTradeAgeMs = 30_000,
}) {
  if (!ticker || !isValidFuturesSymbol(ticker.symbol)) return null;
  const bars = parseCompletedCandles(raw1h, candleServerTime, 3_600_000);
  const bars4h = parseCompletedCandles(raw4h, candleServerTime, 14_400_000);
  const bars1d = parseCompletedCandles(raw1d, candleServerTime, 86_400_000);
  if (bars.length < 50 || bars4h.length < 50) return null;

  const closes = bars.map(bar => bar.close);
  const closes4h = bars4h.map(bar => bar.close);
  const closes1d = bars1d.map(bar => bar.close);
  const ema20 = ema(closes, 20);
  const ema50 = ema(closes, 50);
  const rsi1h = rsi(closes);
  const rsi4h = rsi(closes4h);
  const rsi1d = bars1d.length >= 50 ? rsi(closes1d) : NaN;
  const trend1h = trend(bars);
  const trend4h = trend(bars4h);
  const trend1d = trend(bars1d);
  const atr1h = atr(bars);
  const atr4h = atr(bars4h);
  const last = bars.at(-1);
  const previousVolumes = bars.slice(-20, -1).map(bar => bar.volume);
  const averageVolume = previousVolumes.length
    ? previousVolumes.reduce((sum, value) => sum + value, 0) / previousVolumes.length
    : 0;
  const relativeVolume = averageVolume > 0 ? last.volume / averageVolume : 0;

  const trade = latestTrade(trades);
  const bidPrice = Number(bookTicker?.bidPrice);
  const askPrice = Number(bookTicker?.askPrice);
  const bidQty = Number(bookTicker?.bidQty);
  const askQty = Number(bookTicker?.askQty);
  const bookTime = Number(bookTicker?.time);
  const bookNow = Number(bookServerTime);
  const bookSymbolMatches = bookTicker?.symbol === ticker.symbol;
  const bookFieldsValid = bookSymbolMatches &&
    Number.isFinite(bidPrice) && bidPrice > 0 &&
    Number.isFinite(askPrice) && askPrice >= bidPrice &&
    Number.isFinite(bidQty) && bidQty >= 0 &&
    Number.isFinite(askQty) && askQty >= 0;
  const midPrice = bookFieldsValid ? (bidPrice + askPrice) / 2 : NaN;
  const spreadBps = bookFieldsValid && midPrice > 0
    ? ((askPrice - bidPrice) / midPrice) * 10_000
    : null;
  const bookAgeMs = Number.isFinite(bookNow) && Number.isFinite(bookTime)
    ? bookNow - bookTime
    : null;
  const bookFresh = bookFieldsValid && Number.isFinite(bookAgeMs) &&
    bookAgeMs >= 0 && bookAgeMs <= 60_000;
  const bookStatus = !bookFieldsValid
    ? (bookError || 'Best bid/ask snapshot is missing, mismatched or invalid.')
    : !bookFresh
      ? 'Best bid/ask snapshot is stale or has no verifiable exchange timestamp.'
      : '';
  const bidNotionalUsd = bookFieldsValid ? bidPrice * bidQty : null;
  const askNotionalUsd = bookFieldsValid ? askPrice * askQty : null;
  const tradePrice = Number(trade?.price);
  const tradeTime = Number(trade?.time);
  const exchangeNow = Number(tradeServerTime);
  const tradeAgeMs = Number.isFinite(exchangeNow) && Number.isFinite(tradeTime)
    ? exchangeNow - tradeTime
    : null;
  const tradeVerified = !tradeError &&
    tradeSymbol === ticker.symbol &&
    Number.isFinite(tradePrice) && tradePrice > 0 &&
    Number.isFinite(tradeTime) &&
    Number.isFinite(exchangeNow) &&
    tradeAgeMs >= 0 && tradeAgeMs <= maxTradeAgeMs;
  const tradePriceAligned = tradeVerified && Number.isFinite(atr1h) &&
    Math.abs(tradePrice - bars.at(-1).close) <= Math.max(3 * atr1h, bars.at(-1).close * 0.01);
  const tickerPrice = Number(ticker.lastPrice);
  const price = tradeVerified ? tradePrice : tickerPrice;
  if (!Number.isFinite(price) || price <= 0) return null;

  const trendsAligned = trend1h === trend4h && trend4h === trend1d &&
    (trend1d === 'BULLISH' || trend1d === 'BEARISH');
  const volumeConfirmed = Number.isFinite(relativeVolume) && relativeVolume >= 1;
  const validIndicators = [rsi1h, rsi4h, rsi1d, atr1h, atr4h].every(Number.isFinite) && atr1h > 0 && atr4h > 0;
  const reasons = [];
  if (!tradeVerified) reasons.push(tradeError || 'Latest Futures trade is missing, stale, future-dated or unverified.');
  else if (!tradePriceAligned) reasons.push('Latest trade price differs materially from the last completed 1h close; wait for the next candle.');
  if (dailyError) reasons.push(dailyError);
  if (bars1d.length < 50) reasons.push('Insufficient completed 1d history; 50 valid candles are required.');
  if (!trendsAligned) reasons.push('1h, 4h and 1d trends are not aligned.');
  if (!volumeConfirmed) reasons.push('Relative 1h volume is below 1.0x.');
  if (!validIndicators) reasons.push('One or more required indicators are unavailable.');

  let signal = 'HOLD';
  const bullish = tradeVerified && tradePriceAligned && trendsAligned && trend1d === 'BULLISH' &&
    volumeConfirmed && validIndicators &&
    rsi1h >= 50 && rsi1h <= 70 && rsi4h > 50 && rsi1d > 50;
  const bearish = tradeVerified && tradePriceAligned && trendsAligned && trend1d === 'BEARISH' &&
    volumeConfirmed && validIndicators &&
    rsi1h >= 30 && rsi1h <= 50 && rsi4h < 50 && rsi1d < 50;
  if (bullish) signal = 'BUY';
  else if (bearish) signal = 'SELL';
  else if (tradeVerified && tradePriceAligned && trendsAligned && volumeConfirmed && validIndicators) {
    reasons.push('Momentum confirmation does not meet the configured RSI conditions.');
  }

  let stop = 0;
  let target = 0;
  if (signal === 'BUY') {
    stop = price - 1.5 * atr4h;
    target = price + 3 * atr4h;
  } else if (signal === 'SELL') {
    stop = price + 1.5 * atr4h;
    target = price - 3 * atr4h;
  }
  if (signal !== 'HOLD' && (!Number.isFinite(stop) || !Number.isFinite(target) || stop <= 0 || target <= 0 ||
    (signal === 'BUY' && !(stop < price && target > price)) ||
    (signal === 'SELL' && !(stop > price && target < price)))) {
    signal = 'HOLD';
    stop = 0;
    target = 0;
    reasons.push('Risk levels are invalid for the verified trade price.');
  }

  const score = signal === 'HOLD' ? 0 : Math.min(95, Math.round(
    60 + Math.min(15, Math.abs(rsi1h - 50) / 2) +
    Math.min(10, Math.abs(rsi4h - 50) / 3) +
    Math.min(10, Math.abs(rsi1d - 50) / 3),
  ));

  return {
    symbol: ticker.symbol,
    base: ticker.symbol.replace(/USDT$/, ''),
    price,
    change: Number(ticker.priceChangePercent),
    volume: Number(ticker.quoteVolume),
    funding: Number(funding?.lastFundingRate || 0),
    signal,
    score,
    trend1h,
    trend4h,
    trend1d,
    rsi: rsi1h,
    rsi4h,
    rsi1d: Number.isFinite(rsi1d) ? rsi1d : null,
    ema20,
    ema50,
    atr: atr4h,
    relativeVolume,
    stop,
    target,
    bars,
    bars4h,
    bars1d,
    latest4hCloseTime: bars4h.at(-1).closeTime,
    latest1dCloseTime: bars1d.at(-1)?.closeTime ?? null,
    tradeVerified,
    tradePriceAligned,
    tradeAgeMs,
    tradeTime: Number.isFinite(tradeTime) ? tradeTime : null,
    tradeReceivedAt: Number.isFinite(Number(tradeReceivedAt)) ? Number(tradeReceivedAt) : null,
    tradeError: tradeError || null,
    bidPrice: bookFieldsValid ? bidPrice : null,
    askPrice: bookFieldsValid ? askPrice : null,
    bidQty: bookFieldsValid ? bidQty : null,
    askQty: bookFieldsValid ? askQty : null,
    spreadBps,
    bidNotionalUsd,
    askNotionalUsd,
    bookTime: Number.isFinite(bookTime) ? bookTime : null,
    bookReceivedAt: Number.isFinite(Number(bookReceivedAt)) ? Number(bookReceivedAt) : null,
    bookAgeMs,
    bookFresh,
    bookError: bookStatus || null,
    signalReasons: signal === 'HOLD' ? reasons : [],
  };
}

export function rankMarketMovers(tickers, allowedSymbols, limit = 10) {
  if (!Array.isArray(tickers) || !(allowedSymbols instanceof Set)) {
    return { gainers: [], losers: [] };
  }
  const safeLimit = Number.isSafeInteger(limit) && limit > 0 ? Math.min(limit, 50) : 10;
  const seen = new Set();
  const rows = [];
  for (const ticker of tickers) {
    if (!ticker || typeof ticker !== 'object' || typeof ticker.symbol !== 'string') continue;
    const symbol = ticker.symbol.trim().toUpperCase();
    if (!allowedSymbols.has(symbol) || seen.has(symbol) || !symbol.endsWith('USDT')) continue;
    const numeric = (value) => value === null || value === undefined || typeof value === 'boolean' || String(value).trim() === '' ? NaN : Number(value);
    const price = numeric(ticker.lastPrice);
    const change = numeric(ticker.priceChangePercent);
    const quoteVolume = numeric(ticker.quoteVolume);
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(change) ||
        !Number.isFinite(quoteVolume) || quoteVolume < 0) continue;
    seen.add(symbol);
    rows.push({ symbol, base: symbol.slice(0, -4), price, change, quoteVolume });
  }
  const tieBreak = (a, b) => b.quoteVolume - a.quoteVolume || a.symbol.localeCompare(b.symbol);
  const gainers = rows.filter((row) => row.change > 0)
    .sort((a, b) => b.change - a.change || tieBreak(a, b)).slice(0, safeLimit);
  const losers = rows.filter((row) => row.change < 0)
    .sort((a, b) => a.change - b.change || tieBreak(a, b)).slice(0, safeLimit);
  return { gainers, losers };
}
