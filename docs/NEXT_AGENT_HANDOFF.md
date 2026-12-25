# Next-agent handoff — Live Futures research dashboard

## Current production and integration state

- Static website repository: `subediujwal/New-research`.
- Production branch: `website`.
- Active website development branch: `feat/global-coin-search-integration`.
- Live URL: https://new-research-market-dashboard.onrender.com
- Render static service: `new-research-market-dashboard` (`srv-dcmlnjjrjlhs73cb4870`); auto-deploy is enabled from `website`.
- PR #1 (“Make live Futures research visible and auditable”) is merged.
- PR #3 (“Add Binance market-data license attribution”) is merged as `ad61d5c32e1d5dba3dc638b07d58bad14673088f`. Render deploy `dep-dcmqe88m7kps73fhcuu0` was triggered; verify it reaches `live` before claiming production completion.
- Master checklist: `docs/WEBSITE_COMPLETION_CHECKLIST.md`. Read it before every task and proceed from the first unchecked item.
- The production React app currently has a Top 10 USDT perpetual Futures overview, Research insights, Data sources, Audit reports, and per-symbol Futures profiles. It does not have a Top 10,000 directory and it does not yet have Global Coin Search.
- The separate API repository `subediujwal/crypto-live-data-network` already contains global coin search (`GET /api/v1/coins`) and CoinLore research profiles (`GET /api/v1/coin-research/{coin_id}`). The static website does not yet call these endpoints.
- Render API service `crypto-live-data-network-api` (`srv-dcme15bl550s738dak50`) is on the Free plan, branch `main`, and `autoDeploy=no`; merging API code does not deploy it. API follow-up PR #79 has exact-head CI passed on `a4b1b8b5eb7c4f52795ebf8f1ec120dc8f9e1ffe` (backend 254 passed / 1 warning, frontend syntax passed, frontend regressions 22 passed / 0 failed); it remains open and must be merged/released separately.
- Binance attribution/license notice is now in the static site PR #3. The project record states personal research only, with no monetization or compensated signal distribution. Do not add ads, paid access, sponsorship or paid signals without a separate license review.
- Existing Futures signal rules use completed 1h/4h candles and Binance server time, but do not yet require a fresh event-time-verified latest trade, 1d confirmation or historical out-of-sample validation. They are heuristic rule matches, not certified predictive signals.

## Immediate next tasks

1. Verify the Render deployment from PR #3 and production homepage/report manifest.
2. Continue Step 1 of `docs/WEBSITE_COMPLETION_CHECKLIST.md`, then Step 2: integrate Global Coin Search into this React website using the API backend; debounce requests, handle rate limits, and preserve CoinLore provider IDs for profile routing.
3. Build individual global asset profiles using the backend profile endpoint; lazy-load optional research sections and show source/receipt timestamps and missing-data states.
4. Strengthen Futures BUY/SELL/HOLD eligibility with 1d confirmation, fresh same-symbol Futures trade event verification, explicit invalidation and HOLD reasons, then add historical backtesting.
5. Keep all changes on feature branches. Merging into `website` auto-deploys production; do not merge until exact-head CI, review, licensing and deployment verification gates are satisfied.



## Deployed functionality

- Top-ten USDT perpetual discovery and 24-hour quote-volume ranking.
- Research insights and Data sources workspaces.
- Last-good snapshot retention, distinct last-success/last-attempt timestamps and refresh in-flight protection.
- Indicators use validated completed 1h/4h candles only, with Binance server time used to exclude still-forming bars.
- Individual detail profiles fetch their requested symbol directly, independent of the current top-ten list.
- Invalid symbols, provider failures, 429/Retry-After, 403/451 and insufficient history are surfaced instead of leaving indefinite loading states.
- Audit reports workspace reads `/reports/index.json` and links to dated Markdown audits in `docs/audits/`.

## Provider availability

The production push workflow's Binance USDⓈ-M Futures probe received HTTP 451 from the GitHub Actions runner. A separate read-only web fetch from this session retrieved Binance ticker and server-time data. Provider access is network-egress-dependent; the user's Nepal device/network is not verified. Do not bypass provider region restrictions. If the target network receives 451, research a compliant alternative data source.

## Audit report catalogue

The website currently publishes four versioned audit reports:
- Research Data Visibility Audit
- Live Website Research Audit
- Load Capacity and Provider Budget Audit
- Production Deployment Verification Audit

Reports are authored/reviewed in GitHub and exposed through the read-only static manifest. No GitHub write token is present in browser code. Automatic report generation and scheduled publication are not implemented.

## Remaining work, in order

1. Verify live market-data access and profile navigation from the actual target device/network, including iPhone/Safari.
2. Extend behavioural tests for stale snapshot retention, provider 429/451/5xx, timeouts and detail request cancellation.
3. Consider bounded per-browser request concurrency and shared caching only if measurements justify it; no paid infrastructure.
4. Revisit automated report generation/scheduling only with a no-cost design and clear quota/persistence limits.

## Safety and cost boundaries

