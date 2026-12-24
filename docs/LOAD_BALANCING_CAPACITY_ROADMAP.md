# Load Balancing and Capacity Roadmap

## Mission

Make New Research and its supporting Crypto Live Data API resilient to growing traffic while remaining on genuinely free infrastructure wherever practical. Measure first, reduce provider load, enforce fair budgets, test capacity, and only then decide whether scaling is needed.

**Constraints:** no paid services, paid plans, purchases, billing changes or production deployments without explicit authorization. No exchange credentials, account endpoints, orders or automated trading. Never claim user capacity without reproducible tests.

## Architecture principles

1. Keep static assets on the Render static-site CDN.
2. Avoid having every visitor download identical market data independently.
3. Treat browser, website origin, API process and each upstream provider as separate capacity domains.
4. Keep caches bounded and expose source, cache age and data quality.
5. Use one shared provider budget per actual egress IP; process-local counters are not distributed protection.
6. Prefer coalescing, caching, jitter, backoff and bounded concurrency before adding instances.
7. Do not horizontally scale the current Free API: Render Free web services are limited to one instance and process-local caches/quotas would diverge across replicas.
8. Keep load tests away from production and upstream providers; use deterministic mocks.

## Phase 0 — Baseline and evidence (partially complete)

- [x] Inspect deployed static site and API separately.
- [x] Identify actual Binance browser endpoints and 60-second refresh cadence.
- [x] Calculate 24 HTTP requests and 72 Binance request-weight units per full refresh per tab.
- [x] Inventory API providers, caches, cooldowns and process-local request budgets.
- [x] Read Render service plans, CPU/memory limits and available metrics.
- [x] Record sparse Render samples separately from complete usage totals.
- [x] Compare API repository main with deployed API commit; source is 88 commits ahead.
- [ ] Obtain exact Render Billing → Monthly Included Usage: Free instance hours, outbound bandwidth and build pipeline minutes.
- [ ] Obtain representative 7-day/30-day request counts, visitor counts and concurrency; current Render HTTP metrics are empty.
- [ ] Confirm whether repeated internal health checks affect idle spin-down for this service.

Deliverable: `docs/audits/2026-12-25-load-capacity-provider-budget-audit.md`.

## Phase 1 — Instrumentation before optimization

- [ ] Add privacy-safe structured request logs: route template, status, duration, cache status, provider status and response bytes.
- [ ] Add per-route counters: requests, 2xx/4xx/5xx, 429, in-flight requests and latency buckets.
- [ ] Add per-provider counters: calls, observed/estimated weight, 429/418/5xx, Retry-After, timeouts and payload bytes.
- [ ] Add cache hit/miss/stale/eviction and single-flight coalescing counters.
- [ ] Expose operational diagnostics only behind private access; never expose IP addresses, tokens or secrets.
- [ ] Persist small aggregate snapshots through an approved free repository workflow only if retention is needed; GitHub scheduled workflows are best-effort.
- [ ] Add a status panel for source freshness, provider state, cache age and last successful update.

**Exit:** a 24-hour report shows request rates, upstream calls, cache hit ratio, errors, p50/p95 latency, memory and CPU without unnecessary personal data.

## Phase 2 — Reduce direct Binance load (highest priority)

- [ ] Cache `exchangeInfo` for 15–60 minutes; refresh only on invalidation or scheduled metadata check.
- [ ] Cache all-symbol 24h ticker and premium-index responses for a short documented TTL (e.g. 30–60 seconds).
- [ ] Cache each symbol/timeframe candle response by last completed candle close time.
- [ ] Fetch 1h candles only when a new completed 1h candle is available; fetch 4h candles only when a new completed 4h candle is available.
- [ ] Avoid downloading the same 100-bar history every minute; use bounded incremental updates where provider semantics allow.
- [ ] Add randomized refresh jitter to avoid synchronized clients.
- [ ] Use bounded concurrency (initially 3–5 symbol tasks) and cancel obsolete requests on navigation/unmount.
- [ ] Read `X-MBX-USED-WEIGHT-*` headers when available; never infer exact live usage solely from request count.
- [ ] On 429 honor Retry-After; on 418 apply a longer circuit-breaker cooldown. Never retry aggressively.
- [ ] Add regression tests proving unchanged completed candles are not fetched again before the next close.

**Target:** remove the 20 per-refresh kline calls from the minute-by-minute path. Keep ticker/funding refresh bounded and separately cached. Quantify reduction in tests.

## Phase 3 — Shared market-data delivery architecture

