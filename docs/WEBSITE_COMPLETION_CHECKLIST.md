# Live Website Completion Master Checklist

**Last updated:** 2026-12-25  
**Repository:** `subediujwal/New-research`  
**Production branch:** `website`  
**Active development branch:** `feat/market-movers-and-search`  
**Live site:** https://new-research-market-dashboard.onrender.com  
**Render static service:** `new-research-market-dashboard` (`srv-dcmlnjjrjlhs73cb4870`)  
**Related API repository:** [subediujwal/crypto-live-data-network](https://github.com/subediujwal/crypto-live-data-network)  
**API service:** `crypto-live-data-network-api` (`srv-dcme15bl550s738dak50`)

This is the authoritative checklist for the deployed React website. Read it before every website task. For backend-specific work, also read the API repository's [backend completion checklist](https://github.com/subediujwal/crypto-live-data-network/blob/main/docs/WEBSITE_COMPLETION_CHECKLIST.md). Work sequentially from the first unchecked item, inspect current source and deployment state first, run tests after each task, then update this checklist and `docs/NEXT_AGENT_HANDOFF.md`.

## Target outcome

A research-first crypto website that can search the broad global asset catalogue, open individual asset research profiles, and provide reliable, transparent BUY/SELL/HOLD scenarios for eligible Binance USDⓈ-M Futures contracts. Missing, stale, restricted, mixed-source or insufficient data must result in HOLD/unavailable—not a fabricated signal.

A BUY/SELL label is a conditional research scenario, not a guaranteed prediction, personal financial advice, or an instruction to place an order. No account access or automated execution.

## Verified current baseline

- [x] Production website uses a React + TypeScript/Vite static frontend from this repository.
- [x] The deployed site currently has a Top 10 USDT perpetual Futures overview—not a Top 10,000 directory. Keep this small snapshot as an overview unless later usage evidence says it is redundant.
- [x] Research insights, Data sources and Audit reports workspaces exist.
- [x] Individual Futures profiles load the requested validated USDT perpetual symbol independently of the Top 10 list and show an hourly candlestick chart.
- [x] Completed 1h/4h candles are filtered using Binance server time; invalid OHLC rows and still-forming candles are excluded.
- [x] Existing rule-based BUY/SELL/HOLD calculation uses 1h/4h EMA, RSI, ATR and relative volume; methodology and heuristic-score disclosures exist.
- [x] Last-good snapshot retention, separate attempt/success timestamps and an in-flight refresh guard are implemented.
- [x] PR #3 added Binance attribution and CC BY-NC-SA 4.0 notice; it was merged as `ad61d5c32e1d5dba3dc638b07d58bad14673088f`. Render deploy triggered; verify its final state before treating it as live.
- [x] Global Coin Search is implemented in the React feature branch and embedded in the Market workspace by website PR #5; it is not yet deployed. API CORS/deployment and live browser verification remain release blockers.
- [x] Feature branch implements a fresh event-time-checked Futures trade and completed 1d confirmation alongside 1h/4h evidence. Exact-head automated tests pass; live venue verification remains open. Historical out-of-sample validation remains unimplemented.
- [ ] No independent backtest/performance report certifies the current rule's predictive quality.

## Sequential implementation plan

### Step 1 — Stabilize production and integration foundations (P0)
- [x] Verified Render deploy `dep-dcmqe88m7kps73fhcuu0` reached `live` for merge commit `ad61d5c32e1d5dba3dc638b07d58bad14673088f`; production homepage/audit catalogue smoke test passed in workflow run 51684442250.
- [x] Exact-head CI passed on `feat/global-coin-search-integration` commit `e8efd94c3df975e83d1b0cfeac33738e0fdbef42`, run 51685927157: `npm test` and `npm run build` both passed.
- [x] Audited the current Render production commit and PR #5 feature diff; source regression tests and exact-head CI run 51715560250 passed, covering UI wiring, request overlap guards, search abort behavior and existing workspaces. Live browser/device behavior remains open.
- [ ] Verify the API Render service's currently deployed commit and confirm whether `GET /api/v1/coins` and `GET /api/v1/coin-research/{coin_id}` are available in the running service. The API service is Free and has `autoDeploy=no`; merging its repo does not deploy it.
- [x] Confirmed static-site auto-deploy is enabled from `website`; feature branches/PRs do not deploy. Do not merge PR #4 until the API CORS dependency is deployed and browser smoke tests pass.

### Step 2 — Integrate Global Coin Search into the live website (P0)
- [x] Reused the existing Global Coin Search component inside the Market workspace in PR #5; no separate top-level search workspace remains. Mobile layout and live API/browser access remain to be verified.
- [x] Connected the component to `GET /api/v1/coins` with configurable `VITE_API_BASE_URL` and the Render API URL as default. Runtime browser access awaits the separate CORS PR and API deploy.
- [x] Search is user-submitted (Enter/Search only, not per keystroke), prior requests are aborted/discarded, and Retry-After is surfaced. Shared API request budget remains server-enforced.
- [x] Search UI displays provider rank, available USD price/market cap/24h volume/change, per-asset source/receipt timestamps, data status and CoinLore attribution. Backend provider-ID search coverage is being audited separately.
- [x] Implemented explicit empty, loading, error, Retry-After, no-results and paginated browse/search-limit states; end-to-end 429/451/offline browser testing remains open.
- [x] Never infer asset identity from ticker alone; search results preserve the CoinLore numeric provider ID for profile routing, and the API rejects invalid/mismatched provider IDs.
- [x] Search results link to the existing API-served `/asset/{coin_id}` full research profile in a separate tab, preserving the React search page.
- [x] Global search is on demand and paginated (50 per browse page, up to 20 search matches); no Top 10,000 list is preloaded. The compact Top 10 Futures overview remains.

### Step 3 — Global asset research profiles (P0)
- [x] Existing API-served asset profile calls GET /api/v1/coin-research/{coin_id} and renders the 12 available profile, quote, markets, liquidity, social, daily history, intraday, sparklines, technical, performance, forecast and MCP research sections. Search opens the profile in a separate tab; the live API route still needs a runtime smoke test.
- [ ] Lazy-load expensive/optional sections or expose explicit per-section loading so one 10+ endpoint profile request does not block the initial identity/overview.
- [x] Existing profile sections show provider source timestamp, receipt timestamp, fresh/cached status and cache age, preserve missing values, and render unavailable-section reasons and top-level limitations.
- [x] Existing API-served profile includes a daily OHLCV candlestick chart with a range selector and clearly labels CoinLore history as aggregated, not an exchange-specific live trade.
- [ ] Add a validated path from an asset profile to its exact Binance USDⓈ-M Futures contract only when `exchangeInfo` confirms the matching base/quote/contract; otherwise show Futures research unavailable.
- [x] Regression coverage exists for numeric provider-ID validation, ambiguous ticker matches, unknown IDs, missing quote fields, provider rate limits/transport failure and profile page routing. Full backend suite/live browser execution remains blocked by API Actions runner allocation and must be completed before release.

### Step 4 — Make Futures BUY/SELL/HOLD scenarios evidence-gated (P0)
- [x] Audited the current buildFuturesResearch rules and documented exact trend, RSI, relative-volume, trade freshness/alignment, risk-level and heuristic-score formulas in README.md.
- [x] Added a completed 1d candle series and aligned 1d trend/RSI confirmation alongside 1h/4h.
- [x] Fetch a venue-native latest Futures trade event per displayed contract; verify exact symbol, positive price, event timestamp, browser receipt timestamp and <=30s freshness against Binance server time.
- [x] A stale, missing, malformed, future-dated or mismatched trade forces HOLD; material trade-to-last-1h-close displacement also forces HOLD.
- [x] All 1h/4h/1d candle finality decisions use Binance server time; strict interval-width, close-boundary, ordering, gap and alignment checks reject invalid series. No local-clock fallback authorizes BUY/SELL.
- [x] BUY stop is below verified trade price and SELL stop above it; target levels are positive and directionally valid. Current illustrative levels use 1.5x/3x 4h ATR.
- [x] Funding context and best-bid/ask spread/top-of-book notional are displayed from one all-symbol bookTicker request per refresh (documented IP weight 5); spread event freshness is checked against Binance server time. Full order-book depth is not connected, and spread remains context only.
- [ ] Add validated low-liquidity/spread gating only after a documented threshold and out-of-sample evaluation; do not invent a threshold. Never mix Spot and Futures or quote currencies.
- [ ] HOLD reasons cover insufficient candle history, conflicting trends, low relative volume, stale/missing/future trade, price gap, unavailable indicators and provider errors; add explicit spread/liquidity reasons once those inputs exist.
- [x] Show source/venue, quote currency, last completed 1h/4h/1d candle times, latest trade event and browser receipt time, trade age, stop and target references. Live exchange reachability still needs browser verification.
- [x] Evidence score is visibly disclosed as a heuristic, not probability or win rate. Directional signals fail closed when mandatory evidence is missing.
- [ ] Historical out-of-sample performance is not validated; see Step 5.

### Step 5 — Historical backtesting and performance validation (P0)
- [x] Add a local-only deterministic evaluator for Binance USD-M Futures using contiguous completed 1h/4h/1d candles and exact-symbol historical Futures trade events; reject other venues and incomplete/future inputs. No market data is fetched or uploaded by the harness.
- [x] Prevent look-ahead in the evaluator with a chronological 70% warmup / 30% holdout, event-time cutoffs, next-hour-open entries, gap-invalidated entry skips, duplicate/gap/alignment rejection and stop-first same-bar ambiguity handling. Historical exchangeInfo/delisted-contract data is still needed to address survivorship bias.
- [x] Add configurable per-side fees/slippage, fixed risk sizing, non-overlapping positions and maximum holding period. [ ] Funding, exchange fee tiers, spread/depth impact and liquidation/margin effects are not yet modeled; do not interpret the defaults as actual account costs.
- [ ] Extend the single chronological holdout to walk-forward tests across bull, bear and sideways regimes and multiple historically eligible symbols.
- [x] Produce a versioned report schema with sample count, signal frequency, win/loss distribution, win-rate and expectancy uncertainty intervals, expectancy, drawdown, profit factor, holding time, planned reward/risk and trade details. No empirical performance report exists yet.
- [x] Compare with HOLD and an unlevered price-only buy-and-hold reference; the baseline is explicitly not exposure-matched to the risk-sized strategy.
- [x] Version the strategy (futures-evidence-v1), report schema, exchange/symbol, candle counts, trade-event count and source as-of timestamp. Do not claim profitability or calibrated probability.
- [ ] Obtain a legally usable, representative historical Futures candle + aggTrade dataset, run the evaluator, review data coverage/survivorship and publish the first empirical report. Synthetic fixtures are test mechanics only, not market performance.

### Step 6 — Research data expansion and provenance (P1)
- [x] Define the read-only ChatGPT/MCP data contract, tool shapes, source/freshness envelope, cache rules and access controls in docs/CHATGPT_MARKET_DATA_INTEGRATION.md. [ ] Implement/connect it only after provider rights and connector availability are cleared.
- [x] Inventory existing API coverage: paginated CoinLore global catalogue/search, on-demand asset profiles, CoinPaprika Top 100 with labelled CoinLore fallback, and separate Binance/Coinbase/Bybit/Kraken venue adapters. See docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md.
- [x] Audit the existing optional Top 10,000 collector: 100 sequential pages, about 1 request/second, daemon-thread refresh, process-local five-minute cache, no durable storage or automatic schedule. Do not start it until data rights and a persistence design are approved.
- [ ] Establish a dedicated ChatGPT/MCP integration with explicit schema, source/venue/time/freshness metadata, access controls and verified deployment. Current API routes are not an always-connected ChatGPT data source.
- [x] Inventory the current free/public global-asset, derivatives, DeFi and on-chain provider options, quotas, timestamps, coverage, cache/persistence behavior and licensing conflicts in docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md. No reviewed zero-cost provider currently clears broad coverage plus public/ChatGPT redistribution rights.
- [ ] Keep CoinLore aggregate profile data separate from Binance Futures venue data.
- [ ] Add derivatives metrics (funding, open interest, basis, taker flow and order-book context) only with explicit venue, quote, event time and freshness.
- [ ] Evaluate DeFi TVL/protocol and on-chain metrics as separate evidence families; document chain/asset mapping and methodology.
- [ ] Prefer free endpoints and existing Free-tier resources; no paid APIs, subscriptions, paid databases, proxies or hidden recurring cost.
- [ ] Add provider adapters with bounded concurrency, cache, Retry-After and explicit partial/unavailable states.

### Step 7 — Reliability, mobile and accessibility (P1)
- [x] Implement an accessible mobile navigation drawer with labelled open/close controls, aria-expanded/aria-controls, backdrop dismissal, Escape handling and focus return to the menu trigger; add visible keyboard focus indicators for buttons, links and form controls.
- [x] Add responsive Global Coin Search controls, horizontally scrollable coin tables contained within the panel, and single-column market movers on narrow screens.
- [ ] Test desktop and actual iPhone/Safari at real device sizes, including keyboard/touch interactions and page-level overflow.
- [ ] Test offline, 429, 451, 5xx, timeouts, stale data, partial profile sections and API cold starts.
- [ ] Keep source and last-updated labels visible; do not label cached or aggregated values as live-verified.
- [ ] Ensure accessible labels, focus states, contrast, semantic headings and keyboard-operable chart controls.
- [ ] Bound request concurrency and avoid per-minute refresh storms; validate against the existing load/capacity audit.

### Step 8 — Licensing, security and operations (P0 release gate)
- [ ] Keep the project strictly non-commercial: no ads, sponsorship, paid signals, affiliate compensation, monetization or resale.
- [ ] Binance API Market Data Terms v1.0 (updated 2026-12-04) grant CC BY-NC-SA 4.0 non-commercial use; §4.1 permits personal non-production historical backtesting, while §4.3 prohibits hosting datasets or derivative real-time/historical feeds. This supports the local-only backtest harness, not a public hosted ChatGPT feed. Written clarification is required for any broader hosted use.
- [ ] Preserve visible Binance attribution and the same CC BY-NC-SA 4.0 license on any redistributed derivative work; never imply Binance endorsement.
- [ ] CoinLore's current API documentation says personal/commercial website use with attribution and roughly one request/second is allowed, but its separate Terms of Use §4 prohibit automated bots/data mining/scraping and §6 prohibit copying/redistribution or commercial use without express written consent. Treat both automated refresh and public exposure as unresolved; obtain written clarification before continuing automated collection or exposing CoinLore-backed search/profile data.
- [ ] CoinPaprika Free is personal-use only (20,000 calls/month per IP, up to 2,000 assets, roughly 10-minute refresh); customer-facing redistribution requires Enterprise. No paid plan is authorized. Do not assume non-commercial intent alone clears public display.
- [ ] Verify API CORS, route budgets, cache isolation, input validation and that no API keys/secrets are embedded in browser code.
- [ ] No exchange account endpoints, credentials, order placement or automated execution.

### Step 9 — Production release verification (P0)
- [ ] Review and merge the feature PR only after exact-head CI passes and the diff is reviewed.
- [ ] Verify API backend deployment separately; its Render auto-deploy is disabled.
- [ ] Merge to `website` only after licensing/access gates are satisfied; this triggers Render auto-deploy.
- [ ] Verify exact deployed commit, Render deploy logs, homepage, global search, multiple asset profiles, charts, Futures signal states and data-source disclosures.
- [ ] Verify the user's actual Nepal network can reach Binance; never bypass HTTP 451 or other regional restrictions.
- [ ] Record deployment, test evidence, provider reachability and rollback instructions.

## Explicit boundaries

- No paid services, subscriptions, new hosted resources, proxies or recurring costs.
- No bypassing provider or regional restrictions.
- No fabricated, stale-as-live, or cross-venue-mixed values.
- No account credentials, exchange secrets, order placement or automatic trading.
- No guaranteed return or predictive certainty claims.

## Work log

| Date | Task | Evidence | Result |
|---|---|---|---|
| 2026-12-25 | Production baseline | Website branch `a7b17e5`; Render service auto-deploys from `website`; Top 10 Futures only, no global search | Existing UI and research insights verified |
| 2026-12-25 | Binance attribution | PR #3 merged as `ad61d5c32e1d5dba3dc638b07d58bad14673088f`; Render deploy `dep-dcmqe88m7kps73fhcuu0` | Deploy triggered; verify final live state |
| 2026-12-25 | API dependency audit | API repo main contains global search and coin profile endpoints; API Render service Free, `autoDeploy=no` | Static website integration and API deployment remain open |

**Rule for future sessions:** Start with Step 1 and continue sequentially. Before each task inspect current branch, live Render deployment and exact source. After each task run tests, audit diff, update this checklist and handoff, then proceed.


## Global search integration work log — 2026-12-25

- Website PR #4: https://github.com/subediujwal/New-research/pull/4.
- Feature branch: `feat/global-coin-search-integration`.
- Exact-head commit: `e8efd94c3df975e83d1b0cfeac33738e0fdbef42`.
- CI run [51685927157](https://github.com/subediujwal/New-research/actions/runs/51685927157) passed: UI audit passed, research-engine tests passed, TypeScript/Vite production build passed.
- The React search UI calls the existing global catalogue API and opens the existing API-served full asset profile. The API service currently lacks CORS for the static-site origin.
- API CORS PR #85 is open. GitHub Actions on the private API repository has repeatedly failed before runner allocation (`runner_id=0`, no steps/logs), including retries; no CORS test execution is claimed yet. Keep PR #4 unmerged until CORS is merged/deployed and browser smoke tests succeed.


## 2026-12-25 — Market movers and Market search integration (PR #5)

- PR: https://github.com/subediujwal/New-research/pull/5
- Branch: `feat/market-movers-and-search`, based on the Global Coin Search implementation branch and retargeted to `website` for the repository's required CI workflow.
- Exact tested head: `8ee45d719404feb82d512b7618c70817e19f52b6`.
- First CI run `51711515216`: `npm test` passed; `npm run build` caught a TypeScript inference error for the eligible-symbol Set. Corrected by explicitly typing `Set<string>`.
- Second exact-head CI run `51711595373`: **passed**. npm install, `npm test`, and `npm run build` all passed. No production smoke was run because this was a pull-request event.
- Added pure `rankMarketMovers` helper. It ranks the full exchangeInfo-eligible USDT perpetual ticker set by 24h percentage change, separates positive and negative moves, rejects malformed/non-finite/zero-price/missing-volume records, deduplicates symbols, excludes non-eligible contracts/stablecoin bases, uses deterministic tie-breaks and caps each list at ten.
- Market now displays separate Top 10 Gainers and Top 10 Losers panels with base/contract symbol, price, 24h change, quote volume, Binance Futures source, latest successful receipt time, and a retained-snapshot warning after refresh failure.
- Binance Futures exchangeInfo supplies asset symbols, not canonical display names; the UI explicitly discloses that it does not guess coin names.
- Existing Global Coin Search is now rendered inside Market above the mover panels; it is no longer a separate top-level navigation item.
- Automated tests cover ordering, ties, duplicates, empty responses, list cap, zero/invalid price, missing volume, non-finite change and eligible-symbol filtering.
- Still open: API CORS code is not yet deployed to the Free Render API service; no live browser-origin search verification, iPhone layout verification or production deployment has occurred. PR #5 remains draft. Do not merge/deploy until API CORS and licensing/access gates are satisfied.


## 2026-12-25 — Market movers, integrated search and technical-analysis candle integrity

- PR #5: https://github.com/subediujwal/New-research/pull/5; branch `feat/market-movers-and-search`; exact tested head `eb8abe79276208466e4c03dfcb015a57f39f2d80`.
- CI run `51711981758` passed npm install, npm test and npm run build. The first mover build run exposed a TypeScript Set inference issue; it was fixed before the passing run.
- Top 10 Gainers/Losers are calculated from the full eligible Binance USDⓈ-M USDT perpetual ticker response using 24h percentage change. Invalid/missing/non-finite price/change/volume, zero prices, duplicates and non-eligible symbols are rejected; ties use quote volume then symbol; lists cap at ten. Source and receipt time are disclosed. Binance exchange metadata does not supply canonical coin names, so names are not invented.
- Existing Global Coin Search is embedded inside Market; it is no longer a separate navigation workspace. API CORS and deployment remain prerequisites for live browser search.
- Technical-analysis candle parser now requires interval milliseconds and rejects misaligned open times, incorrect Binance close boundaries, gaps, duplicates, out-of-order data and malformed rows. 1h/4h/1d paths pass their exact interval widths. Regression tests cover gap, alignment and close-time failures.
- The existing feature branch also includes completed 1d confirmation and a fresh same-symbol Futures trade check; these still require live exchange/browser verification.
- No production smoke test ran for the PR event. PR #5 remains draft and no production deployment occurred.
- API PR #90 separately hardens the public Technical Analysis and Hourly Analysis routes; its private-repository Actions run failed before runner allocation. See API repo PR #90 and `docs/research/TECHNICAL_ANALYSIS_HOURLY_AUDIT_2026-12-25.md`.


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


## 2026-12-25 — PR #5 latest exact-head verification and licensing status

- Current PR #5 head: ff6b81724ec7aa2c40cc41815764f44c7e076f20. Exact-head GitHub Actions run 51715560250 passed npm install, npm test and npm run build.
- Earlier runs 51714346752, 51714359585 and 51714413377 failed because the audit script expected a specific Hourly Analysis schedule-pause phrase that was absent from the UI copy. The UI disclosure/test was corrected; the latest exact-head run passed.
- The hourly archive workflow is still manual-only; schedule paused until API PR #90 is tested, merged, separately deployed with authorization, and a manual archive run confirms eligible Binance Spot candles.
- CoinLore public display, CoinPaprika public distribution, and Binance public live-feed hosting remain licensing release gates. No production deployment or browser/iPhone smoke test occurred.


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


## 2026-12-25 — Hourly Analysis final UI verification

- Exact tested source/test head `c31754f63f7f092f80f901ec5a702e01c3f9cd9e`; GitHub Actions run `51714926807` passed npm install, npm test and npm run build.
- UI only labels the last completed candle close and completed candle count when those exact metadata fields exist; it no longer substitutes a candle open time or total candle count.
- Hourly archive remains manual-only and the cron is paused until API PR #90 passes full tests and is deployed with exchange-server-time verified completed candles.
- No production browser smoke, provider probe, iPhone verification or Render deployment was performed.


## 2026-12-25 — Signal methodology documentation audit

- README was stale: it described only 1h/4h rules and did not mention the 1d trend, 30-second latest-trade gate, price-alignment threshold, 4h ATR risk levels or the actual RSI-based heuristic score. It now documents the current implementation, including the simple-average RSI/ATR smoothing (not Wilder), and explicitly states that no walk-forward/out-of-sample backtest has been completed.
- Added source-audit assertions to keep the README methodology synchronized with the signal engine.
- Current unimplemented Step 4 inputs: best-bid/ask spread, order-book depth and explicit low-liquidity gating. Funding rate is context only and is not part of the signal.
- Do not treat current BUY/SELL conditions as validated predictions or profitable signals; Step 5 backtesting remains a P0 blocker.


## 2026-12-25 — Best-bid/ask spread context added

- Added one all-symbol Binance USD-M Futures bookTicker request per 60-second refresh. Official Binance documentation specifies IP weight 5 when the symbol parameter is omitted; this is more efficient than ten separate per-symbol requests.
- Added validation for exact symbol, positive bid, ask >= bid, non-negative bid/ask quantities, event timestamp and 60-second freshness against Binance server time.
- Displayed spread in basis points, bid/ask, top-of-book bid/ask notional, exchange event time, browser receipt time and freshness status in the Market/detail views.
- Added unit tests for fresh, stale, mismatched-symbol, crossed/invalid and unavailable book snapshots. Spread is contextual only and does not gate BUY/SELL until a threshold is validated by backtesting.
- Full order-book depth, OI, basis and taker-flow remain unconnected.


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
- CoinGecko Demo currently provides 10,000 calls/month and 100 calls/minute with freshness from 60 seconds, but its licensing guidance says Demo does not grant commercial rights; redistribution requires custom rights, and AI/MCP integrations do not change the required licence. Current licenses do not permit AI model training or public dataset creation; caching/retention is also plan-dependent. Do not switch the public site or expose a ChatGPT feed from Demo without written confirmation that this exact non-commercial website + server-side AI-inference path is allowed. Sources: https://www.coingecko.com/en/api/pricing, https://support.coingecko.com/articles/1043089972-what-are-the-differences-between-commercial-and-custom-licenses, https://www.coingecko.com/en/api_terms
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


## 2026-12-25 — Offline Futures backtest harness (Step 5 partial)

- Added src/backtest-engine.js, a local-only chronological holdout evaluator that calls the existing buildFuturesResearch rules on completed 1h/4h/1d Binance USD-M Futures candles and exact-symbol historical Futures trade events. It requires exchange=binance_futures; cross-venue and cross-symbol inputs are rejected.
- Added strict source dataAsOfTime handling: unfinished/future candles and events at/after the snapshot cutoff are rejected. A candle-only dataset cannot pass the live latest-trade gate; no synthetic trade is fabricated by the production evaluator.
- Entry is at the next 1h open. Gap-invalidated entries are skipped. If stop and target are both touched in one 1h bar, the stop is assumed first. The harness supports configurable per-side fees/slippage, fixed fractional risk, no overlapping positions and a maximum holding period.
- Reports include exchange/symbol, source as-of time, input candle/trade counts, strategy/schema version, buy/sell frequency, trade count, win/loss/breakeven, Wilson win-rate interval, expectancy and approximate interval, profit factor, drawdown, holding time, planned reward/risk, trade details, HOLD and unlevered buy-and-hold baselines. The buy-and-hold reference is explicitly not exposure-matched.
- Added scripts/run-backtest.mjs and docs/BACKTESTING.md. Inputs/outputs stay local; the CLI does not fetch or upload market data. The CLI requires explicit Binance USD-M aggTrades provenance and refuses synthetic fixtures; synthetic events are enabled only in unit tests. npm test includes a synthetic mechanics suite.
- CI run 51718045461 passed npm install, npm test and npm run build on commit 38bf766ff585e360ae7aa37c9814cc24e4581026. Runs 51718228886 and 51718327700 failed on a stale audit regex after the source contract was strengthened to require explicit aggTrades provenance; the audit was corrected. Exact code-head run 51718624807 passed npm install, all npm tests and the TypeScript/Vite build on commit 81141daacdbbb0a81b42eb66adfb4a74e5087e04. Production smoke and Binance provider probe were skipped for the PR event. Subsequent commits update only project documentation/PR metadata.
- Step 5 remains partial: no licensed historical trade tape or representative candle dataset is bundled, so no empirical metrics, walk-forward regime comparison, survivorship audit or profitability conclusion has been produced. Funding, exchange fee tiers, spread/depth impact, liquidation and margin effects are not modeled.
- No production deployment, API deployment, paid resource, data download or trading action occurred.


## 2026-12-25 — Backtest engine exact-head verification and remaining scope

- Frontend PR #5 source/test head `81141daacdbbb0a81b42eb66adfb4a74e5087e04` passed Actions run `51718624807`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- The offline backtest evaluator now requires `exchange=binance_futures`, `tradeTapeSource=binance_futures_aggTrades`, same-symbol/same-venue event records, integer `dataAsOfTime`, and completed contiguous 1h/4h/1d candles. The cutoff is applied to every timeframe; unfinished/future candles, future trade events and cross-venue data are rejected. The local CLI refuses synthetic fixtures; synthetic data is test-only.
- The engine uses chronological holdout, next-hour-open entry, stop-first same-bar handling, fees/slippage, bounded risk, confidence intervals and buy-and-hold reference. It is not yet wired into the website UI and requires a real licensed historical aggTrades/candle dataset before empirical output can be generated.
- Backtesting remains partial: no walk-forward/regime evaluation, survivorship-complete universe, funding, liquidation/margin, exact fee tiers or spread/depth impact. Synthetic test results are not strategy performance. No profitability claim is supported.
- Current PR branch has documentation-only commits after the tested code head. Keep draft; no production smoke, live browser/iPhone verification or deployment has occurred.


## 2026-12-25 — Exact latest Global Market Coin PR verification and licensing review

- Latest code head before subsequent documentation-only record updates, a53724fc9ff3683c02402fc0fcb3b3ab7f9664ce, passed GitHub Actions run 51719040640: npm install, npm test and npm run build all succeeded. Production homepage smoke and Binance provider probe were skipped because this was a pull-request event.
- This exact head includes Global Market Coin navigation, paginated Global Coin Search, the local-only Futures backtest engine/CLI/tests, provider source-contract assertions, and the global market data architecture/licensing documentation.
- Reviewed the existing API Top 10,000 collector: 100 sequential pages at roughly one request/second, daemon-thread refresh, process-local five-minute cache, no persistent store or automatic schedule. No refresh was started. Paginated catalogue/search and on-demand profiles are sufficient for broad discovery; a 10,000-asset continuously live stream is unnecessary.
- Current API provider rights remain unresolved: CoinLore API documentation claims attributed website use but its separate ToS §6 prohibits copying/redistribution without express written consent; CoinPaprika Free is personal-use only and Enterprise is required for redistribution; CoinGecko Demo has 10k monthly calls but no commercial rights, custom rights are required for redistribution and AI integrations do not change licensing; Binance API Market Data Terms §4.3 prohibit hosting datasets or derivative live/historical feeds while §4.1 permits personal non-production historical backtesting. DefiLlama terms also restrict copying/republishing without permission. See docs/GLOBAL_MARKET_DATA_ARCHITECTURE.md.
- Step 5 is only partially complete: the evaluator is implemented and tested with synthetic mechanics fixtures, but no licensed real historical trade tape/candle dataset has been supplied. No empirical performance report or profitability claim exists. Walk-forward/regime tests, survivorship coverage, funding, actual fee tiers, spread/depth impact and liquidation/margin remain open.
- Production release remains blocked by provider rights, API CORS deployment, backend PR #90 exact-head verification, live browser/iPhone smoke tests and explicit release approval. PR #5 remains draft. No merge, deployment, paid resource or provider-data collection occurred.


## 2026-12-25 — Mobile navigation accessibility fix

- Source review found the mobile stylesheet hid the fixed sidebar at <=700px but the React app did not render the menu/close controls; navigation was therefore unreachable on narrow screens.
- Added a stateful mobile drawer, labelled menu and close controls, aria-expanded/aria-controls, backdrop dismissal, Escape-to-close, focus return to the menu trigger and CSS visibility handling while closed.
- Added source-contract assertions for the mobile controls, Escape handling and hidden/visible CSS states. The Global Coin Search table remains horizontally scrollable within its own panel and market movers stack on narrow screens.
- Physical iPhone/Safari testing is still outstanding; do not claim mobile verification until performed.


## 2026-12-25 — Mobile navigation exact-head CI checkpoint

- Mobile navigation implementation and regression checks passed exact code-head Actions run 51719282542 on commit db9f229ffe14350f0569e6027e3398aabe8b1d48: npm install, npm test and npm run build succeeded.
- The workflow skipped production homepage smoke and Binance API availability probes for this pull-request event. Later commits 16a95501c7ae42e62b883f8dd7e488af0e5d66a3 and 5e33e1a77641bf9817a4bf89397e66f509762d39 update checklist/handoff only.
- The mobile drawer now has labelled open/close controls, expanded state, backdrop, Escape handling and focus return; physical iPhone/Safari and real-device overflow verification remain open.


## 2026-12-25 — Keyboard focus visibility

- Added a consistent :focus-visible outline for buttons, links, inputs and textareas, and added a UI audit assertion so keyboard focus remains visible across the Global Market Coin workspace.
- Latest exact-head CI is pending for the mobile navigation + focus-visible changes; physical iPhone/Safari verification remains outstanding.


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


## 2026-12-25 — Home feed navigation exact-head CI passed

- GitHub Actions run `51722663753` completed successfully on the Home signal-card code commit `f0c5cbb119549cf74d62ffa472ab5cdda5c13ce3`. The build job completed `npm install`, `npm test` and `npm run build` successfully.
- Follow-up documentation/handoff head `e7c5e3559d54d5a52aedfc38aeccf05ba763d540` also passed Actions run `51722709087`, including the same install, test and build steps.
- The workflow skipped the production homepage/audit-catalogue smoke test and Binance Futures API availability probe for this pull-request event. This does not verify the deployed website or live provider connectivity.
- PR #5 remains draft and unmerged. Provider redistribution/automation rights, API deployment/CORS, production release approval, and live desktop/iPhone browser verification remain release gates. No deployment, merge, paid resource or trading action was performed.


## 2026-12-25 — Cross-repository release gate recheck
- Frontend workflow run `51723128568` completed successfully on the latest frontend docs/handoff head; `npm install`, `npm test` and `npm run build` all passed. Production homepage smoke and Binance API probe were skipped on this PR event.
- Backend API PR #90 remains draft. Latest backend push run `51723397788` failed before any job steps: GitHub returned `steps: null`, an empty steps list, and no downloadable logs (`BlobNotFound`). This is not a pytest assertion failure and no backend tests are verified. Do not rerun until private-repository Actions quota/overage costs are known; no spending is authorized.
- Backend source review remains static only. Exact-origin CORS code and fail-closed exchange-server-time handling exist in the backend feature branch, but the deployed Render API is not verified to contain them.
- Rechecked current CoinLore Terms of Service (last updated Dec 21, 2025): §4 disallows automated bots/data mining/scraping; §6 prohibits copying/redistribution without express written consent. See https://dev.coinlore.com/terms-of-use. Global Market Coin automated/public catalogue use remains blocked pending written consent or a replacement source with clear rights.
- Rechecked Binance API Market Data Terms updated Dec 4, 2026: the licence covers non-commercial research but separately restricts hosting datasets and derivative real-time/historical feeds. See https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf. Direct-browser collection and public display of derived signals need careful scope confirmation; non-commercial intent alone is not a blanket redistribution grant.
- PR #4 is the older standalone Global Coin Search integration. PR #5 is the consolidated Home-first release candidate and includes the directory as secondary navigation; a comment was added to PR #4 advising against independent merge.
- No provider was contacted, no data was bulk-collected, no Actions retry was started, no paid resource was created, and no production deployment or merge occurred.


## 2026-12-25 — Global asset provider replacement and AI-feed rights gate

- Frontend Global Market Coin directory and research source panel now identify CoinGecko, link the official API attribution page, disclose aggregated/non-exchange data, and surface provider market-data failures. Exact frontend head `304352f32d643a311ab7a48eeb395a7d28403fa8` passed Actions run `51726694561`: `npm install`, `npm test`, and `npm run build` succeeded. PR-event production smoke and live Binance probe were skipped.
- Backend PR #90 replaces the global directory, Top 100, and asset profile API routes with the CoinGecko adapter; profile IDs are CoinGecko slugs. The legacy CoinLore Top 10,000 collector/status/refresh routes return HTTP 410. The API dashboard and regression tests were updated. Backend exact-head CI remains blocked before runner steps (`steps: null`); no full pytest, import, or complete JavaScript syntax run has succeeded. Targeted local syntax checks passed only for isolated modified snippets.
- **AI-feed rights:** CoinGecko's official API FAQ says standard plans require prominent attribution for public display but do not grant redistribution/syndication of API access; a public machine-readable feed for third-party AI retrieval requires a custom license. A free Demo/keyless key does not grant that right. Coin Metrics Community API offers CC-licensed non-commercial data and real-time reference-rate frequencies, but its official Master Terms §5.2(ix) expressly restrict AI-system use of data in Services; the interaction with the Community license is unclear. Neither provider is approved for this ChatGPT-facing public feed without written clarification/permission.
- Binance API Market Data Terms (4 Dec 2026) prohibit hosting datasets/derivative feeds and do not contain the AI-processor exception from separate Vision Dataset Terms. Do not conflate the two agreements. CoinCap, CoinPaprika, CoinLore, and DefiLlama have not been cleared for public AI-feed redistribution.
- Render state was inspected read-only: API service is on `main`, auto-deploy off, live commit `b59541ace443f72e92504773c18f96427c7bc421`; static site is on `website`, auto-deploy on, live commit `ad61d5c32e1d5dba3dc638b07d58bad14673088f`. Neither feature PR is live.
- Both PRs remain draft/unmerged; no deployment, paid service, API key, provider outreach, or trading action occurred. Do not merge/deploy until backend tests execute and provider rights are cleared for the intended ChatGPT data path.