- Read-only public market data only; no exchange credentials, account access, order placement or automated trading.
- No paid services, subscriptions, databases, proxies or new hosted resources.
- Render auto-deploys commits to `website`; any future production change must still pass CI and be verified through Render deploy status and production smoke checks.


## 2026-12-25 — Binance data license and attribution gate

- The public website is deployed at commit a7b17e5fd82be40707ac9c63eb519a3b4dab15df and uses Binance USD-M Futures public REST data as its only active source.
- Official Binance API Market Data Terms version 1.0, updated 4 December 2026, state that covered datasets are under CC BY-NC-SA 4.0 for non-commercial use; redistributed derivative research must attribute Binance and retain the same license. Commercial use requires a separate written enterprise data license.
- The deployed UI identifies Binance as its data source but did not yet include a clear CC BY-NC-SA and non-commercial-use notice. A follow-up PR #3 adds a visible notice in Data sources and the footer, official terms/license links, a README update, and docs/DATA_LICENSE_AND_ATTRIBUTION.md.
- PR #3: https://github.com/subediujwal/New-research/pull/3 — open and unmerged. Do not merge: Render static site auto-deploys from website. Wait for owner confirmation that the site is strictly non-commercial/non-monetized, or written commercial licensing permission, and explicit production-deployment approval.
- Current website deployment remains unchanged until approval. Binance API access from the user's Nepal network is still unverified; GitHub Actions runner previously received HTTP 451. Never bypass geographic restrictions.


## 2026-12-25 — Global Coin Search implementation checkpoint

- Website PR #4: https://github.com/subediujwal/New-research/pull/4.
- Branch `feat/global-coin-search-integration`, exact tested head `e8efd94c3df975e83d1b0cfeac33738e0fdbef42`.
- CI run 51685927157 passed: global search UI audit, research-engine tests, TypeScript check and Vite production build.
- New component `src/GlobalCoinSearch.tsx` queries `GET /api/v1/coins` only on explicit Search/Enter or pagination/refresh, shows provider rank and available market fields, per-asset source/receipt timestamps, and opens `/asset/{coin_id}` in a separate tab.
- API CORS is not yet deployed. Backend PR #85 adds allow-list CORS for the static site and localhost, but GitHub Actions on the private API repo has repeatedly failed before runner allocation with no steps/logs. No CORS tests have run successfully yet.
- Do not merge PR #4 to `website` until API CORS is merged and manually deployed, then verify browser search from the live static site. The static-site branch auto-deploys on merge.


## 2026-12-25 — Market movers and Market search integration

Website PR #5: https://github.com/subediujwal/New-research/pull/5, branch `feat/market-movers-and-search`, tested head `8ee45d719404feb82d512b7618c70817e19f52b6`. CI run `51711595373` passed npm install, npm test and npm run build. The first run found a TypeScript Set inference issue; the code was fixed and the second exact-head run passed. The Market workspace now includes Global Coin Search and separate Top 10 Gainers/Losers computed from the full eligible Binance USDⓈ-M Futures ticker list. Ranking rejects invalid/missing data, deduplicates symbols, excludes non-eligible contracts, uses deterministic tie breaks, and preserves the last successful snapshot on refresh errors. Binance Futures exchangeInfo provides base symbols but not canonical asset names; UI discloses that names are not guessed. Still pending: API CORS deployment, live browser search, iPhone/desktop visual verification, Technical Analysis hardening, Hourly Analysis recovery and all production release gates. PR #5 remains draft and no production deployment has occurred.


## 2026-12-25 — Market movers, integrated search and frontend candle validation

PR #5: https://github.com/subediujwal/New-research/pull/5, branch `feat/market-movers-and-search`, exact tested head `eb8abe79276208466e4c03dfcb015a57f39f2d80`. GitHub Actions run `51711981758` passed npm install, npm test and npm run build. Market now embeds Global Coin Search and separate Top 10 Gainers/Losers from all eligible Binance USDⓈ-M USDT perpetual tickers, with strict invalid-data/deduplication/eligibility handling and source/freshness labels. The research engine now rejects gapped, misaligned or wrong-close-boundary candles for 1h/4h/1d. Live API CORS, production browser smoke and iPhone layout remain unverified. API PR #90 separately hardens backend Technical Analysis and corrects the Hourly Analysis UI's false scheduled-run language; its private Actions run failed before runner allocation. Do not merge/deploy either PR until their gates pass.


## 2026-12-25 — Hourly Analysis archive UI and publisher integration (schedule paused)

- Hourly Analysis view added to the React website navigation. It reads the public GitHub archive files (`latest.json`, `history.json`, `status.json`) from the default branch; it does not depend on browser CORS to the API.
- UI shows snapshot status, generation time, archive publication time, Binance Spot venue/source, per-symbol trend/RSI/EMA/ATR, last candle boundary, live-trade verification status, last 8 history entries, and the latest failed-attempt warning while preserving last-good data.
- Freshness is calculated from `generated_at`, not the API cache age recorded at publication time. Reload is user-controlled; no browser polling was added.
- Hourly archive publisher PR #6 merged into New-research main at `691c2b7928a5e281e632045827a1f52626377dc0`. Its unit suite passed in run `51713652329`. A follow-up main-branch commit f6346c2a38aa9b7961b088c3597ec7f65549f819 explicitly paused the schedule (workflow_dispatch only) until the API deployment provides exchange-server-time verified completed candles. The archive workflow has not yet performed a live retrieval.
- PR #5 exact-head CI run `51713851754` passed npm install, npm test and npm run build, including the Hourly Analysis view and archive UI audit checks. Production smoke was skipped.
- PR #5 remains draft because Global Coin Search still needs API CORS deployment/browser verification, API PR #90 has no executed backend test suite, and no live website/iPhone smoke or production deployment has occurred.


