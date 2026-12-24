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
- GitHub Actions run: https://github.com/subediujwal/New-research/actions/runs/51676041539 — `npm test` passed and `npm run build` passed.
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