- [ ] Decide whether the separate FastAPI service should become the shared data gateway; do not integrate until source contracts, service availability and public access policy are reviewed.
- [ ] If approved, add one single-flight shared snapshot endpoint for the ten Futures contracts.
- [ ] Centralize provider calls and serve multiple visitors from one cached snapshot rather than N identical fan-outs.
- [ ] Return provider timestamp, service receipt timestamp, cache age, stale/partial/unavailable state and methodology version.
- [ ] Add ETag/If-None-Match or safe conditional responses for stable snapshots.
- [ ] Keep coin profile detail fetches on demand and cache per symbol/timeframe.
- [ ] Add a bounded queue for expensive enrichment; never allow unbounded provider fan-out.
- [ ] Preserve CoinLore's approximately one-request/second pacing and 100-page Top 10,000 cold refresh; expose progress and stop on provider errors.
- [ ] Track CoinPaprika's documented 20,000 requests/month/IP quota and attribution/license constraints.
- [ ] Keep fallback providers separately attributed; never merge unlike exchange data into an unlabeled quote.

**Exit:** ten visitors requesting the same snapshot cause approximately one upstream refresh per cache window, not ten independent refreshes.

## Phase 4 — Backend protection and fair usage

- [ ] Verify private-only metrics and process-local budgets on the exact deployed API commit before relying on them.
- [ ] Preserve current process-local route budgets as a coarse guard; add explicit route/provider budget accounting.
- [ ] Add per-client limits only after trusted proxy/header handling is verified; never trust arbitrary forwarded IP headers.
- [ ] Use one global provider budget per egress IP, not independent per-worker budgets.
- [ ] Add circuit breakers and bounded exponential backoff with jitter.
- [ ] Bound queues, response sizes, pagination and concurrent provider calls.
- [ ] Add request timeouts and cancellation propagation.
- [ ] Protect expensive profile/force-refresh actions behind authentication or explicit quotas.
- [ ] Keep health checks cheap; they must not trigger provider refreshes.

**Exit:** bursts receive predictable 429/Retry-After responses; upstream 429/418 triggers shared cooldown; no unbounded queue or duplicate refresh storm occurs.

## Phase 5 — Cache, persistence and resilience

- [ ] Keep small hot caches in process while using one instance; document restart/sleep invalidation.
- [ ] Define cache interfaces so future shared cache can replace process-local storage without rewriting routes.
- [ ] Do not treat a Free database as permanent storage without checking expiry, backups and reliability.
- [ ] Keep durable audit reports in Git with source provenance and versioned schema.
- [ ] Preserve last-known-good snapshots only with visible stale timestamps; never use stale values for live signals.
- [ ] Add graceful degraded states for unavailable providers.
- [ ] Test bounded cache memory under high-cardinality symbol/profile requests.

## Phase 6 — Controlled load and failure testing

Run locally or in a non-production preview with provider mocks. Never load-test production or Binance public endpoints.

- [ ] Add deterministic mock-provider load scenarios.
- [ ] Test 1, 5, 10, 25 and 50 concurrent visitors with realistic polling.
- [ ] Test cold/warm cache, simultaneous cache miss, slow provider, 429, 418, 5xx, timeout and restart.
- [ ] Record p50/p95/p99 latency, throughput, errors, memory peak, CPU, upstream calls and cache-hit ratio.
- [ ] Test profile pages separately from the lightweight dashboard.
- [ ] Test refresh synchronization and jitter.
- [ ] Test one shared egress IP and multiple independent IPs.
- [ ] Set acceptance thresholds after baseline measurement; do not invent them before the first test.

**Exit:** repeatable report proves the tested concurrency target and identifies the first saturated resource.

## Phase 7 — Deployment and scaling decision

- [ ] Keep static assets on the static-site service.
- [ ] Keep the Free API single-instance while measured load remains below resource limits.
- [ ] Do not attempt horizontal scaling on Render Free; the plan does not support more than one instance.
- [ ] If scaling beyond one instance is ever proposed, first design shared cache, distributed rate limits, idempotent refresh jobs and queue semantics.
- [ ] Compare free alternatives only after measuring bottlenecks and checking reliability, quotas, retention and terms.
- [ ] No paid compute, database, Redis, bandwidth or workspace plan without explicit cost approval.
- [ ] Keep production branch changes behind reviewed PRs and verify the actual Render deploy commit after an authorized deployment.

**Exit:** scale decision is documented with test evidence, free-tier limits and no-surprise cost review.

## Phase 8 — Continuous capacity audit

- [ ] Publish a dated weekly capacity snapshot while active development continues.
- [ ] Track 7-day/30-day Render usage, provider weight, provider errors, cache efficiency and concurrency.
- [ ] Repeat controlled load tests after material architecture/provider changes.
- [ ] Update this roadmap and next-agent handoff after each completed step.
- [ ] Do not mark tasks complete without a repository diff, relevant tests and review/audit note.

## Current decision

**Do not add a load balancer or more instances yet.** The public website is static/CDN-served; its dominant avoidable load is repeated direct Binance requests from every browser tab. The API is a separate Free single instance and is not currently on the dashboard request path. Optimize polling, add metrics and test with mocks first. Horizontal scaling is premature and unavailable on the current Free API plan.