## 2026-12-25 — Hourly archive safety gate correction

- PR #6 merged to New-research main, but the hourly cron is intentionally paused. The workflow remains manual-only until API PR #90 is fully tested and deployed with `completion_time_reference=exchange_server_time`, completed-candle-only confirmation, at least 34 completed candles and a last completed close boundary.
- The current deployed Render API commit `b59541ace443f72e92504773c18f96427c7bc421` does not return exchange-server-time completion metadata. Publishing its hourly report as a verified archive would be misleading.
- The archive publisher now rejects local-receipt-time candles, incomplete windows, insufficient candle history and missing last-completed-close metadata. It preserves the last-good report and records an unavailable attempt instead.
- Main-branch archive unit run `51714271858` passed after adding these gates.
- React Hourly Analysis UI now explicitly says the archive is manual-only and the hourly schedule is paused pending the API verification release gate.


## 2026-12-25 — Latest Market/Analysis frontend verification and API CORS status

- Latest PR #5 head `ff6b81724ec7aa2c40cc41815764f44c7e076f20` passed GitHub Actions run `51715560250`: npm install, npm test and npm run build all succeeded. Earlier run `51714346752` failed npm test after a UI wording change; the regression was corrected before the latest passing run.
- PR #5 contains the Market Top 10 Gainers/Losers, embedded Global Coin Search, Technical Analysis frontend validation, and Hourly Analysis archive view. The source/test workflow passed; production smoke, live browser and iPhone verification were skipped/not performed.
- API CORS PR #85 is merged to API main at `094985a14ff4256ab362757a46ea6ae0f69b70df`; CORS is present in API main source. However, Render API service `srv-dcme15bl550s738dak50` has auto-deploy disabled and still runs `b59541ace443f72e92504773c18f96427c7bc421`. Browser-origin search cannot be considered live until a separately authorized API deployment and browser test.
- API PR #90 contains the backend Technical Analysis/Hourly Analysis work and a follow-up multi-timeframe timestamp provenance fix. Its latest Actions run `51714374721` failed before any steps executed; backend tests remain unverified.
- CoinLore public display/redistribution permission remains unresolved. Keep PR #5 draft and do not merge/deploy until provider rights, API deployment authorization, API tests and live verification are cleared.


## 2026-12-25 — Final Hourly Analysis UI verification checkpoint

- Latest source/test head `ff6b81724ec7aa2c40cc41815764f44c7e076f20`; Actions run `51715560250` passed npm install, npm test and npm run build.
- Hourly Analysis view now clearly states the archive is manual-only and hourly schedule is paused until the API provides exchange-server-time-verified completed candles.
- PR #6 archive publisher is merged to default branch main; the publisher itself rejects local-receipt-time or incomplete candle windows. It does not overwrite last-good data on failure.
- No API production deployment, live browser/API request, iPhone smoke or website deployment was performed.


## 2026-12-25 — Existing asset-profile audit (no duplicate implementation)

- Audited the existing API-served asset profile before adding anything new. The React Global Coin Search already opens /asset/{numeric_provider_id} in a separate tab; the backend profile calls GET /api/v1/coin-research/{coin_id}.
- The existing profile renders 12 sections (quote, project profile, markets, liquidity, social, daily history, intraday, sparklines, technicals, performance, forecast and MCP research), per-section provider/source timestamp/receipt/cache status, unavailable states/limitations, and a daily OHLCV candlestick chart with range selector.
- Regression tests already cover profile page routing, numeric provider ID validation, unknown IDs, ambiguous ticker matches, missing quote data, provider rate limits and transport failure. Do not build a second React profile or duplicate API endpoints.
- Remaining profile gaps: no per-section lazy loading; no validated Futures-contract link from the profile page itself (search results do have an exchangeInfo-validated Futures link); live API route/browser smoke remains unverified.
- Current Render API commit b59541ace443f72e92504773c18f96427c7bc421 includes the deployed profile route, but the exact runtime endpoint was not successfully reached from the web inspector. Full backend test suite remains unverified due private API Actions runner allocation.


## 2026-12-25 — Hourly Analysis final UI verification

- Exact tested source/test head `c31754f63f7f092f80f901ec5a702e01c3f9cd9e`; GitHub Actions run `51714926807` passed npm install, npm test and npm run build.
- UI only labels the last completed candle close and completed candle count when those exact metadata fields exist; it no longer substitutes a candle open time or total candle count.
- Hourly archive remains manual-only and the cron is paused until API PR #90 passes full tests and is deployed with exchange-server-time verified completed candles.
- No production browser smoke, provider probe, iPhone verification or Render deployment was performed.


