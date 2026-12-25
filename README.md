# New Research — Futures Market Intelligence

A responsive React + TypeScript dashboard for Binance USDⓈ-M perpetual Futures market research.

## Live dashboard
- The primary navigation workspace is labeled **Global Market Coin**; it combines global asset discovery with the separate Binance Futures market-research panels.
- Discovers eligible, trading USDT perpetual contracts from Binance Futures exchange metadata.
- Ranks all eligible contracts dynamically by live 24-hour Futures quote volume and displays the top ten.
- Shows separate Top 10 Gainers and Top 10 Losers, ranked by the full eligible universe's 24-hour Futures percentage change.
- Shows last price, 24-hour change, traded quote volume, current funding rate and a rule-based research signal.
- Refreshes market data every 60 seconds while the dashboard is open and retains the last successful snapshot if a later refresh fails.
- Includes a visible Research insights workspace with 1h/4h/1d trend, RSI, relative volume, ATR/price, funding, market breadth and rule-based observations.
- Includes a separate Hourly Analysis archive for Binance Spot 1-hour candle research. It is not the USDⓈ-M Futures signal engine; its durable GitHub publisher is currently manual-only until the API's exchange-server-time completed-candle verification is deployed and a live archive run passes.
- Includes a Data sources workspace with endpoint coverage, browser receipt time, data-quality limitations and explicit disclosure of providers not yet connected.
- Opens each contract in a separate research tab with an hourly Futures candlestick chart, RSI(14), EMA20, EMA50 and illustrative ATR references.

