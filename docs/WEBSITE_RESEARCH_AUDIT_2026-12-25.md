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

**Audit complete; implementation not yet started.** The website is deployed and its latest repository build/smoke CI passed, but research correctness, stale-data resilience, deep-link reliability, and report publication remain incomplete or unverified. Do not describe it as a validated research engine until these findings are fixed and tested.
