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
- Latest PR head verified: `3f749ae3f54c805c5d0395594c2dcbfb26320f67`.
- Exact-head GitHub Actions run: https://github.com/subediujwal/New-research/actions/runs/51678288151 — completed successfully; `npm test` and `npm run build` both passed.
- The PR is 30 commits ahead of `website`, with no commits behind its base; mergeable is true.
- No production deployment has occurred. Do not merge to `website` or trigger Render deployment without explicit user approval.

## Completed in current working branch
- Research notes placeholder replaced with visible research matrix and deterministic market observations.
- Data Sources tab documents active endpoints, browser receipt time, quality limitations and providers not yet connected.
- Research includes 1h/4h trend, RSI, relative volume, ATR/price, funding, 24h movers and breadth.
- Last successful snapshot is retained when a later refresh fails; last-success and last-attempt timestamps are separate.
- Indicators use validated completed 1h/4h candles based on Binance server time.
- Profile methodology copy matches the implemented relative-volume threshold.
- Overview refresh has an in-flight guard; detail pages fetch a validated requested symbol independently of top-ten ranking.
- Explicit invalid-symbol, provider failure, HTTP 429/Retry-After, 403/451 and insufficient-history states are present.
- Published Audit reports view loads the versioned static manifest at `public/reports/index.json` and links to versioned Markdown audits.
- Added deterministic candle/symbol tests, source-level UI audit, `npm test` and CI integration.
- README and dated audit reports document the research surface and provenance limitations.

## Important limitations
- Active website data source remains Binance USD-M Futures public REST only.
- Binance requests are made directly by the visitor's browser; region/network restrictions can prevent data retrieval.
- Browser receipt time is not a Binance event timestamp.
- No CoinGecko, DefiLlama, Coin Metrics, Glassnode or CryptoQuant data is connected.
- The richer CoinLore/spot/Futures research endpoints in the separate API service are not integrated into this static site.
- No alternate provider fallback is implemented.
- Audit report catalogue is published as reviewed static files; automated report generation/scheduling is not implemented.
- Do not present technical indicators as predictions or trade instructions.

## Next steps
1. Obtain explicit production-deployment approval before merging PR #1 into the auto-deploying `website` branch.
2. After approval and deployment, verify the live Research insights, Data sources and Audit reports tabs from the target visitor network; confirm whether Binance Futures is reachable there.
3. If Binance is blocked for the target network, research a compliant alternate provider and validate free-tier quotas, redistribution/licensing, attribution, timestamps and failure behavior before integration. Never bypass regional restrictions or silently mix venues.
4. Separately plan automated report generation only after defining report provenance, deterministic inputs, schedule, free-tier limits and review/publish controls.

## 2026-12-25 — comprehensive live website research audit
- The deployed frontend originally showed a Research notes placeholder and static Data sources copy; see `docs/audits/2026-12-25-research-data-visibility.md`.
- PR #1 replaces that placeholder with source-derived research and provenance. It remains unmerged because `website` auto-deploys to production.
- PR #1's working branch has completed candle finality, refresh safety, direct-symbol profile loading, error states and a versioned audit catalogue.

## 2026-12-25 — exact-head verification and review
- Audited the production branch `website` against the PR branch: production still contains the old Research notes placeholder, while the PR branch contains the visible Research insights, Data sources and Audit reports workspaces.
- Rechecked PR #1 head `3f749ae3f54c805c5d0395594c2dcbfb26320f67`; GitHub Actions run `51678288151` completed successfully. Its build job reports `npm test` passed and `npm run build` passed. Production homepage smoke and provider probes were correctly skipped for this pull-request event.
- PR compare reports 30 commits ahead and 0 behind; GitHub reports the PR is mergeable.
- This verifies source tests and the production build only. It does not verify live browser rendering or Binance access from the user's Nepal network.
- No code or production settings changed in this verification step. No merge, Render deployment, paid resource or provider credential was used.
- Current gate: explicit production-deployment approval is still required before merging to `website`.


## 2026-12-25 — load capacity audit added to catalogue

- Added the Load Capacity and Provider Budget Audit to the static reports manifest so it appears in the website's Audit reports workspace after deployment.
- The report documents per-browser polling and concurrent request bursts, free-tier constraints and safe scaling boundaries. No paid proxy or region-restriction bypass is proposed.
