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

// Returns why a completed-candle series cannot support a current signal, or ''.
export function candleSeriesProblem(bars, intervalMs, serverTime) {
  if (!bars.length) return 'empty';
  for (let i = 1; i < bars.length; i += 1) {
    if (bars[i].time - bars[i - 1].time !== intervalMs) return 'gap';
  }
  // The newest completed candle closed less than one interval ago (plus 60s grace).
  return serverTime - bars[bars.length - 1].closeTime > intervalMs + 60_000 ? 'stale' : '';
}

// How long to stop calling the provider after a refusal. 0 means no pause.
export function cooldownMs(status, retryAfter) {
  if (![403, 418, 429, 451].includes(status)) return 0;
  const seconds = Number(retryAfter);
  if (retryAfter && Number.isFinite(seconds) && seconds > 0) return seconds * 1000;
  return status === 429 ? 60_000 : status === 418 ? 120_000 : 300_000;
}

export function formatPrice(n) {
  if (n >= 1000) return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (n >= 1) return n.toFixed(3);
  return n.toLocaleString('en-US', { maximumSignificantDigits: 6 });
}

export function isSnapshotStale(receivedAt, now, lastAttemptFailed) {
  return receivedAt > 0 && (lastAttemptFailed || now - receivedAt > 150_000);
}
