# Futures strategy backtesting

This is an offline, read-only historical simulation harness for the current `futures-evidence-v1` rules. It does not place orders, fetch market data, optimize parameters, or claim profitability.

## Required input

Create a local JSON file (do not commit private or provider-restricted datasets) with:

```json
{
  "exchange": "binance_futures",
  "tradeTapeSource": "binance_futures_aggTrades",
  "symbol": "BTCUSDT",
  "dataAsOfTime": 1790000000000,
  "raw1h": [],
  "raw4h": [],
  "raw1d": [],
  "tradeEvents": [
    {"exchange": "binance_futures", "symbol": "BTCUSDT", "price": 90000.0, "time": 1789999999000}
  ]
}
```

- `exchange` must be `binance_futures` and `tradeTapeSource` must be `binance_futures_aggTrades`; other venues or candle-derived trade events are rejected. Every trade event must carry the same exchange and exact symbol. The local CLI refuses synthetic test fixtures.
- `raw1h`, `raw4h`, and `raw1d` are Binance USD-M Futures kline rows: `[openTime, open, high, low, close, volume, closeTime]`; times are integer Unix milliseconds.
- Each timeframe must be contiguous, correctly aligned, have valid OHLC ranges, and contain only completed candles. The input must include at least 100 hourly, 50 four-hour and 50 daily bars.
- `dataAsOfTime` is the integer-millisecond timestamp of the source snapshot. It must be later than every supplied candle close and trade event. Forming/future candles are rejected.
- `tradeEvents` must contain historical, symbol-matched trades with positive prices and integer millisecond event times. The latest trade at each hourly signal close must be no more than 30 seconds old and its price must align with the completed hourly close. Candle-only data cannot reproduce this gate; the harness never invents a trade event.

## Run

```bash
node scripts/run-backtest.mjs ./private-btc-history.json ./private-btc-backtest-report.json
```

No market data is downloaded. The input and output paths are local and should be kept private unless the source license permits sharing.

## Methodology and assumptions

- The first 70% of the hourly history is chronological warmup; the final 30% is the holdout evaluation period. No parameters are fitted on the holdout.
- Signals use the same tested `buildFuturesResearch` rules and completed 1h/4h/1d bars. Entries occur at the next hourly open, never at the signal candle close.
- Stops/targets are fixed from the signal close's 4h ATR references. If both stop and target fall inside one hourly candle, stop is assumed first. Gaps that invalidate the entry before the next open are skipped.
- Default illustrative costs are 5 bps fee and 2 bps slippage per side; override them only with documented account/venue assumptions. Risk sizing defaults to 1% of equity per trade and is capped at 5%.
- Positions are not overlapped. The default maximum holding period is 24 hourly bars.
- Funding payments, liquidation/margin effects, exchange fee tiers, market impact beyond configured slippage, taxes and historical contract delistings are not modeled. Buy-and-hold is an unlevered price-only reference and is not exposure-matched to the risk-sized strategy.
- A sample under 30 completed trades is explicitly marked `insufficient_sample`. Win-rate Wilson intervals and an approximate expectancy interval describe sample uncertainty; they do not establish future performance.

## Interpretation

The test suite uses synthetic fixtures only to test simulation mechanics. Those fixtures are not market observations and must never be presented as strategy performance. No real historical dataset is currently bundled, so no empirical performance report or profitability conclusion is available yet.
