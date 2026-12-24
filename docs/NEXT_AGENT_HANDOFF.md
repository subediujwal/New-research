# Next-agent handoff — Research data visibility

## Current project
- Website repository: `subediujwal/New-research`
- Production branch: `website` (Render static site auto-deploys commits from this branch)
- Working branch: `feat/visible-research-insights`
- Render static site: `new-research-market-dashboard`
- Website URL: https://new-research-market-dashboard.onrender.com
- Existing separate API repository/service: `subediujwal/crypto-live-data-network` / `crypto-live-data-network-api`

## Current review
- Pull request: https://github.com/subediujwal/New-research/pull/1 (open, not merged).
- GitHub Actions run: https://github.com/subediujwal/New-research/actions/runs/51676154784 — `npm test` passed and `npm run build` passed.
- No production deployment has occurred.

## Completed in current working branch
- Research notes placeholder replaced with visible research matrix and deterministic market observations.
- Data Sources tab now documents active endpoints, browser receipt time, quality limitations and providers not yet connected.
- Research includes 1h/4h trend, RSI, relative volume, ATR/price, funding, 24h movers and breadth.
- Last successful snapshot is retained when a later refresh fails.
- Profile methodology copy aligned to the actual signal threshold.
- Added `npm test` source-level UI audit and included it in CI.
- Updated README and added audit report: `docs/audits/2026-12-25-research-data-visibility.md`.

## Important limitations
- Active website data source remains Binance USD-M Futures public REST only.
- Binance requests are made directly by the visitor's browser; region/network restrictions can still prevent data retrieval.
- Browser receipt time is not a Binance event timestamp.
- No CoinGecko, DefiLlama, Coin Metrics, Glassnode or CryptoQuant data is connected.
- The richer CoinLore/spot/Futures research endpoints in the separate API service are not integrated into this static site.
- No alternate provider fallback is implemented.
- Do not present technical indicators as predictions or trade instructions.

## Next steps
1. Open/review the PR from `feat/visible-research-insights` to `website`.
2. Wait for `npm test` and `npm run build` GitHub Actions checks; fix failures before completion.
3. Do not merge to `website` or trigger a Render deployment without explicit user approval.
4. After deployment approval, verify the live Research insights and Data sources tabs and check the visitor-facing Binance API response.
5. Then plan a separate provider-integration task, starting with one source at a time and checking licensing, quotas, attribution, timestamps and fallback behavior.


## 2026-12-25 — comprehensive live website research audit

- Added `docs/audits/2026-12-25-live-website-research-audit.md` and linked it from README.
- Audited the live React/Vite Futures dashboard source, Render deploy and CI. Main findings: latest 1h/4h candle finality is not checked; periodic refreshes can overlap; selected-coin detail pages rely on the current top-ten array; research report generation/publication is not implemented; tests do not yet cover indicator correctness or these failure modes.
- Reviewed existing PR #1 `feat/visible-research-insights` to avoid duplicate work. It already corrects methodology copy, preserves the last successful snapshot and separates successful receipt time from refresh attempt, adds a visible Research insights matrix and source/provenance panel, and adds a source-level UI audit plus `npm test`/build checks. PR-head run `51676154784` passed, but the PR is unmerged and not live.
- PR #1 must not be merged to `website` until explicit production-deployment approval because Render auto-deploy is enabled for that branch.
- Next: finish candle-finality semantics and tests, add a refresh in-flight guard, make detail pages fetch a validated symbol directly, then implement versioned report generation/publication with provenance and audit history using only free reviewed infrastructure.


## 2026-12-25 — completed-candle and refresh-safety follow-up

- PR #1 working branch now uses Binance `/fapi/v1/time` to exclude still-forming 1h/4h candles from all indicator/signal inputs.
- Added pure `src/research-engine.js` helper and deterministic `scripts/test-research-engine.mjs` tests for candle finality and invalid OHLC.
- Detail profile displays the last completed 1h/4h candle close times; Data Sources explains the clock/finality semantics.
- Added a `useRef` in-flight guard so 60-second refreshes do not overlap.
- Exact-head CI is pending. Next: direct-symbol detail loading (W-05), then explicit report generation/publication (W-06). Do not merge to auto-deploying `website` without production deployment approval.


## 2026-12-25 — individual coin profile reliability

- Detail pages now validate the requested USDT perpetual symbol and fetch ticker, funding, Binance server time and 1h/4h candles directly for that symbol.
- Profile state is independent of the top-ten ranking; old/de-ranked symbols no longer remain stuck waiting for inclusion in the overview array.
- Added visible invalid-symbol, 403/451, 429/Retry-After, provider-error and insufficient-completed-history states, plus a detail refresh action.
- Overview polling is disabled on individual detail pages. Exact-head CI pending.
- Remaining: implement a reviewed report-generation/publication workflow (W-06), then full browser/device verification. Do not merge to auto-deploying website branch without explicit production deployment approval.


## 2026-12-25 — load, capacity and provider-budget audit

- Added `docs/audits/2026-12-25-load-capacity-provider-budget-audit.md` and `docs/LOAD_BALANCING_CAPACITY_ROADMAP.md`; linked both from README.
- Verified that the static New Research dashboard calls Binance USDⓈ-M Futures directly from each browser and does not currently call the separate FastAPI service.
- Calculated current dashboard refresh cost from source: 24 HTTP requests / 72 request-weight units per tab per minute. The biggest avoidable cost is re-fetching 20 completed-candle windows every minute.
- Render metrics were sparse: API memory samples peaked at about 76.1 MiB of 512 MiB; CPU samples were about 1.1% of the reported 0.15-unit limit; returned API bandwidth samples total about 9.098 MB and static-site samples about 0.259 MB. These are not full monthly totals.
- Render HTTP request/latency metrics and request-log query returned no data. Actual visitors, concurrency and p95 latency remain unknown. Exact workspace instance-hour, bandwidth and build-minute usage must be read from Render Billing → Monthly Included Usage.
- API repository main is 88 commits ahead of the deployed API commit; auto-deploy is disabled. The static dashboard is not currently dependent on that API.
- Current decision: no load balancer, additional instances or paid services. First add telemetry, reduce Binance polling, then centralize cached data only after architecture review and controlled mock-based load tests.
- Next step: implement source-aware request/cache telemetry and the Binance candle/ticker refresh optimization in small tested changes; update audit and handoff after each task.


## 2026-12-25 — published audit report catalogue

- Added an Audit reports navigation view backed by static manifest `public/reports/index.json`.
- The catalogue links to versioned Markdown audits in `docs/audits/`, with date/title/summary and explicit loading/error/empty states.
- Manifest validation is covered by the UI audit script. No browser GitHub write token or paid storage is used; publication remains a reviewed GitHub change.
- Exact-head CI pending. Automated report generation/scheduling remains a separate future enhancement.


## 2026-12-25 — live Binance availability qualification

- Production-branch workflow run 51639194437 passed the homepage smoke test but the Binance Futures API probe returned HTTP 451 from the GitHub Actions runner.
- The workflow treats this as an expected region-restriction result, so CI success proves build and homepage reachability, not live Futures market-data availability.
- This does not determine access from the user's Nepal network. Verify from the actual target network before release; never bypass regional restrictions. If blocked, research a compliant alternative source.


## 2026-12-25 — provider egress cross-check

- GitHub Actions runner returned HTTP 451 for Binance Futures ticker probe, while an independent read-only web fetch from this session successfully retrieved BTCUSDT 24h ticker data and Binance server time.
- Provider access is egress-dependent. Neither result proves availability from the user's Nepal network. Do not bypass restrictions; verify from the target device/network before relying on live signals.
