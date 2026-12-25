# Global Market Coin data architecture

## Goal

The Global Market Coin workspace is intended to discover a broad universe of crypto assets and expose timestamped, source-aware data for research. The website is non-commercial. Non-commercial intent does not by itself grant rights to copy, host, or redistribute a provider's data.

## What already exists

The separate API repository, subediujwal/crypto-live-data-network, already implements these routes:

- GET /api/v1/coins?page=1&limit=50 — paginated CoinLore global asset catalogue with optional text search. The lightweight asset list is cached for 24 hours; quotes for a selected page are batched and cached for 60 seconds. Search returns up to 20 matches and explicitly marks the result as limited.
- GET /api/v1/coin-research/{coin_id} — on-demand provider research for one numeric CoinLore asset ID.
- GET /api/v1/coins/top-market-cap-10000 — returns a complete cached Top 10,000 snapshot only; it does not start collection from a GET request.
- GET /api/v1/coins/top-market-cap-10000/status — read-only refresh status.
- POST /api/v1/coins/top-market-cap-10000/refresh — explicitly starts one background refresh.

The Top 10,000 collector already exists in the CoinLore adapter. It fetches 100 pages of 100 assets sequentially, observes roughly one request per second, validates ranks/IDs and provider timestamps, and uses a process-local cache with a five-minute TTL. A daemon thread performs the refresh; it is not a durable worker or persistent database. During refresh it may expose a partial progress snapshot, but the complete endpoint returns a full snapshot only after validation.

The API also has a CoinPaprika Top 100 route with a CoinLore fallback. These are aggregated provider observations, not exchange-specific trades and not live-verified.

## Why we are not starting a 10,000-coin worker now

1. A full refresh takes roughly 100 seconds at the adapter's request pacing. Repeating that every few minutes would add upstream traffic and CPU work without improving the quality of every coin's detailed research.
2. The cache is process-local and expires after five minutes. A Render restart or instance replacement loses it. The current API is a single Free web-service instance with auto-deploy disabled; there is no durable store or scheduled worker in the active architecture.
3. The CoinLore directory/profile public-redistribution rights remain unresolved under its separate Terms of Service. CoinPaprika Free is personal-use only and does not clear customer-facing redistribution. Binance Market Data Terms also restrict hosting datasets and derivative live/historical feeds. Written permission or a legally suitable replacement is required before making a public ChatGPT-facing data feed.
4. A directory of 10,000 metadata records is not the same as 10,000 continuously live, exchange-verified price streams. The paginated directory plus on-demand profiles already supports broad discovery. Detailed market data should be fetched only for selected/actively researched assets.

## Provider coverage and licensing review (checked 2026-12-25)

| Provider | Useful coverage / free tier | Rights and engineering decision |
|---|---|---|
| CoinLore | API v2 documents 15,000+ assets, 100 IDs per quote request, 100 rows per catalogue page, no monthly quota and roughly one request/second fair-use guidance. | The API docs say personal and commercial projects may use it with attribution and advise about one request/second, but the separate [Terms of Use](https://dev.coinlore.com/terms-of-use) §4 prohibit automated bots, data mining and scraping, while §6 prohibits copying, redistribution or commercial use without express written consent. Treat this as a material terms conflict for both automated refresh and public redistribution; request written clarification before continuing automated collection or public website/API/ChatGPT exposure. |
| CoinPaprika | Free keyless plan: 20,000 calls/month per IP, up to 2,000 assets and refreshes within about 10 minutes. | [Licensing page](https://coinpaprika.com/api/licensing) says Free is personal use; Enterprise is the only plan that allows redistribution/customer-facing sharing. Not a lawful 10,000-asset public-feed substitute without a negotiated licence. |
| CoinGecko | Demo: 10,000 calls/month, 100 calls/minute, freshness from 60 seconds; API supports market and on-chain data and official AI/MCP integrations. | [License guidance](https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses) says AI integrations do not change the required license; redistribution needs custom rights and the Demo plan does not grant commercial rights. No public dataset or model training is allowed under current licenses. A private personal assistant use may be different, but obtain written clarification before exposing a public feed. |
| Binance public market data | Venue-native Spot/Futures trades, candles and market data; useful for local historical analysis and exchange-specific verification. | [API Market Data Terms](https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf) updated 2026-12-04. §4.1 expressly permits personal non-production historical backtesting; §4.3 prohibits hosting datasets or derivative real-time/historical feeds. This supports a local-only backtest, not a public hosted feed. |
| DefiLlama | TVL, protocol and DeFi analytics; not a replacement for a broad centralized-asset market directory. | [Terms](https://defillama.com/terms) grant limited personal non-commercial use but prohibit copying, mirroring or republishing data without permission. Do not mirror it into the public API without written rights. |

No reviewed free tier currently clears all of the following simultaneously: broad global asset coverage, public customer-facing/ChatGPT redistribution, durable server-side caching, and a no-cost licence. This is why the project keeps the provider adapters separate and does not start a 10,000-asset public collector.

## Recommended design after provider rights are cleared

- Keep global catalogue discovery paginated; do not preload 10,000 detailed profiles into the browser.
- Maintain stable asset identity separately from venue-native market symbols. Never infer a tradable contract from a coin ticker alone.
- Keep aggregated catalogue quotes distinct from exchange-specific spot and USD-M Futures prices, trades, candles, funding and order-book observations.
- If a 10,000-asset snapshot is still needed, persist a metadata-only snapshot to an explicitly approved durable store, version it, retain source timestamp/receipt timestamp/provider rank and completeness status, and refresh at a modest cadence. Do not turn it into a 10,000-asset per-second stream.
- Cache live quote data selectively for active assets, with bounded concurrency, per-provider rate gates, Retry-After handling and explicit stale/partial/unavailable states.
- Expose a compact JSON market-context endpoint with schema version, source, venue, symbol, quote currency, event time, receipt time, freshness, coverage and missing-data flags. Add a dedicated ChatGPT/MCP connector only after licensing, authentication and deployment approvals are complete.

## ChatGPT access status

The API has HTTP JSON routes, but this project does not currently have a dedicated connected ChatGPT plugin/MCP connector for this API. A public URL may be manually fetched when reachable, but the website/API must not be described as an always-connected live data source for ChatGPT until an explicit integration is implemented and verified.

## Current deployment and release gates

- Render static website: new-research-market-dashboard, built from the website branch; the Global Market Coin feature branch remains in draft PR #5 and has not been merged.
- Render API: crypto-live-data-network-api, Free plan, one instance, auto-deploy disabled. Latest observed live deployment is commit b59541ace443f72e92504773c18f96427c7bc421.
- No Top 10,000 refresh was started in this work session. No provider data was downloaded, copied into the repository, or uploaded.
- Do not manually deploy the API, merge the website PR, start the collector, create storage/workers, or activate scheduled refreshes without the relevant release/data-rights approvals. No paid resources are authorized.