## 2026-12-25 — Best bid/ask spread context completed in PR #5

- Added one all-symbol Binance USD-M Futures bookTicker request per refresh (official documented IP weight 5 when symbol omitted).
- Market and detail views display spread bps, bid/ask, top-of-book notional, exchange event time, browser receipt and freshness status. Exact symbol and valid bid/ask/quantity fields are required; snapshot freshness is 0–60 seconds by Binance server time.
- Binance excludes RPI orders from bookTicker; this is not full depth. Spread is contextual only and does not gate BUY/SELL. Do not invent a threshold before out-of-sample evaluation.
- Regression tests cover fresh/stale/mismatched/crossed/unavailable book snapshots. Exact source/test head ff6b81724ec7aa2c40cc41815764f44c7e076f20 passed Actions run 51715560250 (npm install, npm test, npm run build).
- Subsequent commits update docs/audit catalogue only. PR #5 remains draft due licensing, API CORS deployment, API PR #90 tests/deployment and live browser/iPhone verification.


## 2026-12-25 — Hourly Analysis scope clarification

- The current Hourly Analysis archive is explicitly Binance Spot 1-hour candle research. It is separate from the USDⓈ-M Futures Market dashboard and does not archive Futures BUY/SELL signal snapshots.
- Its durable GitHub publisher PR #6 is merged, but the hourly schedule is paused (workflow_dispatch only) until the API returns exchange-server-time verified completed candles and a manual live archive run succeeds.
- Do not describe the current Spot archive as a Futures hourly analysis feature. A separate Futures snapshot archive would require its own source/licence review and durable capture design; Binance public hosting terms remain unresolved.
- PR #5's latest exact tested source/test head ff6b81724ec7aa2c40cc41815764f44c7e076f20 passed Actions run 51715560250 (npm install, tests and build). The current branch includes later documentation-only changes.


## 2026-12-25 — Final Market/search source-label and CI checkpoint

- Frontend PR #5 exact head `5b2d7649febe45949f6ab647e723837ecf3c4daa` passed GitHub Actions run `51715921018`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- A source audit confirmed the backend `GET /api/v1/coins` and `/asset/{id}` routes are CoinLore-backed. A temporary frontend label had incorrectly identified the results as CoinGecko; it was corrected to CoinLore and the UI audit now prevents this mismatch.
- The Market search visibly marks CoinLore public-display rights as pending. Its separate Terms of Service restrict copying/redistribution without express written consent; attribution and non-commercial intent alone do not establish public display permission. Written permission or a licensed replacement is required before release.
- The Binance notice now discloses that the API Market Data Terms restrict hosting datasets or derivative real-time/historical feeds. Public USD-M Futures hosting scope remains unconfirmed; written clarification is required before public release.
- API CORS is merged in backend main but Render API is still on old commit `b59541ace443f72e92504773c18f96427c7bc421` with auto-deploy disabled. Browser-origin search is not live until a separately authorized deployment and browser verification.
- Backend PR #90 remains draft and unverified; its latest Actions attempts failed before runner steps were allocated. No production deployment, schedule activation or paid service was performed.


## 2026-12-25 — Official provider-terms review (release gate)

- Binance API Market Data Terms v1.0, updated 4 Dec 2026: sections 3.1–3.3 grant CC BY-NC-SA 4.0 for non-commercial use, but section 4.3 expressly says users shall not host the Datasets or derivative real-time/historical data feeds. Section 3.3 says stricter obligations apply where both licenses impose obligations. Because this project exposes public API endpoints and live/derived data, the current public feed architecture is not cleared by the non-commercial grant alone. Obtain written Binance permission or replace the feed source before public hosting. Source: https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf
- CoinLore Terms of Service section 6 prohibits copying or redistributing its content without express written consent. The current backend's public catalogue/profile API is CoinLore-backed; keep public release blocked until written consent or replacement. Source: https://dev.coinlore.com/terms-of-use
- CoinGecko is a potential alternative for display-only use: its support article says its data may be used on websites/research with attribution and reports free public API limits of 30 requests/minute (10/minute for /coins/list). However, its API Terms make permitted use plan-dependent, prohibit redistributing/syndicating API access, impose caching/deletion requirements, and state current licenses do not permit AI model training or public dataset creation. Treat it as a candidate for attributed website display only; do not re-serve its raw API as a public ChatGPT feed or claim AI-use rights without confirming the exact use. Sources: https://support.coingecko.com/articles/4315804955-can-i-use-coingecko-data-and-screenshots-for-my-website-book-etc and https://www.coingecko.com/en/api_terms
- No paid provider plan is authorized. Do not switch the live backend to CoinGecko based only on its display guidance; confirm that the intended server-side API and ChatGPT inference use are permitted first.


## 2026-12-25 — Global Market Coin workspace naming

