# Live Website Research Audit — 2026-12-25

## Scope and evidence

Read-only audit of the deployed React + TypeScript dashboard in `subediujwal/New-research`, branch `website`, including README, `src/App.tsx`, `render.yaml`, the GitHub Actions workflow, and Render deployment history.

- Inspected source commit: `6c5b9a6ea078222364de2eab1d83816f6f79ce21`.
- Render static service `new-research-market-dashboard`: latest deploy `dep-dcmlqdm6927c738m8jag`, status live, commit `6c5b9a6...`.
- Latest website build/smoke CI run `51639194437` completed successfully.
- The site is intentionally deployed from this repository's `website` branch. Render auto-deploy is enabled for that branch. This report is committed on a separate audit branch to avoid triggering production deployment.
- The frontend calls Binance USDⓈ-M Futures public REST endpoints directly at `https://fapi.binance.com/fapi/v1`; it does not currently call the separate `crypto-live-data-network-api` service.
- The site is read-only: no private account access, API key, order placement, or trading execution was found.

## Existing functionality found in source

- Discovers trading USDT perpetual contracts and excludes configured stablecoin bases.
- Ranks eligible contracts by 24-hour Futures quote volume and displays the top ten.
- Retrieves public premium-index/funding context and 1-hour/4-hour candles for ranked contracts.
- Calculates EMA20, EMA50, RSI(14), ATR(14), relative volume, a 4-hour trend filter, heuristic score, and illustrative ATR stop/target references.
- Displays a dashboard table and opens a selected top-ten contract in a separate tab.
- The detail view renders an hourly candlestick chart and methodology/risk notes.
- Refresh is scheduled every 60 seconds and can also be triggered manually.

## Findings

### W-01 — Indicators use the newest returned candle without checking finality

The kline mapping keeps open time, OHLC and volume but discards Binance's candle close time. The signal engine calculates EMA, RSI, ATR and relative volume using the final array element. The newest returned kline can still be forming, so the displayed signal can change intrabar and is not explicitly based on completed bars. Both 1-hour and 4-hour series have this issue.

**Required fix:** preserve candle close time, determine completion against a trusted current time, and calculate signals only from completed bars. If insufficient completed history remains, return an explicit unavailable state.

### W-02 — Signal methodology copy is inconsistent

The detail-page methodology says the volume threshold is at least 0.85× the previous 19-hour average, then later says at least 1.0×. The actual code uses `ratio >= 1`; README also describes volume at least equal to the previous 19-candle average.

**Required fix:** use one canonical, tested methodology definition across the dashboard, detail page and README. Do not change the signal rule just to make copy match without a reviewed research decision.

### W-03 — Refresh failures discard the last good market snapshot

The refresh handler sets `coins([])` on any failed request and updates the displayed refresh timestamp in `finally`, even when the attempt failed. This removes useful last-known data and makes the timestamp ambiguous.

**Required fix:** preserve the last successful snapshot, distinguish last attempt from last successful update, and visibly mark retained data stale/unavailable after a failed refresh. Never label retained values live.

### W-04 — Periodic refreshes can overlap

A 60-second interval calls the asynchronous refresh function without an in-flight guard. The busy state disables the button but does not stop the timer from starting another refresh while the previous request is still running. Slow responses can overlap and race.

**Required fix:** add an in-flight/request-generation guard, cancel obsolete work where practical, and prevent an older response overwriting a newer snapshot.

### W-05 — Deep-linked coin profiles depend on the current top-ten list

The detail page resolves the selected contract only by searching the `coins` array populated by the top-ten refresh. It does not fetch the selected symbol directly. If the symbol falls out of the top ten, an older link is opened, or the top-ten request fails, the profile can remain on its loading message indefinitely.

**Required fix:** fetch the validated requested symbol directly on the detail route. The top-ten list should be a discovery surface, not the source of truth for an individual profile.

### W-06 — Research notes and audit publication are placeholders

The Research notes tab says persistent storage is a future module. No generated audit report, publication history, report export flow, or persistent research-note feature is implemented in this website. Storing documentation in GitHub is not the same as a website feature that generates and publishes reports.

**Required fix:** define a versioned report schema and explicit report-generation action; publish only through a reviewed, no-cost workflow with provenance, generated-at timestamps, source coverage, stale/partial states, methodology version and audit history. Never put a GitHub write token in browser code or add paid storage.

