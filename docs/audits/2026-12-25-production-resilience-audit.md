# Production Resilience Audit — 2026-12-25

## Scope and current production evidence

Read-only audit of the live New Research static dashboard and the separate Render API service, followed by a hardening change on a non-production branch.

- Frontend: `subediujwal/New-research`, production branch `website`, live commit `9e622aab3860f5ee4bd0b84566c7edba00e97566`.
- Render static site: `new-research-market-dashboard`, auto-deploy enabled on `website`.
- Backend API: `crypto-live-data-network-api`, Free plan, one instance, Singapore, auto-deploy disabled on `main`; current deployed commit is older than repository main.
- The static dashboard does not call the separate API. Its Futures research calls Binance USDⓈ-M Futures directly from each visitor's browser.
- Render error-level logs for both services returned no entries and 5xx request-log searches returned no entries in the available query window. HTTP request metrics were empty, so this does not prove zero failures or quantify traffic.
- API samples showed memory around 48–101 MB against a 512 MiB limit and very low sampled CPU. Samples are sparse, not peak-capacity evidence.

## Confirmed operational risks

### R-01 — Browser market requests can hang indefinitely

The dashboard issued direct fetch requests without a timeout. A stalled network/provider request could leave the refresh busy/in-flight guard set indefinitely, suppressing subsequent scheduled and manual refresh attempts. Individual coin detail fetches had the same unbounded wait.

**Hardening implemented on a separate branch:** shared 15-second abortable JSON request helper used by overview and detail fetches. Timeout is surfaced as a recoverable error; `finally` clears the refresh guard.

### R-02 — Missing funding data was silently displayed as zero

The detail builder previously used `Number(funding?.lastFundingRate || 0)`. If the provider omitted funding data, the UI could display 0.0000% as though it were a real observation.

**Hardening implemented on a separate branch:** reject a market row when funding, 24h change, quote volume or last price is missing/non-finite; no zero substitution for absent funding.

### R-03 — Rate-limit and upstream errors were poorly distinguished

The overview path mainly called out 403/451. HTTP 429 and transient 5xx responses were shown as a generic API outage; Retry-After handling was only explicit in the profile route.

**Hardening implemented on a separate branch:** shared status classifier distinguishes region restrictions, 429 with Retry-After, and other HTTP failures. No automatic tight retry loop was added.

### R-04 — Free API cold-start and process-local cache loss

The separate API is on Render's Free web-service plan. Render documents that a Free web service can spin down after 15 minutes without inbound traffic and may take about a minute to start on the next request. Process-local caches/history are cleared on restart/sleep. This API is not currently on the frontend's live Futures request path, so its cold start does not directly explain the dashboard's Binance fetches. No paid plan or keep-alive workaround was introduced.

### R-05 — Frontend browser-to-Binance egress remains region/network dependent

The deployed site calls Binance directly from each visitor. Provider 403/451, CORS, network filtering, 429 and temporary upstream outages can make the Futures table unavailable. A successful GitHub runner probe does not prove access from Nepal or a particular mobile carrier. Do not bypass geographic restrictions or misrepresent TradingView widget quotes as Binance Futures signals.

### R-06 — Current Render metrics cannot prove capacity

No request count/latency series or usable frontend CPU/memory metrics were returned. Current evidence cannot support a defensible concurrent-user limit or monthly bandwidth estimate. Do not invent one or increase infrastructure spend.

## Tests and release boundary

- Added source assertions for bounded requests, abort handling, provider error classification and strict field validation.
- Changes are on branch `fix/provider-timeouts-and-market-data-validation`; production `website` is unchanged.
- Exact-head GitHub Actions must pass before proposing merge.
- Do not deploy this hardening automatically: production deploy requires explicit release approval.
- Remaining browser tests: iPhone/Safari connectivity, actual widget render, slow/aborted request simulation, and provider 429/451/5xx simulation.
- No paid resources, API keys, secrets, new provider proxy, or trading functionality were added.

## Sources

- Render Free service limitations: https://render.com/docs/free
- Render troubleshooting: https://render.com/docs/troubleshooting-deploys
- Render health checks: https://render.com/docs/health-checks
- Render static sites: https://render.com/docs/static-sites
