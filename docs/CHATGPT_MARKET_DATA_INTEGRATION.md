# ChatGPT market-data integration contract

## Purpose

Provide ChatGPT with read-only, timestamped cryptocurrency context from the Global Market Coin API without loading 10,000 detailed profiles or conflating aggregated catalogue quotes with exchange-specific market data.

This is a design contract only. No MCP server or new API route is implemented/deployed by this document.

## Recommended integration shape

Expose a small read-only MCP server (or a versioned JSON API consumed by an approved connector) in front of the existing API service. It should call existing paginated catalogue and on-demand research routes. Do not make ChatGPT download a full 10,000-coin snapshot for every question.

Suggested tools:

| Tool | Arguments | Purpose |
|---|---|---|
| get_global_market_overview | limit (1–50), quoteCurrency | Compact market-cap/volume overview and source health. |
| search_global_coins | query, page (default 1), limit (max 50) | Paginated global catalogue search/browse. |
| get_coin_research | providerCoinId | On-demand research profile for one asset. |
| get_futures_snapshot | symbols (1–10) | Venue-specific USD-M Futures price, 24h stats, funding, latest trade and best bid/ask. |
| get_completed_candles | symbol, interval (1h/4h/1d), limit | Completed venue-specific OHLCV only. |
| get_market_data_health | optional provider/venue | Freshness, last-success time, partial/stale status, source errors and coverage. |

All tools must be read-only. No exchange account credentials, order endpoints, account balances, trading actions or private user data are required.

## Response envelope

Every response should include:

- schemaVersion
- generatedAt (UTC ISO-8601)
- requestId
- resultStatus: complete / partial / stale / unavailable
- source and sourceUrl
- venue (or null for an aggregated catalogue)
- assetId, symbol and quoteCurrency where applicable
- sourceEventTime and sourceSnapshotTime
- serverReceivedAt
- ageMs and freshnessThresholdMs
- isAggregated and isExchangeVerified
- missingFields and limitations
- data payload

Do not fabricate timestamps, prices, ranks, contract mappings or missing values. Keep the source and freshness metadata next to the data it qualifies. A CoinLore aggregated quote must never be represented as a Binance latest trade; a Futures contract symbol must never be inferred from a coin ticker without exact exchange metadata.

## Request and caching policy

- Global catalogue metadata: use existing paginated GET /api/v1/coins; cache according to provider permission and source update cadence. The current adapter uses a 24-hour in-process metadata cache.
- Selected-asset quotes: batch by provider and cache briefly (current adapter uses 60 seconds); include the provider timestamp and receipt time.
- Detailed asset profiles: fetch only on demand for the requested asset; never prefetch all 10,000 profiles.
- Futures live context: fetch only for explicitly requested/active symbols, use bounded concurrency, respect exchange rate limits and server-time validation, and retain source/receipt timestamps.
- Historical candles/trades: fetch only the requested symbol/time range and only where the relevant data licence permits the intended local or hosted use.
- Every cache must be bounded, have explicit TTL and stale fallback semantics, and isolate provider/venue keys. Do not persist or redistribute provider data unless the applicable licence allows it.

## Authentication and operational controls

- The MCP/JSON connector should be read-only and protected by a scoped connector credential or another approved access control.
- Keep credentials in server-side secret storage only; never embed them in browser JavaScript or commit them to Git.
- Add request budgets, per-tool rate limits, timeouts, bounded concurrency, Retry-After handling and structured errors.
- Never allow arbitrary URL fetches or arbitrary exchange symbols without strict validation.
- Expose data provenance and stale/partial status in every tool result.
- Log request IDs, tool name, source, status and latency without logging credentials or sensitive payloads.
- Include an explicit non-advice disclaimer and state that the tools provide research data, not trade instructions.

## Provider-rights gate

Do not implement a public feed or enable MCP access to provider data until written permission or a clearly applicable licence covers the exact use. Current unresolved issues:

- CoinLore API docs invite developer API use with attribution and ~1 request/second, while its separate Terms §4 prohibit automated bots/data mining/scraping and §6 restrict copying/redistribution without express written consent.
- CoinPaprika Free is personal-use only; Enterprise is required for customer-facing redistribution.
- CoinGecko Demo is a testing/exploration tier; current licensing is plan-dependent, redistribution requires custom rights, and AI/MCP integration does not override those rights.
- Binance Market Data Terms §4.1 permit personal non-production historical backtesting, but §4.3 prohibits hosting datasets or derivative real-time/historical feeds.
- DefiLlama Terms restrict copying/mirroring/republishing without permission.

Non-commercial intent alone does not establish permission to redistribute data to public users or an AI service. Obtain written clarification for the exact website + server-side cache + ChatGPT inference flow.

## Current state

- Existing API provides paginated CoinLore global catalogue/search, on-demand asset profiles, a manual Top 10,000 snapshot refresh/status route, and separate venue market-data routes.
- The Top 10,000 collector is process-local and five-minute cached, not a durable database or scheduled worker. It is not required for this design.
- No dedicated ChatGPT/MCP connector for this API is connected in the current conversation. A public URL fetch is not a guaranteed always-on integration.
- No MCP server, connector, new route, production deployment, paid resource or provider-data collection was created by this document.
