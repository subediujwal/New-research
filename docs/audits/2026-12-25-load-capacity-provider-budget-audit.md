# Load, Capacity and Provider Budget Audit — 2026-12-25

## Executive summary

The deployed New Research website is a Render static site whose browser calls Binance USDⓈ-M Futures directly. A separate Render Free FastAPI service exists, but the static dashboard does not call it. These are distinct traffic and rate-limit paths.

Available Render samples show low API memory and CPU use, but are too sparse to estimate concurrent-user capacity or peak headroom. HTTP request metrics and request-log queries returned no data. Exact monthly bandwidth and Free instance-hour usage were not exposed by the connected tools. This report separates measured facts, derived estimates and unknowns; it does not invent a capacity number.

No production code, Render settings, secrets, paid resources or deployments were changed during this audit.

## 1. System topology

### Public dashboard
- Repository: `subediujwal/New-research`; production branch: `website`.
- Render static service: `new-research-market-dashboard`, ID `srv-dcmlnjjrjlhs73cb4870`.
- URL: `https://new-research-market-dashboard.onrender.com`.
- Auto-deploy: enabled for commits to `website`.
- Latest observed production deploy: `6c5b9a6ea078222364de2eab1d83816f6f79ce21`.
- The React/Vite browser calls Binance directly. The separate API is not in this request path.

### Separate API service
- Repository: `subediujwal/crypto-live-data-network`.
- Render service: `crypto-live-data-network-api`, ID `srv-dcme15bl550s738dak50`.
- Free plan, one instance, 512 MiB memory limit; Render metrics reported a 0.15 CPU-unit limit.
- Region Singapore; auto-deploy disabled; configured branch `main`.
- Deployed commit: `b59541ace443f72e92504773c18f96427c7bc421`.
- Inspected repository `main`: `f21f418427cf0acbd481348ebcedeae65b85a1c9`, 88 commits ahead of deployed commit.
- This gap does not establish a dashboard outage because the static website does not currently call this API. It does mean current repository protections must not be assumed deployed.

## 2. Provider inventory

| Provider | Static dashboard | Separate API repository |
|---|---|---|
| Binance USDⓈ-M Futures REST | Active browser source: exchange metadata, 24h ticker, premium/funding context, server time, 1h/4h candles | Separate read-only Futures adapter |
| Binance Spot | Not used | Ticker, candles, 24h statistics, recent trade |
| Coinbase | Not used | Venue-specific candles and recent trade |
| Bybit | Not used | Venue-specific ticker/candles and separately attributed fallback |
| Kraken | Not used | Venue-specific market snapshots |
| CoinLore | Not used | Global catalogue/search, Top 10,000, on-demand profiles and MCP enrichment |
| CoinPaprika | Not used | Aggregated Top 100 market-cap data with labelled CoinLore fallback |

Provider inventory comes from source inspection and repository documentation, not a live uptime probe. The API repository documents CoinPaprika Free as 20,000 requests/month/IP and personal-use only; public redistribution rights remain unresolved. Its adapter caches for five minutes. CoinLore is documented as keyless/no monthly quota, with fair-use pacing of approximately one request/second and caching.

## 3. Static dashboard Binance request cost

Inspected `src/App.tsx` makes the following calls per full refresh:
- `/fapi/v1/exchangeInfo`: 1 request, weight 1.
- `/fapi/v1/ticker/24hr` without symbol: 1 request, weight 40.
- `/fapi/v1/premiumIndex` without symbol: 1 request, weight 10.
- `/fapi/v1/time`: 1 request, weight 1.
- `/fapi/v1/klines`: 2 timeframes × 10 symbols, each limit 100, weight 1 each.

Total: **24 HTTP requests and 72 request-weight units per refresh**. At the current 60-second refresh cadence, one open tab uses approximately 24 requests/minute and 72 weight/minute. The requests originate from each visitor's browser, so they are counted against that visitor's public IP. Multiple visitors behind the same NAT share an IP budget.

