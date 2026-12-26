# New Research — Futures Market Intelligence

A responsive React + TypeScript dashboard for Binance USDⓈ-M perpetual Futures market research.

## Live dashboard
- Shows a separate TradingView-hosted Global Crypto Market Movers widget on the Home/Overview screen. It displays TradingView's own crypto-market movers and is not mixed into the Binance USDⓈ-M Futures signal calculations. Quote timing and exchange coverage depend on the underlying market-data feed.
- Discovers eligible, trading USDT perpetual contracts from Binance Futures exchange metadata.
- Ranks all eligible contracts dynamically by live 24-hour Futures quote volume and displays the top ten.
- Shows last price, 24-hour change, traded quote volume, current funding rate and a rule-based research signal.
- Refreshes market data every 60 seconds while the dashboard is open and retains the last successful snapshot if a later refresh fails.
- Includes a visible Research insights workspace with 1h/4h trend, RSI, relative volume, ATR/price, funding, market breadth and rule-based observations.
- Includes a Data sources workspace with endpoint coverage, browser receipt time, data-quality limitations and explicit disclosure of providers not yet connected.
- Opens each contract in a separate research tab with an hourly Futures candlestick chart, RSI(14), EMA20, EMA50 and illustrative ATR references.

## Research data and provenance
The Home screen also embeds TradingView's official Market Overview Web Component in crypto market-movers mode. This is a provider-hosted display: the frontend does not extract its quotes, mirror its feed, or use it in New Research signal calculations. TradingView keeps its own branding and attribution visible. Real-time/delayed/end-of-day availability varies by exchange feed; a TradingView widget does not grant rights to raw market-data redistribution.

The Futures signal engine continues to use Binance USDⓈ-M Futures public REST data only: exchange metadata, 24-hour tickers, premium-index/funding observations, and 1-hour/4-hour OHLCV candles. Research indicators are calculated locally from the returned candle sets. The displayed receipt time is when the browser received a successful snapshot, not an exchange event timestamp. Historical candles, ticker snapshots and funding observations are not labelled as latest-trade verified.

CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant are not connected to this website yet. Their data must not be represented as active until licensing, free-tier limits, attribution, timestamps and failure behavior are implemented and tested. No external provider data is fabricated or silently substituted.

## Signal methodology
- **BUY:** latest 1-hour close above EMA20, EMA20 above EMA50, 4-hour trend also bullish (close above EMA20 above EMA50), 1-hour RSI(14) between 50 and 70, 4-hour RSI above 50, and latest hourly volume at least equal to the average of the prior 19 hourly candles.
- **SELL:** inverse 1-hour and 4-hour EMA trends, 1-hour RSI(14) between 30 and 50, 4-hour RSI below 50, and the same volume confirmation.
- **HOLD:** all other conditions.
- Funding rate is displayed as market context but is not part of the signal score. Research profiles also show illustrative stop and target references at 1.5× and 3× hourly ATR; these are not account-specific trade sizes.
- The score is a heuristic strength score, not a probability or forecast.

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

The dashboard reads Binance server time from `/fapi/v1/time` and excludes still-forming 1-hour and 4-hour candles from indicator and signal calculations. The profile displays the close time of the last completed candles. If there is not enough completed candle history, that market is omitted rather than assigned a speculative signal. Automatic and manual refreshes share an in-flight guard so a slow request cannot overlap the next scheduled refresh.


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

The live dashboard prefers public Binance USDⓈ-M Futures market data and displays derived research indicators. When Binance returns HTTP 403/451 or a browser network failure, it may use public Bybit V5 USDT linear-perpetual market data as a separately labelled fallback. A single snapshot never mixes Binance and Bybit prices, funding or candles; the active venue is shown in the profile and Data Sources view. Binance's API Market Data Terms (version 1.0, updated 4 December 2026) state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use, and that redistributed derivative work must attribute Binance and retain the same license. Commercial use requires a separate written Binance data license. If this website is monetized or used commercially, the Binance data source must be disabled until an appropriate written license is obtained. See the [Binance API Market Data Terms](https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf) and [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The site is not affiliated with or endorsed by Binance. The data license applies to the market data and derivative research, not automatically to the website's source code.


## Production resilience

The dashboard hardening candidate applies 15-second timeouts to public market-data requests, distinguishes region restrictions, rate limits and transient HTTP failures, and rejects incomplete quote/funding fields instead of substituting zero. It is under review in PR #8 and is not live until approved and deployed.


## Alternate public market-data source

The browser dashboard prefers public Binance USDⓈ-M Futures. If Binance returns an explicit HTTP 403/451 restriction or a network-level fetch failure, it attempts Bybit V5 public linear-perpetual endpoints for instruments, tickers and 1h/4h klines. This is a provider fallback, not a proxy or regional-restriction bypass. The selected venue is retained on each research record; Binance and Bybit observations are never combined in one snapshot. Bybit responses are normalized only for shared indicator calculations, with candle finality checked against the provider response timestamp. A fallback is not considered production-verified until the deployed browser can retrieve Bybit candles successfully from the intended user networks.