- Renamed the primary sidebar option and workspace heading from “Market” to “Global Market Coin” while preserving the internal `Market` route key, all existing search/mover/research components, and their behavior.
- Updated the breadcrumb to show the user-facing label, added UI-contract assertions for the navigation label, breadcrumb and heading, and documented the decision here.
- Global coin coverage remains a search/catalogue capability, not a requirement to stream 10,000 full coin profiles. The API already has a paginated global catalogue/search path and on-demand individual profiles; the legacy Top 10,000 snapshot is not part of the browser UI. Keep expensive per-coin research on demand.
- Do not add a continuously running 10,000-coin collector or persistent database: existing free Render API is a single-instance 512 MiB/0.15 CPU service with process-local caches, and no paid resource is authorized. If later needed, a small metadata-only catalogue refresh can be evaluated after provider rights are cleared.
- Release remains blocked by provider terms (CoinLore public display/redistribution and Binance public live-feed hosting), API CORS deployment and verification, API PR #90 exact-head test gate, and desktop/iPhone/browser smoke tests. No production deployment or paid service was performed.


## 2026-12-25 — Global Market Coin exact-head CI follow-up

- Workflow run `51716809443` on commit `e07c288e945790b7c25837e615f9dde4fe681a56` reached the runner, installed dependencies, then failed in `npm test`; the production build was skipped. The failure was a source-label assertion: the run snapshot had an older Global Coin Search label (`CoinLore public API`) while the audit expected the corrected `CoinLore API v2` label.
- The current feature-branch `src/GlobalCoinSearch.tsx` now contains `CoinLore API v2 · global catalogue` and explicitly says `API CORS PENDING · PUBLIC DISPLAY RIGHTS PENDING`; the incorrect `POWERED BY COINGECKO` label is absent. The audit assertion and current branch component now agree by static source inspection.
- Current navigation source displays `Global Market Coin`, keeps the internal `Market` state key, updates the breadcrumb and page heading, and uses stable React keys. Exact-head `npm test` and `npm run build` have not yet been observed passing after these changes; do not mark CI green or merge.
- A later code commit was created to polish the navigation markup. GitHub Actions did not yet return a run for that commit when checked. Retry exact-head CI before merge.
- No production deployment, API deployment, paid service or background collector was started. The provider-rights and release gates remain unchanged.


## 2026-12-25 — On-demand Hourly Analysis frontend checkpoint

- Frontend PR #5 exact head `33519b1c805b4b4b76af95ff464b1abe5dd0f4a7` passed Actions run `51717071456`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- Hourly Analysis now offers a user-triggered `Fetch on-demand report` action to the existing `/api/v1/research/hourly/latest` API. It has a 90-second bounded request timeout, keeps the last-good archive/report on failure, displays actual venue per market and partial-market errors, and discloses that the endpoint may return a snapshot cached for up to one hour. It does not poll automatically or force upstream refresh.
- The durable archive remains manual-only; scheduled publication is still paused pending backend exact-head tests, authorized API deployment, and provider-rights clearance.
- Global Coin Search is correctly labelled CoinLore because API `GET /api/v1/coins` and profile routes still use CoinLore. The separate CoinGecko adapter in the API repository is not wired into the active route and requires `COINGECKO_DEMO_API_KEY`; do not present it as the active source until migration and testing are complete.
- API CORS is merged in source but Render API is not deployed to that commit. CoinLore public redistribution and Binance public feed hosting remain licensing blockers. No production deployment or paid resource was used.


## 2026-12-25 — Current work continuation: Global Market Coin + backtest harness

- Frontend PR #5 remains draft on feat/market-movers-and-search; current user-facing workspace label is Global Market Coin. The internal route remains Market.
- Verified frontend exact-head CI run 51717196917 on commit 81dbe7f8d2ac8b30e131aa75f32eaad15a2dbdb0: npm install, npm test and npm run build passed. Production smoke and provider probes were skipped for the PR event.
- Started Step 5 with an offline Binance USD-M Futures backtest evaluator (src/backtest-engine.js), CLI (scripts/run-backtest.mjs), data contract/methodology (docs/BACKTESTING.md) and synthetic tests (scripts/test-backtest-engine.mjs). It requires explicit Binance USD-M aggTrades provenance, exact venue/symbol trade events and completed aligned 1h/4h/1d candles, enforces a source as-of cutoff, uses next-hour-open entries and stop-first same-bar exits, and reports uncertainty plus cost/risk assumptions. The CLI rejects synthetic fixtures; synthetic event data is allowed only in the test harness.
- CI run 51718045461 passed npm install, npm test and npm run build on commit 38bf766ff585e360ae7aa37c9814cc24e4581026. Runs 51718228886 and 51718327700 failed on a stale audit regex after the source contract changed to explicit aggTrades provenance; the audit was updated. Exact code-head run 51718624807 passed npm install, npm test and npm run build on commit 81141daacdbbb0a81b42eb66adfb4a74e5087e04. Production smoke and Binance provider probe were skipped for the PR event. Later commits are documentation/PR metadata only.
- Do not claim real strategy performance: all backtest fixtures are synthetic. A licensed representative historical Binance Futures candle + aggTrade dataset is still required; no data has been fetched or uploaded. Walk-forward/regime coverage, survivorship handling, funding, liquidation, spread/depth impact and actual fee tiers remain open.
- Continue next by checking run 51718228886, fixing any exact-head failures, then review backtest methodology/data contract and add empirical results only after data rights are cleared. Keep PR #5 draft; do not merge/deploy to website, deploy the API, activate the hourly archive schedule, or create paid resources.