## Research data and provenance
The Market uses Binance USDⓈ-M Futures public REST data: exchange metadata, 24-hour tickers, premium-index/funding observations, exchange server time, one all-symbol best-bid/ask bookTicker snapshot, 1-hour/4-hour/1-day OHLCV candles and a latest same-symbol Futures trade per displayed contract. The bookTicker request is one call per refresh (Binance documents IP weight 5 when the symbol parameter is omitted); it provides best bid/ask and top-of-book quantities, not full order-book depth, and Binance states RPI orders are excluded. See the [official USD-M Futures book ticker documentation](https://developers.binance.com/docs/derivatives/usds-margined-futures/market-data/rest-api/Symbol-Order-Book-Ticker). The UI calculates spread in basis points and bid/ask top-of-book notional, and labels the book snapshot fresh only when its event time is non-future and no older than 60 seconds by Binance server time. Spread is context only and is not an unvalidated signal gate. Open-interest, basis and taker-flow are not connected yet. The browser records receipt time separately from Binance event time. Historical candles, ticker snapshots and funding observations are not themselves labelled as live-trade verified. The latest trade is verified separately against Binance server time before it can authorize a directional scenario.

CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant are not connected to this website yet. Their data must not be represented as active until licensing, free-tier limits, attribution, timestamps and failure behavior are implemented and tested. No external provider data is fabricated or silently substituted.

## Signal methodology
A directional scenario requires at least 50 contiguous, aligned, completed candles on each of 1h, 4h and 1d. Binance server time determines candle finality. A gap, duplicate, malformed row, wrong interval boundary or insufficient series is rejected rather than silently shortened.

- **Trend:** on each timeframe, BULLISH means the latest close is above EMA20 and EMA20 is above EMA50; BEARISH is the inverse; otherwise the trend is MIXED.
- **BUY:** 1h, 4h and 1d trends must all be BULLISH; 1h RSI(14) must be 50–70 inclusive; 4h and 1d RSI(14) must both exceed 50; and the latest 1h volume must be at least the average volume of the preceding 19 completed 1h candles.
- **SELL:** all three trends must be BEARISH; 1h RSI(14) must be 30–50 inclusive; 4h and 1d RSI(14) must both be below 50; and the same relative-volume confirmation is required.
- **Latest-trade gate:** the most recent trade must match the exact Futures symbol, have a positive finite price and an event time no more than 30 seconds old by Binance server time. Future-dated, stale, missing or mismatched trades force HOLD. The trade price must also be within max(3 × 1h ATR, 1% of the last completed 1h close); otherwise HOLD.
- **Risk references:** BUY stop/target are trade price −/+ 1.5×/3× 4h ATR; SELL stop/target are trade price +/− 1.5×/3× 4h ATR. Non-positive or directionally invalid levels force HOLD. These are illustrative research levels, not account-specific sizing.
- **HOLD:** insufficient 1h/4h/1d history, mixed/conflicting trends, low relative volume, missing/stale/future/mismatched trade, material trade-to-candle price gap, unavailable indicators, provider restriction/error or invalid risk levels.
- Funding rate is displayed as context and is not part of the directional rule or evidence score.
- **Indicator implementation:** EMA uses an initial simple average followed by the standard recursive EMA update. RSI(14) uses the simple average of the latest 14 gains/losses (not Wilder smoothing). ATR(14) uses the simple mean of the latest 14 true ranges (not Wilder smoothing).
- **Evidence score:** for BUY/SELL only, round and cap at 95: 60 + min(15, |RSI1h−50|/2) + min(10, |RSI4h−50|/3) + min(10, |RSI1d−50|/3). HOLD score is zero. This is a heuristic based only on RSI distance, not a probability, win rate or forecast.
- **Validation gap:** the current rule has not passed a walk-forward/out-of-sample backtest. No profitability or predictive-quality claim is made. Spread is displayed as context but is not a signal input; full order-book depth, open interest, basis and taker-flow are not connected, and low-liquidity/spread gating remains open pending out-of-sample validation.

Signals are research indicators, not investment advice, guaranteed outcomes, or exchange instructions. The dashboard uses public Binance USDⓈ-M perpetual Futures data. It does not read private account positions, balances or orders, and it never places trades. Public API rate limits, regional restrictions, outages and network access may interrupt updates.

## Run locally
```bash
npm install
npm run dev
```

## API and deployment
The FastAPI service is retained for future integrations; the live market dashboard currently calls Binance's public Futures REST endpoints directly from the browser. No API key is required. The frontend is deployed as a separate Render static site using the free static hosting tier; the existing Render API service remains untouched.

## Quality checks
Run `npm test` for source-level research UI contract checks and `npm run build` for TypeScript compilation and a production Vite build. GitHub Actions runs both checks on pull requests to the `website` branch; homepage smoke checks and the optional Binance reachability probe run only on pushes to `website`.


## Research audit trail

- [Comprehensive live website research audit (2026-12-25)](docs/audits/2026-12-25-live-website-research-audit.md)
- [Research data visibility audit (2026-12-25)](docs/audits/2026-12-25-research-data-visibility.md)

Audit reports distinguish repository/build verification from live market-data verification. A passing build does not prove Binance is reachable from every visitor's network.


## Candle finality and refresh safety

The dashboard reads Binance server time from `/fapi/v1/time` and excludes still-forming 1-hour, 4-hour and 1-day candles from indicator and signal calculations. Each series must be contiguous, interval-aligned and have Binance's expected inclusive close time. The profile displays the close time of the last completed candles and the latest Futures trade's event/receipt/freshness status. If there is not enough valid 1h/4h candle history, the market is omitted; missing 1d/trade evidence forces HOLD. Automatic and manual refreshes share an in-flight guard so a slow request cannot overlap the next scheduled refresh.


## Individual contract profiles

A profile URL loads its validated USDT perpetual symbol directly from Binance Futures rather than depending on the current top-ten ranking. Older links and contracts that move outside the top ten can still load when Binance returns sufficient valid completed 1h/4h candles. Invalid symbols, provider errors and insufficient history are shown explicitly.


## Load and capacity management

- [Load, capacity and provider budget audit (2026-12-25)](docs/audits/2026-12-25-load-capacity-provider-budget-audit.md)
- [Load balancing and capacity roadmap](docs/LOAD_BALANCING_CAPACITY_ROADMAP.md)

The audit separates the deployed browser-to-Binance request path from the separate FastAPI service. It records measured Render samples, provider budgets, missing telemetry and a staged no-cost optimization plan. Current capacity is not certified until controlled load tests and exact Render Billing usage are available.


## Published audit reports

The Audit reports workspace reads the static, versioned catalogue at `/reports/index.json` and links to the full dated Markdown audits stored in `docs/audits/`. Reports are reviewed and published through GitHub changes; the browser contains no GitHub write token. The catalogue is read-only and adds no paid storage or database.


**Provider availability note:** the latest GitHub-runner probe of Binance USDⓈ-M Futures returned HTTP 451. A passing build/homepage smoke test does not prove market-data access from the visitor's region. The dashboard surfaces region restrictions and must not attempt to bypass them.


## Production deployment verification

- [Production deployment verification audit (2026-12-25)](docs/audits/2026-12-25-production-deployment-audit.md)

The production branch's GitHub Actions smoke check validates both the deployed homepage and the published audit-report manifest. Binance provider availability is reported separately because a runner-side HTTP 451 does not establish end-user availability.


## Data license and attribution

The live dashboard uses public Binance USDⓈ-M Futures market data and displays derived research indicators. Binance's API Market Data Terms (version 1.0, updated 4 December 2026) state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use, and that redistributed derivative work must attribute Binance and retain the same license. Commercial use requires a separate written Binance data license. The same Terms also restrict hosting datasets or derivative real-time/historical data feeds. Because this is a publicly accessible website exposing live observations and derived research, permission for the exact USD-M Futures endpoints and public hosting scope is not confirmed. Non-commercial status and attribution alone do not establish permission; written clarification from Binance is required before public release. See the [Binance API Market Data Terms](https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf) and [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The site is not affiliated with or endorsed by Binance. The data license applies to the market data and derivative research, not automatically to the website's source code.

CoinLore is a separate provider and is not covered by Binance's license. Its API documentation describes attribution-based access, but its separate Terms of Service restrict copying/redistribution without express written consent. The project has not established public-display permission; CoinLore-backed search/profile data must not be publicly released until written permission is obtained or the provider is replaced. Non-commercial intent and visible attribution alone do not clear this restriction.


## Global Market Coin data architecture
- [Read-only ChatGPT market-data integration contract](docs/CHATGPT_MARKET_DATA_INTEGRATION.md) — proposed MCP/JSON tool surface, provenance envelope, cache policy and release gates; not yet implemented or connected.

- [Global market data, existing Top 10,000 collector and licensing decision](docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md)
- The existing API already supports paginated global asset discovery and an optional manual Top 10,000 snapshot refresh. The 10,000 snapshot is process-local, five-minute cached and not a durable background database. It is intentionally not started while provider redistribution rights remain unresolved.

## Historical strategy validation

- [Offline Futures backtest data contract and assumptions](docs/BACKTESTING.md)
- `src/backtest-engine.js` replays the existing evidence-gated signal rules on completed historical 1h/4h/1d candles and a symbol-matched historical trade-event tape.
- `node scripts/run-backtest.mjs <input.json> [output.json]` runs a local-only report. No data is downloaded or uploaded by this command.
- Entries are simulated at the next hourly open; ambiguous same-bar stop/target hits are stop-first; fees, slippage, risk sizing, holding period, holdout split, win/loss, expectancy, drawdown, profit factor and uncertainty are recorded.
- Synthetic fixtures test mechanics only. No empirical dataset is bundled, and no real performance or profitability result is available until a licensed, representative historical candle + trade-event dataset is supplied and audited.

## Website completion tracker

- [Website Completion Master Checklist](docs/WEBSITE_COMPLETION_CHECKLIST.md) — the authoritative step-by-step plan for global coin search, asset profiles, research signals, historical validation, mobile reliability and production release.
- The global search and profile API lives in the separate [crypto-live-data-network backend](https://github.com/subediujwal/crypto-live-data-network). The Market integration is implemented in draft PR #5 and has passing frontend CI, but is not deployed; API CORS is merged in backend source but the Render API still needs an authorized deployment.
