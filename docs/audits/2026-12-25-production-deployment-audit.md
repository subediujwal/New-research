# Production Deployment Verification Audit — 2026-12-25

## Scope

Verify the production release of the New Research Futures Market Intelligence website after merging the reviewed implementation and audit-report catalogue.

## Deployment evidence

- Repository: `subediujwal/New-research`
- Production branch: `website`
- Merge commit: `222706b062007a25b8e2f7d8e933aca6175bf2c0`
- Pull request: #1, “Make live Futures research visible and auditable” — merged.
- Render service: `new-research-market-dashboard` (`srv-dcmlnjjrjlhs73cb4870`)
- Render deploy: `dep-dcmprdnb9u1s73d4qd1g`
- Render status: **live**
- Live URL: https://new-research-market-dashboard.onrender.com
- Render configuration: static site, free Starter plan, build `npm install && npm run build`, publish directory `dist`, auto-deploy from `website`.

## Verification

GitHub Actions production-branch run `51679097913` completed successfully on the merge commit:

- `npm test`: passed (source-level UI audit, completed-candle filtering, invalid OHLC checks, symbol validation and audit-manifest validation).
- `npm run build`: passed; Vite production build completed.
- Deployed homepage HTTP smoke check: passed.
- Binance USDⓈ-M Futures probe from the GitHub Actions runner: HTTP 451. The workflow records this as a region-restriction observation and continues; it is not evidence of successful market-data access.

A separate read-only web fetch from this ChatGPT session retrieved Binance BTCUSDT 24-hour ticker data and Binance server time on the same date. These different outcomes demonstrate that provider reachability depends on network egress. Neither result verifies access from the user's own Nepal device/network.

## Features now deployed

- Top-ten USDT perpetual discovery and volume ranking.
- Visible Research insights and Data sources workspaces.
- Last-good snapshot retention, separate last-success/last-attempt times and a refresh in-flight guard.
- Indicators based on validated completed 1h/4h candles, using Binance server time to exclude still-forming candles.
- Direct symbol-based detail loading independent of the current top-ten array, with explicit invalid-symbol, provider-error, 429/Retry-After, 403/451 and insufficient-history states.
- A read-only Audit reports workspace backed by `public/reports/index.json`, linking to versioned Markdown audit reports in `docs/audits/`.

## Finding disposition

| Finding | Status | Notes |
|---|---|---|
| W-01 Candle finality | Resolved | Completed candles only; server-time comparison and deterministic tests. |
| W-02 Methodology copy | Resolved | Relative-volume threshold copy is consistently 1.0×. |
| W-03 Last-good snapshot | Resolved | Failed refreshes retain the last successful snapshot and distinguish attempt/success times. |
| W-04 Overlapping refresh | Resolved | In-flight guard prevents overlapping overview refreshes. |
| W-05 Direct detail loading | Resolved | Detail route fetches the requested symbol directly. |
| W-06 Audit report visibility | Resolved for read-only catalogue | Reports are versioned in GitHub and surfaced by the website. Automated report generation/scheduling is not implemented. |
| W-07 Automated correctness tests | Partially resolved | Deterministic helper/manifest and source-level tests exist; full browser E2E and broader provider-failure tests remain. |
| W-08 Provider and capacity limits | Open | Direct browser-to-Binance requests remain egress-dependent; target-network access and controlled load are not certified. |

## Safety and cost review

- No paid service, subscription, database, proxy, API key, exchange credential or GitHub write token was added.
- The browser uses public read-only market endpoints. No account access, order placement, trading execution or automated trading was added.
- The audit catalogue is read-only; report publication is a reviewed GitHub change, not an in-browser write operation.
- No attempt is made to bypass HTTP 451 or other provider region restrictions.

## Remaining work

1. Verify live market-data access from the actual target device/network. If HTTP 451 occurs, use a provider and data product whose terms permit access in that region; do not bypass the restriction.
2. Run a real browser check on desktop and iPhone/Safari, including opening a de-ranked symbol profile and reading all audit report links.
3. Add broader behavioural tests for stale-state retention, provider 429/451/5xx responses, timeouts and detail-fetch cancellation.
4. Consider bounded per-browser request concurrency and a compliant shared cache only after measured need; do not add paid infrastructure.
5. Automated report generation and recurring publication remain optional future work; the current catalogue surfaces reviewed, versioned reports.

## Final status

**Production deployment verified.** Render reports the merge commit live, and the production GitHub Actions build/homepage smoke workflow passed. Live Binance access from the user's own network remains unverified.