## 2026-12-25 — Backtest engine exact-head verification and remaining scope

- Frontend PR #5 source/test head `81141daacdbbb0a81b42eb66adfb4a74e5087e04` passed Actions run `51718624807`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- The offline backtest evaluator now requires `exchange=binance_futures`, `tradeTapeSource=binance_futures_aggTrades`, same-symbol/same-venue event records, integer `dataAsOfTime`, and completed contiguous 1h/4h/1d candles. The cutoff is applied to every timeframe; unfinished/future candles, future trade events and cross-venue data are rejected. The local CLI refuses synthetic fixtures; synthetic data is test-only.
- The engine uses chronological holdout, next-hour-open entry, stop-first same-bar handling, fees/slippage, bounded risk, confidence intervals and buy-and-hold reference. It is not yet wired into the website UI and requires a real licensed historical aggTrades/candle dataset before empirical output can be generated.
- Backtesting remains partial: no walk-forward/regime evaluation, survivorship-complete universe, funding, liquidation/margin, exact fee tiers or spread/depth impact. Synthetic test results are not strategy performance. No profitability claim is supported.
- Current PR branch has documentation-only commits after the tested code head. Keep draft; no production smoke, live browser/iPhone verification or deployment has occurred.


## 2026-12-25 — Global Market Coin / Top 10,000 backend decision

- Reviewed the API main branch and deployed Render service metadata. Existing routes include paginated GET /api/v1/coins, on-demand GET /api/v1/coin-research/{coin_id}, cached GET /api/v1/coins/top-market-cap-10000, read-only status, and explicit POST refresh.
- The CoinLore Top 10,000 collector already exists: 100 sequential pages of 100, roughly one request/second (~100 seconds), background daemon thread, process-local cache with five-minute TTL, partial progress snapshots. It is not a durable worker/database and no automatic refresh schedule is present.
- The API service is Free, one instance, auto-deploy disabled; latest observed live deployment commit is b59541ace443f72e92504773c18f96427c7bc421. The API repository's latest main source/docs are ahead of the live deployment.
- Decided not to start the 10,000 collector: broad discovery is already served by paginated catalogue/search and selected-asset profiles; the 10k cache is transient; CoinLore/CoinPaprika/Binance redistribution rights remain unresolved. No data was fetched and no refresh was triggered.
- Added docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md and linked it from README and Step 6. A dedicated ChatGPT/MCP connector is still absent; do not claim the API is an always-connected live ChatGPT source.
- Next: continue provider-license inventory and decide whether a legally permitted, durable, read-only AI data endpoint can be built. No paid worker/database, manual deploy, merge, or schedule activation without approval.


## 2026-12-25 — Exact latest Global Market Coin PR verification and licensing review

- Latest PR #5 head a53724fc9ff3683c02402fc0fcb3b3ab7f9664ce passed GitHub Actions run 51719040640: npm install, npm test and npm run build all succeeded. Production homepage smoke and Binance provider probe were skipped because this was a pull-request event.
- This exact head includes Global Market Coin navigation, paginated Global Coin Search, the local-only Futures backtest engine/CLI/tests, provider source-contract assertions, and the global market data architecture/licensing documentation.
- Reviewed the existing API Top 10,000 collector: 100 sequential pages at roughly one request/second, daemon-thread refresh, process-local five-minute cache, no persistent store or automatic schedule. No refresh was started. Paginated catalogue/search and on-demand profiles are sufficient for broad discovery; a 10,000-asset continuously live stream is unnecessary.
- Current API provider rights remain unresolved: CoinLore API documentation claims attributed website use but its separate ToS §6 prohibits copying/redistribution without express written consent; CoinPaprika Free is personal-use only and Enterprise is required for redistribution; CoinGecko Demo has 10k monthly calls but no commercial rights, custom rights are required for redistribution and AI integrations do not change licensing; Binance API Market Data Terms §4.3 prohibit hosting datasets or derivative live/historical feeds while §4.1 permits personal non-production historical backtesting. DefiLlama terms also restrict copying/republishing without permission. See docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md.
- Step 5 is only partially complete: the evaluator is implemented and tested with synthetic mechanics fixtures, but no licensed real historical trade tape/candle dataset has been supplied. No empirical performance report or profitability claim exists. Walk-forward/regime tests, survivorship coverage, funding, actual fee tiers, spread/depth impact and liquidation/margin remain open.
- Production release remains blocked by provider rights, API CORS deployment, backend PR #90 exact-head verification, live browser/iPhone smoke tests and explicit release approval. PR #5 remains draft. No merge, deployment, paid resource or provider-data collection occurred.


## 2026-12-25 — Mobile navigation accessibility fix

