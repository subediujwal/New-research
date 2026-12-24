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
8. The separate `crypto-live-data-network-api` service and its richer CoinLore/technical research endpoints are not wired into this static frontend. CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant are not active data sources in this website.

## Changes in the working branch

- Replaced the empty Research notes placeholder with a live Research insights workspace.
- Added a research matrix for each successfully loaded market: 1h/4h trend, 1h/4h RSI, relative hourly volume, ATR as a percentage of price, funding and the existing rule label.
- Added deterministic snapshot observations: 4h market breadth, largest/smallest 24h mover, funding extremes and 1h RSI extremes.
- Added a Data sources workspace with active Binance Futures endpoints, successful-market count, browser receipt timestamp, refresh target and explicit data-quality limitations.
- Explicitly disclosed that other named providers are not connected; no values from them are displayed.
- Preserved the last successful snapshot if a later refresh fails and separated successful receipt time from last refresh attempt.
- Corrected profile methodology copy to match the implemented 1.0x relative-volume threshold.
- Excluded still-forming 1h/4h candles using Binance server time and display the last completed candle close times.
- Added an in-flight guard so scheduled overview refreshes cannot overlap.
- Made individual profile loading independent of top-ten ranking, with symbol validation and explicit provider/rate-limit/region/history error states.
- Added an Audit reports workspace backed by the versioned static manifest `public/reports/index.json`; reports link to versioned Markdown files in the repository.
- Added source-level UI audit and deterministic research-engine tests; wired `npm test` into GitHub Actions.
- Updated README, handoff and dated audit documentation.

## Verification

- Exact PR head: `3f749ae3f54c805c5d0395594c2dcbfb26320f67`.
- Latest exact-head GitHub Actions run: https://github.com/subediujwal/New-research/actions/runs/51678288151 — completed successfully.
- The build job explicitly reports `npm test` passed and `npm run build` passed.
- PR-only workflow correctly skipped production homepage smoke and live provider reachability probes.
- PR #1 compares 30 commits ahead and 0 behind `website`; GitHub reports it is mergeable.
- Production branch source was rechecked and still contains the old Research notes placeholder. The new research panels are therefore not live yet.
- Live browser verification and Binance access from the user's Nepal device/network have not been performed. CI success does not prove either.
- A GitHub Actions Binance Futures probe previously returned HTTP 451; an independent read-only web fetch from another egress retrieved ticker and server-time data. Availability is network/region dependent. Never bypass restrictions.

## Deployment and cost

- No Render service settings were changed.
- No production deployment was triggered.
- The working branch remains separate from the auto-deploying `website` branch.
- No paid services, API subscriptions, credentials or new infrastructure were added.
- PR #1 must not be merged into `website` without explicit production-deployment approval.

## Remaining work

1. Obtain explicit deployment approval, then merge/deploy PR #1 and verify the live Research insights, Data sources and Audit reports views from the target network.
2. Separately integrate broader spot-market, fundamental, DeFi or on-chain providers only after checking free-tier quotas, attribution, redistribution/licensing, timestamps and failure handling.
3. Add a compliant alternate market-data source if Binance is unavailable on the target network; never silently mix venues or label fallback data as Binance.
4. Automated report generation/scheduling is not included in this visibility task; it requires a separate design for deterministic provenance, free-tier limits and review/publish controls.


## Data licensing and attribution review (2026-12-25)

The live website uses Binance USD-M Futures public REST endpoints and displays derived research indicators. Binance API Market Data Terms version 1.0, updated 4 December 2026, state that covered datasets are licensed under CC BY-NC-SA 4.0 for non-commercial use, and that redistributed derivative work must attribute Binance and remain under the same license. Commercial use requires a separate written enterprise data license. The official terms cover public market-data records made available through Binance developer documentation and associated endpoints.

The deployed UI identified Binance in its Data sources view, but lacked an explicit CC BY-NC-SA/non-commercial notice and direct license link. Follow-up PR #3 adds that notice, official links, a data-license document and regression assertions. PR #3 remains open because merging into the website branch automatically deploys the static site. The owner must confirm non-commercial status (or provide written commercial licensing) and explicitly approve production deployment before merge.

Official sources: Binance API Market Data Terms (https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf); CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/).
