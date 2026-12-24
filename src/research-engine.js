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