### W-07 — Automated tests do not cover research correctness

The current workflow performs TypeScript compilation/Vite build and a homepage HTTP smoke check. It does not test indicator calculations, candle finality, signal thresholds, stale-state behaviour, request overlap, deep links, or report publication. The Binance probe is informational and continue-on-error, so a successful build does not prove provider access from the user's network.

**Required fix:** extract pure research calculations and add deterministic tests for incomplete candles, insufficient history, missing/null provider fields, 429/451/5xx responses, stale last-good snapshots, request races, and deep links. Keep provider availability tests separate from deterministic CI.

### W-08 — Direct browser-to-provider access has operational limitations

The dashboard sends several concurrent public requests directly to Binance each minute: exchange metadata, 24-hour ticker, premium index, and 1h/4h candles for each ranked contract. Region restrictions, CORS/network failures, 429 throttling, provider changes and user-network availability can interrupt the workflow. Broader Retry-After and partial-response behaviour is not demonstrated by tests.

**Required fix:** retain source labels and visible failure states; use bounded concurrency/backoff; evaluate a free server-side proxy only if it avoids browser secrets, paid services and uncontrolled provider load.

## Release and verification boundaries

- A successful TypeScript/Vite build and homepage smoke test prove buildability and homepage reachability from the GitHub runner; they do not prove Binance market-data access from the user's region or signal correctness.
- The Render static site is live at the inspected commit, but direct browser rendering and actual live market-data payloads were not verified in this audit.
- Render auto-deploys pushes to `website`. Do not merge or push runtime changes to that branch until changes pass CI and the owner explicitly authorizes production deployment.
- No code, Render configuration, environment variables, secrets, paid resources, trading capability or production deployment changed during this audit.

## Recommended implementation order

1. Correct candle finality and test signal calculations using completed bars only.
2. Correct methodology copy and bind visible thresholds to the tested calculation contract.
3. Preserve last-good data, implement explicit stale/error states, and prevent overlapping refreshes.
4. Make detail pages fetch their selected symbol directly.
5. Add deterministic research-engine, provider-failure and frontend regression tests.
6. Define and implement report generation/publication with source provenance and audit history using reviewed free infrastructure.
7. Verify in a real browser on desktop and iPhone/Safari; record actual network/provider observations separately from CI.
8. Publish a new dated audit report after each material implementation step.

## Current status

**Baseline status at the original source commit 6c5b9a6:** the findings below were open when the initial read-only audit was performed. Follow-up implementation and production deployment have since addressed the core correctness and report-discovery work. The final disposition section at the end of this report supersedes the historical pending/initial-status notes that follow.


## Follow-up implementation review — 2026-12-25