- Source review found the mobile CSS hid the fixed sidebar below 700px while App.tsx rendered no menu trigger or close button. The sidebar was therefore unreachable on iPhone-sized screens.
- Added mobileNavOpen state, accessible menu/close buttons, aria-expanded/aria-controls, backdrop dismissal, Escape handling, focus return to the menu trigger, and visibility:hidden for the closed mobile drawer. The Global Coin Search table remains panel-scrollable and movers stack on narrow screens.
- Added UI audit assertions for mobile navigation and responsive CSS. Re-run exact-head npm test/build after this code change. Physical iPhone/Safari smoke remains mandatory and has not been performed.


## 2026-12-25 — Mobile navigation exact-head CI checkpoint

- Mobile navigation implementation and regression checks passed exact code-head Actions run 51719282542 on commit db9f229ffe14350f0569e6027e3398aabe8b1d48: npm install, npm test and npm run build succeeded.
- The workflow skipped production homepage smoke and Binance API availability probes for this pull-request event. Later commits 16a95501c7ae42e62b883f8dd7e488af0e5d66a3 and 5e33e1a77641bf9817a4bf89397e66f509762d39 update checklist/handoff only.
- The mobile drawer now has labelled open/close controls, expanded state, backdrop, Escape handling and focus return; physical iPhone/Safari and real-device overflow verification remain open.


## 2026-12-25 — Keyboard focus visibility

- Added a consistent visible :focus-visible outline for buttons, links, inputs and textareas and a UI audit assertion. Re-run exact-head npm test/build before marking this addition verified. No real-device test has been performed.


## 2026-12-25 — Mobile navigation and keyboard-focus exact-head verification

- Latest accessibility code head a1bf2bae73389a93096b097b90604111f47a315d passed GitHub Actions run 51719415781: npm install, npm test and npm run build all succeeded.
- The run includes the accessible mobile navigation drawer, Escape/backdrop close behavior, focus return, responsive search layout, and global :focus-visible outlines with audit assertions.
- Production homepage smoke and Binance API probe were skipped for the PR event. Physical iPhone/Safari testing and actual device viewport overflow checks remain open.
- Subsequent commits 75ba2451873bc264d810afa09e0e3a49aa5aaa4e and c353f2342baf9bba26171ef011a4c2807b76c85b update documentation only.


## 2026-12-25 — CoinLore automation terms conflict disclosure

- Opened the current CoinLore Terms of Use page. In addition to §6 restricting copying/redistribution without express written consent, §4 prohibits automated bots, data mining and scraping. The official API docs separately invite API use and advise roughly one request/second, so these documents conflict for an automated backend collector.
- Updated Global Coin Search to display both the API documentation and Terms of Use links and to label display/automation rights as pending. UI audit now asserts the legal warning and direct terms link.
- Do not start the Top 10,000 collector or keep automated CoinLore polling active until CoinLore confirms in writing that this official API usage, caching and intended public/ChatGPT use are permitted.


## 2026-12-25 — Latest provider-disclosure + mobile controls CI

- Exact code head 4996b6476bd4189a5fd363da7c84fbbed2f1460f passed GitHub Actions run 51719685033: npm install, npm test and npm run build succeeded.
- This run includes the styled mobile navigation controls and audit checks, CoinLore API/Terms links, automated-access rights warning and updated source-disclosure assertions.
- Production homepage smoke and Binance API availability probes were skipped for the PR event. Later documentation commits only record this result and the provider terms review.
- No Top 10,000 refresh, provider data download, API deployment, website deployment or paid resource was performed.


## 2026-12-25 — ChatGPT data connector contract

- Added docs/CHATGPT_MARKET_DATA_INTEGRATION.md defining a read-only MCP/JSON tool surface for global overview, paginated search, on-demand profiles, Futures snapshots, completed candles and data-health checks.
- The contract requires per-field source/venue/event/receipt timestamps, freshness and missing-data flags, bounded pagination/caching, server-side credentials, read-only access and strict provider licensing.
- This is a design document only. No MCP server, custom connector, API route or deployment was created. The current conversation does not have a connected custom connector for this API.
- Next: after written provider-rights clearance and confirmed connector capability, implement the smallest read-only tool set and verify it from ChatGPT. Do not build a 10k detailed-data stream.


## 2026-12-25 — Home feed priority corrected

- User clarified the desired first screen: a trading-research home feed with BUY/SELL/HOLD classifications, not the global 10,000-asset browser.
- Updated `src/App.tsx` so the default selected workspace is `Research insights`, labelled **Home** in the sidebar. The **Global Market Coin** directory is now a separate secondary navigation destination and is not mounted on the Home feed.
- Added a responsive live research signal feed to Home. Each loaded USDT perpetual card shows symbol, price, 24h move, BUY/SELL/HOLD, 1h/4h/1d trend, trade verification, relative volume, and a reason for HOLD where available. The feed uses the existing evidence-gated signal engine; missing/stale/conflicting evidence remains HOLD. No order execution was added.
- Kept the global catalogue paginated/on-demand; no 10,000 detailed profiles or background collector was started.
- Added CSS and audit assertions to require Home-first navigation and the live signal feed. The current code changes are on `feat/market-movers-and-search` and remain in draft PR #5; they are not in the deployed `website` branch yet. Exact-head CI, production release approval, provider rights, API CORS/deployment and live browser/device checks remain outstanding. Do not claim the live production homepage has changed until a permitted release is completed and verified.


