export function isValidFuturesSymbol(symbol) {
  return typeof symbol === 'string' && /^[A-Z0-9]{1,20}USDT$/.test(symbol);
}

export function parseCompletedCandles(raw, serverTime) {
  if (!Array.isArray(raw) || !Number.isFinite(serverTime)) return [];
  return raw
    .filter((row) => {
      if (!Array.isArray(row) || row.length < 7) return false;
      const values = row.slice(0, 7).map(Number);
      if (!values.every(Number.isFinite)) return false;
      const [openTime, open, high, low, close, volume, closeTime] = values;
      return closeTime > openTime && closeTime < serverTime &&
        high >= low && high >= open && high >= close &&
        low <= open && low <= close && volume >= 0;
    })
    .map((row) => ({
      time: Number(row[0]),
      open: Number(row[1]),
      high: Number(row[2]),
      low: Number(row[3]),
      close: Number(row[4]),
      volume: Number(row[5]),
      closeTime: Number(row[6]),
    }));
}


/** Normalize Bybit V5 newest-first linear candles for the shared validator. */
export function normalizeBybitCandles(raw, intervalMs) {
  if (!Array.isArray(raw) || !Number.isFinite(intervalMs) || intervalMs <= 0) return [];
  return raw.filter(row => Array.isArray(row) && row.length >= 6).map(row => {
    const start = Number(row[0]);
    const open = Number(row[1]), high = Number(row[2]), low = Number(row[3]);
    const close = Number(row[4]), volume = Number(row[5]);
    return [start, open, high, low, close, volume, start + intervalMs - 1];
  }).filter(row => row.every(Number.isFinite)).sort((a, b) => a[0] - b[0]);
}

/** Normalize Bybit ticker fields without losing their venue-specific units. */
export function normalizeBybitTicker(ticker) {
  if (!ticker || typeof ticker !== 'object') return null;
  const normalized = {
    symbol: String(ticker.symbol || ''),
    lastPrice: Number(ticker.lastPrice),
    priceChangePercent: Number(ticker.price24hPcnt) * 100,
    quoteVolume: Number(ticker.turnover24h),
    fundingRate: Number(ticker.fundingRate),
  };
  if (!normalized.symbol || !Number.isFinite(normalized.lastPrice) ||
      !Number.isFinite(normalized.priceChangePercent) ||
      !Number.isFinite(normalized.quoteVolume) ||
      !Number.isFinite(normalized.fundingRate)) return null;
  return normalized;
}
