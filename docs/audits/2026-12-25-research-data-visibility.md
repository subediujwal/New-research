# Audit — Visible Research Data in the Website

**Date:** 2026-12-25  
**Repository:** `subediujwal/New-research`  
**Base branch:** `website`  
**Working branch:** `feat/visible-research-insights`  
**Scope:** Make existing live Futures-derived research visible and auditable in the website. This change does not add a new provider or deploy production.

## Findings before changes

1. The deployed frontend was a React/Vite static site. It fetched Binance USD-M Futures public REST endpoints directly from the visitor's browser.
2. The Overview showed the top ten volume-ranked USDT perpetual contracts, price/change/volume/funding, a rule-based label and a heuristic score.
3. The individual contract profile showed a candlestick chart, RSI, EMAs and ATR references.
4. The **Research notes** tab was a literal placeholder and displayed no research.
5. The **Data sources** tab was static explanatory text, not a source-status or provenance view.
6. The frontend did not show the 1h/4h trend matrix, relative volume, normalized ATR or market-breadth observations in one visible research area.
7. On a failed refresh, the frontend cleared the last successful market snapshot, making temporary upstream failures look like there was no data at all.
8. The separate `crypto-live-data-network-api` service and its richer CoinLore/technical research endpoints are not wired into this static frontend. The additional providers previously discussed (CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant) are not active data sources in this website.

## Changes in this branch

- Replaced the empty Research notes placeholder with a live Research insights workspace.
- Added a research matrix for each successfully loaded market: 1h/4h trend, 1h/4h RSI, relative hourly volume, ATR as a percentage of price, funding and the existing rule label.
- Added deterministic snapshot observations: 4h market breadth, largest/smallest 24h mover, funding extremes and 1h RSI extremes.
- Added a Data sources workspace with the active Binance Futures endpoints, successful-market count, browser receipt timestamp, refresh target and explicit data-quality limitations.
- Explicitly disclosed that CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant are not connected; no values from them are displayed.
- Preserved the last successful snapshot if a later refresh fails.
- Tracked the time of the last successful browser receipt separately from the last refresh attempt.
- Corrected the profile methodology text to match the implemented 1.0x relative-volume threshold and exposed additional indicators on the profile.
- Added a source-level research UI audit and wired it into the GitHub Actions build workflow.
- Updated the README with the current research surface and provenance limitations.

## Verification

- Source-level audit: `npm test` passed in GitHub Actions.
- TypeScript/Vite production build: `npm run build` passed in GitHub Actions.
- Latest completed verification for the current branch head at that time: https://github.com/subediujwal/New-research/actions/runs/51676154784 (success; `npm test` and `npm run build` both passed). PR-only runs correctly skipped production homepage smoke tests and provider reachability probes.
- Live browser verification: not performed. Render's static-site logs only showed a successful build; they do not prove that a visitor's browser can reach Binance.
- Binance network/region availability: not confirmed for the user's device or ISP. The existing UI still uses Binance Futures directly and has no alternate-source failover.
- No market values or timestamps were fabricated.

## Deployment and cost

- No Render service settings were changed.
- No production deployment was triggered.
- The working branch is separate from the auto-deploying `website` branch.
- No paid services, API subscriptions, credentials or new infrastructure were added.

## Remaining work

1. Review and pass the pull-request checks.
2. With explicit production-deployment approval, merge/deploy and verify the visible research panels in the live website.
3. Separately implement and validate a provider layer for broader spot-market/fundamental/DeFi/on-chain research. Confirm free-tier quotas, attribution, redistribution rights, timestamps and failure handling before enabling each provider.
4. Add a supported alternate market-data source/fallback for Binance Futures network or regional failures; do not silently mix venues or label fallback data as Binance.