The existing pull request [#1 — Make live Futures research visible and auditable](https://github.com/subediujwal/New-research/pull/1) was inspected after this audit. It already addresses part of the findings on a separate working branch, so those changes are not duplicated here.

- **W-02 methodology copy:** corrected in PR #1 to consistently describe the implemented 1.0× relative-volume threshold. Pending merge/deployment.
- **W-03 stale snapshot handling:** PR #1 retains the last successful snapshot after refresh failure and separates the last successful browser receipt time from the last refresh attempt. Pending merge/deployment.
- **Research visibility:** PR #1 replaces the empty Research notes placeholder with a visible Research insights matrix, adds market breadth/movers/funding/RSI observations, and turns Data sources into an endpoint/status/provenance view.
- **W-07 test coverage:** PR #1 adds a source-level UI audit and runs `npm test` plus `npm run build`; the latest completed PR verification run `51676154784` passed. This still does not test completed-candle finality, indicator mathematics, stale/race handling, deep links, or report publication.
- **Still outstanding:** W-01 candle finality; W-04 overlapping refresh protection; W-05 direct-symbol detail loading; W-06 actual report generation/publication; and broader W-08 provider throttling/backoff/fallback behaviour.
- PR #1 is open and not merged. Render auto-deploys the `website` branch, so none of these changes are live yet. Do not merge without explicit production-deployment approval.



## Follow-up implementation — completed-candle research and refresh serialization

- Added a pure `parseCompletedCandles` research helper. It validates OHLCV fields and candle ranges, preserves close times, and excludes any candle whose close time is not earlier than Binance server time.
- The dashboard now fetches `/fapi/v1/time` and uses that server clock for both 1h and 4h signal inputs. Insufficient completed history is rejected rather than silently producing a signal.
- The individual profile shows the last completed 1h and 4h candle close times; the Data Sources view explains the clock and finality rule.
- Added a refresh in-flight guard so periodic refresh ticks cannot overlap an outstanding request.
- Added deterministic Node tests for completed-candle selection, invalid OHLC rejection and invalid server time; wired them into `npm test`.
- These changes are on PR #1's working branch and remain pending exact-head CI and production deployment. W-05 direct-symbol profile loading and W-06 report-generation/publication UI remain outstanding.


## Follow-up implementation — independent coin profile loading

- Added strict validation for the requested USDT perpetual symbol before constructing provider URLs.
- Detail routes now fetch the selected symbol's ticker, funding context, server time and 1h/4h candles directly. They no longer depend on the current top-ten coins array.
- Detail loading, error and retry state are separate from the overview refresh. The overview timer no longer runs on an individual detail page.
- Provider HTTP 403/451, 429 with Retry-After, other HTTP failures, invalid symbols and insufficient completed candle history now produce visible profile errors rather than an endless loading message.
- Added deterministic symbol-validation tests and source-level checks for direct symbol fetching.
- W-05 is addressed in the PR branch, pending exact-head CI and production deployment. W-06 report-generation/publication remains a separate product decision and is not yet implemented.


## Follow-up implementation — website audit report catalogue

- Added a dedicated Audit reports workspace to the dashboard navigation.
- Added a versioned static manifest at `public/reports/index.json` with links to dated Markdown audits in `docs/audits/`.
- The UI validates the manifest shape, displays report date/title/summary, and opens the versioned GitHub report in a separate tab. Invalid or unavailable manifests show an explicit error.
- No GitHub write token, API secret, paid database, or new hosted service is used. Report authoring/review remains a GitHub change; the site exposes the published report catalogue after the website branch is updated.
- W-06 is addressed for read-only report discovery/publication visibility. Automated report generation/scheduling is not included and remains a separate future enhancement.


## Verification update — 2026-12-25

The open website PR #1 now also contains the completed-candle filter, refresh in-flight guard, and direct-symbol profile loading. The last item was added in commit `5832d8223d1bb15f9ae199f3d2edc0e5eba356b4`.

- W-01 completed-candle finality: implemented on the PR branch with Binance server time and deterministic helper tests.
- W-04 overlapping refresh: implemented on the PR branch with a shared in-flight guard.
- W-05 deep-link profile loading: implemented on the PR branch so a validated symbol loads independently of the current top-ten list.
- Exact-head GitHub Actions run `51677933855` passed on `51a32d55398b8d2e64870c800e6db44946e4ba62`: `npm test` and `npm run build` succeeded. Production homepage smoke and Binance probe were skipped on this pull-request run.
- PR #1 remains open and unmerged. Render auto-deploys the `website` branch, so these fixes are not yet live.

Still outstanding: explicit report generation/publication (W-06), broader provider failure/backoff coverage, privacy-safe traffic/latency telemetry, shared market-data caching, and controlled concurrency tests.

## Live provider availability probe — 2026-12-25

The latest production-branch workflow run 51639194437 successfully built the website and passed the deployed homepage HTTP smoke check. Its Binance USDⓈ-M Futures probe, however, received **HTTP 451** from the GitHub Actions runner for GET /fapi/v1/ticker/24hr?symbol=BTCUSDT. The workflow treats this as an expected region-restriction outcome and continues, so the green workflow is not evidence that the market-data API was available.

This runner result does not establish whether the user's Nepal network is allowed or blocked. Actual target-network market-data availability remains unverified. Do not attempt to bypass regional restrictions. If the target network receives 451, select a market-data provider and data product whose terms permit access in that region, then update the source disclosure and tests.


Independent cross-check: a read-only web fetch from this ChatGPT session successfully retrieved Binance USDⓈ-M Futures BTCUSDT 24-hour ticker data and the /fapi/v1/time endpoint on 2026-12-25, while the GitHub Actions runner received HTTP 451. This shows provider access can vary by network egress. It still does not verify the user's own browser/network in Nepal; actual target-network verification remains required.


## Additional capacity audit

The repository now includes a separate Load Capacity and Provider Budget Audit and a capacity roadmap. The published Audit reports catalogue includes that report. Its findings distinguish per-browser public Binance calls from server-side shared load and do not recommend a paid proxy or a regional-restriction bypass.


## 2026-12-25 — Data license review

The public dashboard uses Binance USD-M Futures public REST market data. Binance's API Market Data Terms (version 1.0, updated 4 December 2026) state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use and require attribution plus share-alike for redistributed derivative work. Commercial use requires a separate written license. A follow-up PR #3 adds a visible attribution/license notice and official links; it remains unmerged pending owner confirmation of non-commercial status and explicit production-deployment approval. The current live site remains unchanged until approval.


## Follow-up integration audit — 2026-12-25

### W-09 — Global Coin Search exists only in the separate API application, not this deployed React website

The live Render static site is built from `subediujwal/New-research`. Its current `src/App.tsx` exposes Overview, Research insights, Data sources and Audit reports. The Overview ranks only the top ten eligible Binance USDⓈ-M USDT perpetual contracts. There is no global asset search input or CoinLore asset profile route in this React app.

The separate `subediujwal/crypto-live-data-network` repository has `GET /api/v1/coins?search=...` and `GET /api/v1/coin-research/{coin_id}`, but this static site currently calls Binance Futures directly and does not call the API service.

**Required fix:** integrate those global-search/profile API contracts into this React app. Debounce and bound search requests, preserve provider IDs, display source/receipt timestamps and partial-data states, and open profiles separately. Do not preload a 10,000-asset directory in the browser. Keep the current Top 10 Futures overview as a compact snapshot unless measured usage justifies removing it.

### W-10 — Existing Futures BUY/SELL rule lacks fresh trade-event validation and 1d confirmation

The current `buildCoin` uses completed 1h/4h candles and Binance server time, but its reference price is `ticker/24hr.lastPrice`; the code does not independently validate a latest Futures trade event timestamp against the exchange clock. The directional rule has no 1d trend confirmation. A stale ticker or conflicting higher-timeframe context could therefore still produce a BUY/SELL label.

**Required fix:** fetch a same-symbol latest Futures trade event, validate event and receipt freshness against Binance server time, add completed 1d evidence, and fail closed to HOLD when mandatory data is missing or stale. Add deterministic tests for future/stale trades, symbol mismatch, 1d disagreement, insufficient history and invalid levels.

### Cross-repository deployment dependency

The Render API service is Free and has `autoDeploy=no`; its code must be manually deployed after the API repository PR is merged. The static site auto-deploys from the `website` branch. The API deployment and static-site deployment must be verified separately.


## 2026-12-25 — Follow-up implementation: Market movers and integrated search

PR #5 in `subediujwal/New-research` adds a deterministic, tested market-mover ranking helper and embeds the existing Global Coin Search component in the Market workspace. The lists are explicitly Binance USDⓈ-M USDT perpetual Futures (not Spot), use 24-hour percentage change, and display the latest successful browser receipt time. Invalid price/change/volume, duplicates and non-eligible contracts are rejected; stablecoin bases remain excluded by the exchangeInfo eligibility set. The UI preserves the last successful snapshot and discloses when the latest refresh reports a warning. Asset names are not inferred from exchange metadata.

Exact-head CI run `51711595373` passed `npm test` and `npm run build` at `8ee45d719404feb82d512b7618c70817e19f52b6`. Production smoke was skipped for the PR event. API CORS is not deployed, so live Global Coin Search browser access remains unverified. PR #5 is draft; no deployment.


## 2026-12-25 — Frontend Technical Analysis continuity hardening

PR #5 extends the existing research engine's completed-candle parser to require an exact interval width for 1h, 4h and 1d series. It rejects malformed rows, wrong inclusive close times, misaligned opens, gaps, duplicates and out-of-order windows instead of silently dropping bad rows and calculating indicators over a discontinuous series. Deterministic tests cover these cases. Exact-head CI run `51711981758` passed `npm test` and `npm run build` at `eb8abe79276208466e4c03dfcb015a57f39f2d80`.

The feature branch also contains the Top 10 Gainers/Losers implementation and Global Coin Search embedded in Market. No live provider/browser verification or production deployment has occurred. API PR #90 handles server-time/continuity validation for public backend Technical Analysis and corrects the Hourly Analysis cadence disclosure.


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


## 2026-12-25 — Best-bid/ask spread and top-of-book audit extension

- Added one all-symbol Binance USD-M Futures GET /fapi/v1/ticker/bookTicker request per 60-second market refresh. Binance documents IP weight 5 when the symbol parameter is omitted, versus weight 2 for each single-symbol request; one all-symbol call avoids ten separate requests.
- Validates exact contract symbol, finite positive bid, ask not below bid, non-negative bid/ask quantities, and event-time freshness of 0–60 seconds against Binance server time.
- Displays spread in basis points, bid/ask prices, top-of-book bid/ask notional, exchange event time, browser receipt time and snapshot freshness in Market and individual Futures profiles.
- Binance documentation states RPI orders are excluded from bookTicker. This is best-price/top-of-book context, not full order-book depth.
- Spread is context only and is not currently used to authorize/reject BUY/SELL. No spread threshold was invented; low-liquidity gating remains open pending documented threshold selection and out-of-sample evaluation.
- Regression tests cover fresh, stale, mismatched-symbol, crossed/invalid and unavailable book snapshots. Exact PR #5 head ff6b81724ec7aa2c40cc41815764f44c7e076f20 passed Actions run 51715560250 (npm install, npm test, npm run build).
- These changes remain in draft PR #5; no production deployment, live browser smoke or iPhone verification has occurred.


## 2026-12-25 — Hourly Analysis scope clarification

The archived Hourly Analysis view is specifically Binance Spot 1-hour candle research. It is not the USDⓈ-M Futures signal engine and does not archive Futures BUY/SELL snapshots. The archive publisher is merged in PR #6 but the hourly schedule is currently paused (manual workflow_dispatch only) until the API's exchange-server-time completed-candle gate is deployed and a manual live archive run succeeds. A separate Futures archive would require a new data-capture and licensing review; it is not claimed as implemented.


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


## 2026-12-25 — On-demand Hourly Analysis frontend checkpoint

- Frontend PR #5 exact head `33519b1c805b4b4b76af95ff464b1abe5dd0f4a7` passed Actions run `51717071456`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- Hourly Analysis now offers a user-triggered `Fetch on-demand report` action to the existing `/api/v1/research/hourly/latest` API. It has a 90-second bounded request timeout, keeps the last-good archive/report on failure, displays actual venue per market and partial-market errors, and discloses that the endpoint may return a snapshot cached for up to one hour. It does not poll automatically or force upstream refresh.
- The durable archive remains manual-only; scheduled publication is still paused pending backend exact-head tests, authorized API deployment, and provider-rights clearance.
- Global Coin Search is correctly labelled CoinLore because API `GET /api/v1/coins` and profile routes still use CoinLore. The separate CoinGecko adapter in the API repository is not wired into the active route and requires `COINGECKO_DEMO_API_KEY`; do not present it as the active source until migration and testing are complete.
- API CORS is merged in source but Render API is not deployed to that commit. CoinLore public redistribution and Binance public feed hosting remain licensing blockers. No production deployment or paid resource was used.


## 2026-12-25 — Backtest engine exact-head verification and remaining scope

- Frontend PR #5 source/test head `81141daacdbbb0a81b42eb66adfb4a74e5087e04` passed Actions run `51718624807`: npm install, npm test and npm run build succeeded. Production smoke and provider probes were skipped for the PR event.
- The offline backtest evaluator now requires `exchange=binance_futures`, `tradeTapeSource=binance_futures_aggTrades`, same-symbol/same-venue event records, integer `dataAsOfTime`, and completed contiguous 1h/4h/1d candles. The cutoff is applied to every timeframe; unfinished/future candles, future trade events and cross-venue data are rejected. The local CLI refuses synthetic fixtures; synthetic data is test-only.
- The engine uses chronological holdout, next-hour-open entry, stop-first same-bar handling, fees/slippage, bounded risk, confidence intervals and buy-and-hold reference. It is not yet wired into the website UI and requires a real licensed historical aggTrades/candle dataset before empirical output can be generated.
- Backtesting remains partial: no walk-forward/regime evaluation, survivorship-complete universe, funding, liquidation/margin, exact fee tiers or spread/depth impact. Synthetic test results are not strategy performance. No profitability claim is supported.
- Current PR branch has documentation-only commits after the tested code head. Keep draft; no production smoke, live browser/iPhone verification or deployment has occurred.