Binance documents a 2,400 request-weight/minute IP limit for USDⓈ-M Futures. 2,400 / 72 = 33.3 theoretical continuously refreshing tabs behind one IP before other apps, retries, burst synchronization or additional API calls. This is not a guaranteed safe capacity figure.

Per tab left open continuously:
- 1,440 HTTP requests/hour; 34,560/day.
- 4,320 weight/hour; 103,680/day.

The browser has an in-flight guard, but it still downloads twenty 100-candle windows on each successful minute refresh. Re-fetching unchanged completed hourly/four-hour candles is avoidable load.

## 4. Render measurements (sparse samples)

Metrics were queried for the period beginning 2026-12-18; returned samples were concentrated on 2026-12-24.

### API service
- Memory limit: 536,870,900 bytes (approximately 512 MiB).
- Highest returned memory sample: 79,757,310 bytes (about 76.1 MiB; 14.9% of limit).
- Latest returned memory sample: 58,580,990 bytes (about 55.9 MiB; 10.9% of limit).
- CPU limit: 0.15 CPU units.
- Returned CPU samples: approximately 0.00163–0.00166 units (about 1.1% of reported limit at sampled times). These are not a peak profile.
- Available API bandwidth samples sum to approximately 9.098 MB. This is not a complete monthly total.
- HTTP request-count and latency metrics returned empty series.
- Request-log query returned no request-log entries. App logs showed repeated successful `GET /api/v1/health` calls from an internal Render address approximately every five seconds, plus one external `HEAD /` returning 405. Do not count internal health checks as real visitors.

### Static site
- HTTP request-count metrics returned an empty series.
- Two bandwidth samples total approximately 0.259 MB. This is not a complete monthly total.
- Static sites do not consume web-service instance hours, but do count against workspace outbound bandwidth and build pipeline allowances.

### Free instance hours and usage unknowns
The API service was created at 2026-12-24 09:06 UTC. At audit time, approximately 13 hours had elapsed. If continuously running, that is an upper-bound estimate of roughly 13 of the workspace's 750 monthly Free instance hours (about 1.7%). Actual billable instance-hour usage was not returned by the metrics endpoint.

Render's Billing → Monthly Included Usage page is authoritative for actual instance hours, outbound bandwidth and build-pipeline usage. Exact workspace bandwidth/build-minute allowance and consumed amounts were not exposed by the connected tools. Render documents 750 Free instance hours per workspace per calendar month; Free web services can spin down after 15 minutes without inbound traffic and take about one minute to spin up. Free web services cannot scale beyond one instance, use persistent disks or use edge caching. Static sites are free to deploy but consume outbound bandwidth/build pipeline allowance. Excess outbound bandwidth can be billed, or Free services suspended if no payment method is present.

## 5. API repository safeguards and limits

Inspected API repository `main` contains:
- Bounded process-local TTL cache with per-key single-flight loading.
- 15-second caches for selected candle-analysis bundles.
- Five-minute CoinLore Top 10,000 completed-snapshot cache; cold refresh requests 100 pages at about one request/second (roughly 100 seconds).
- CoinLore profile sections loaded on demand and paced at about one request/second; per-asset section caching reduces repeat calls.
- Binance adapter serializes outbound calls and applies shared Retry-After-aware cooldown after 429/418.
- Shared process-local request budgets: coin research 6/min; Futures research 12/min; analysis/multi-timeframe/research-summary/assistant routes share 30/min; CoinLore directory search 60/min; CoinPaprika Top 100 12/min.
- Private-only process-local request-budget metrics with current-window and cumulative allowed/rejected counters.

Limitations:
- Caches, cooldowns, counters and background refresh state are process-local; restart resets them and multiple instances would not coordinate.
- Current Render API deployment is 88 commits behind source `main`; current-source protections must not be assumed deployed.
- Free API is single-instance and cannot horizontally scale.
- No durable market-data database, distributed cache, durable queue or always-on worker is configured.
- Request-budget counters are not durable telemetry; structured logs and durable metrics remain unfinished.
- Static website bypasses API budgets because it calls Binance directly.