## 2026-12-25 — Home signal-card navigation

- Made each Home BUY/SELL/HOLD signal card keyboard-accessible and selectable. Activating a card opens that contract's full Futures research profile in a separate tab, preserving the Home feed.
- Added hover and keyboard-focus styling and audit assertions for the profile-opening behavior.
- Exact source-level re-fetch checks passed 7/7 for Home default, secondary directory navigation, signal feed presence, keyboard-accessible cards, separate-tab profile navigation, audit coverage and focus styling.
- These are source-level checks only. GitHub Actions has no pull-request workflow run associated with the latest code commit yet; npm test and npm run build are not verified on this exact head. Do not call this full CI success.
- Changes remain on `feat/market-movers-and-search` in draft PR #5. No merge, production deployment, paid resource, provider data download or trading action was performed.


## 2026-12-25 — Home feed exact-head CI passed

- Home signal-card navigation code commit `f0c5cbb119549cf74d62ffa472ab5cdda5c13ce3` passed GitHub Actions run `51722663753`: `npm install`, `npm test`, and `npm run build` all succeeded.
- Latest documentation/handoff head `e7c5e3559d54d5a52aedfc38aeccf05ba763d540` passed run `51722709087` with the same three steps.
- Production homepage/audit-catalogue smoke and Binance Futures API availability probe were skipped for PR events. This is not live deployment or connectivity verification.
- PR #5 remains draft/unmerged. Do not merge or deploy until provider rights, API deployment/CORS, production release authorization, and live desktop/iPhone smoke checks are cleared.


## 2026-12-25 — Cross-repository release gate recheck
- Frontend run `51723128568` passed `npm install`, `npm test`, and `npm run build` on the latest frontend docs/handoff head. PR-event production smoke and Binance provider probe were skipped.
- Backend API PR #90 remains draft. Latest push run `51723397788` failed before job steps; GitHub returned `steps: null`, an empty steps list and no logs (`BlobNotFound`). No pytest run occurred. Do not retry until private-repository Actions quota/overage cost is known; no spending is authorized.
- Backend feature-branch source review confirms fail-closed exchange server time and same-venue trade/candle safeguards, but no runtime test pass and no deployed API/CORS verification.
- Current CoinLore ToS §4 prohibits automated bots/data mining/scraping and §6 prohibits copying/redistribution without written consent. Binance API Market Data Terms dated 4 Dec 2026 restrict hosting datasets and derivative feeds. Non-commercial purpose does not itself clear public redistribution; direct-browser signal display needs scope assessment. Links are in WEBSITE_COMPLETION_CHECKLIST.md.
- PR #4 is older standalone Global Coin Search work; PR #5 is the consolidated Home-first release candidate. A warning comment is on PR #4; do not merge it independently.
- No provider outreach, bulk data collection, paid resources, Actions retry, merge or production deployment was performed.


## 2026-12-25 — Global asset provider replacement and AI-feed rights gate

- Frontend Global Market Coin directory and research source panel now identify CoinGecko, link the official API attribution page, disclose aggregated/non-exchange data, and surface provider market-data failures. Exact frontend head `304352f32d643a311ab7a48eeb395a7d28403fa8` passed Actions run `51726694561`: `npm install`, `npm test`, and `npm run build` succeeded. PR-event production smoke and live Binance probe were skipped.
- Backend PR #90 replaces the global directory, Top 100, and asset profile API routes with the CoinGecko adapter; profile IDs are CoinGecko slugs. The legacy CoinLore Top 10,000 collector/status/refresh routes return HTTP 410. The API dashboard and regression tests were updated. Backend exact-head CI remains blocked before runner steps (`steps: null`); no full pytest, import, or complete JavaScript syntax run has succeeded. Targeted local syntax checks passed only for isolated modified snippets.
- **AI-feed rights:** CoinGecko's official API FAQ says standard plans require prominent attribution for public display but do not grant redistribution/syndication of API access; a public machine-readable feed for third-party AI retrieval requires a custom license. A free Demo/keyless key does not grant that right. Coin Metrics Community API offers CC-licensed non-commercial data and real-time reference-rate frequencies, but its official Master Terms §5.2(ix) expressly restrict AI-system use of data in Services; the interaction with the Community license is unclear. Neither provider is approved for this ChatGPT-facing public feed without written clarification/permission.
- Binance API Market Data Terms (4 Dec 2026) prohibit hosting datasets/derivative feeds and do not contain the AI-processor exception from separate Vision Dataset Terms. Do not conflate the two agreements. CoinCap, CoinPaprika, CoinLore, and DefiLlama have not been cleared for public AI-feed redistribution.
- Render state was inspected read-only: API service is on `main`, auto-deploy off, live commit `b59541ace443f72e92504773c18f96427c7bc421`; static site is on `website`, auto-deploy on, live commit `ad61d5c32e1d5dba3dc638b07d58bad14673088f`. Neither feature PR is live.
- Both PRs remain draft/unmerged; no deployment, paid service, API key, provider outreach, or trading action occurred. Do not merge/deploy until backend tests execute and provider rights are cleared for the intended ChatGPT data path.