## 6. Findings

### L-01 — Repeated candle downloads dominate avoidable browser load
Every 60 seconds the dashboard fetches 20 kline windows of 100 bars, despite using completed candles. Cache each symbol/timeframe response until a new completed candle is due; 4h candles do not need a minute refresh.

### L-02 — Shared-IP Binance budget is multiplied by open tabs
Each tab spends 72 weight/minute independently. Visitors behind one NAT can aggregate against one IP limit. Static hosting has no shared market-data cache.

### L-03 — No trustworthy visitor or request telemetry
Render HTTP request metrics and request-log queries returned empty. Actual visitors, concurrency, p95 latency, error rate and monthly bytes cannot be reported confidently.

### L-04 — Free API is single-instance and non-durable
Free service cannot scale horizontally; process-local cache and limits reset on restart; cold starts affect the first request.

### L-05 — API source/deployment divergence
Repository main is 88 commits ahead of deployed API commit. Auto-deploy is disabled. The mismatch is not currently on the static dashboard request path but blocks any claim that current API protections are live.

### L-06 — Provider budgets are different
Binance uses IP-based request weight; CoinPaprika documents a monthly per-IP quota; CoinLore relies on fair-use pacing/caching. A central proxy consolidates traffic onto one egress IP and therefore needs shared caching, provider budgets and backoff.

### L-07 — Tested concurrency capacity is unknown
No controlled load test has measured p50/p95 latency, errors, memory, CPU, cache hit ratio or provider call count. Do not claim a maximum number of users until a reproducible staging/local test exists.

## 7. Immediate recommendations

1. No paid infrastructure or plan changes.
2. Keep static assets on the CDN; reduce browser-to-Binance requests.
3. Cache exchange metadata for a long TTL; cache ticker/premium index briefly; fetch candles only when a new completed candle is due.
4. Add refresh jitter and bounded concurrency.
5. Before routing the website through the API, design a shared server-side cache and global provider budget, preserve provenance/staleness and account for Free cold starts/single-instance limits.
6. Add privacy-safe route/provider metrics and structured logs; avoid raw client IP collection without a reviewed need.
7. Verify exact Render usage in Billing → Monthly Included Usage.
8. Keep changes on non-production branches; the static service auto-deploys commits to `website`.

## 8. Evidence and official references

Repository evidence: website `src/App.tsx` on `feat/visible-research-insights`; API `app/main.py`, `app/request_budget.py`, `app/cache.py`, `app/exchanges/binance.py`, `app/exchanges/coinlore.py`, `app/exchanges/coinpaprika.py` on `main`. Render configuration, deployment history, logs and metrics were inspected through the connected workspace on 2026-12-25.

- Render Free limits: https://render.com/docs/free
- Render pricing: https://render.com/pricing
- Binance USDⓈ-M Futures general info/IP limits: https://developers.binance.com/en/docs/products/derivatives-trading-usds-futures/general-info
- Binance Futures market-data endpoint weights: https://developers.binance.info/en/docs/catalog/core-trading-derivatives-trading-usd-s-m-futures/api/rest-api/market-data

## Status

**Initial load/capacity audit complete; production capacity remains unmeasured.** Sampled API memory/CPU are low, but request volume and concurrency are unknown. The first implementation target is removing redundant Binance candle polling and adding trustworthy telemetry before any load-balancing/scaling change.


## CI verification update — 2026-12-25

The current website PR head `51a32d55398b8d2e64870c800e6db44946e4ba62` passed GitHub Actions run `51677933855`. The run completed `npm install`, `npm test`, and `npm run build` successfully. Production homepage smoke and the optional Binance reachability probe were skipped because this was a pull-request run. This validates the branch build/tests only; it does not add visitor/concurrency telemetry or prove live Binance access from all visitor networks. PR #1 remains unmerged and the production Render site remains on its existing deployed commit.