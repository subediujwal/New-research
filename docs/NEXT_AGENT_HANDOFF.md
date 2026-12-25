# Next-agent handoff — Live Futures research dashboard

## Current production state

- Repository: `subediujwal/New-research`
- Production branch: `website`
- Render service: `new-research-market-dashboard` (`srv-dcmlnjjrjlhs73cb4870`)
- Live URL: https://new-research-market-dashboard.onrender.com
- Render deploy: `dep-dcmprdnb9u1s73d4qd1g`
- Live commit: `222706b062007a25b8e2f7d8e933aca6175bf2c0`
- PR #1 “Make live Futures research visible and auditable” is merged.
- Production GitHub Actions run `51679097913` passed: npm test, production build and homepage HTTP smoke check.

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


## 2026-12-25 — Independent crypto market visibility panel

- A minimal release branch `feat/tradingview-crypto-market-panel` was created from the exact live `website` branch commit `ad61d5c32e1d5dba3dc638b07d58bad14673088f`; it deliberately avoids the larger draft PR #5 and the separate API service.
- Added a provider-hosted TradingView Market Overview Web Component to the Home/Overview workspace, configured in market-movers mode for crypto markets. The embed keeps TradingView branding and attribution, includes a direct link to the full crypto market list, and has a fallback message if its external script cannot load.
- This widget is informational only: the site does not read/extract its values, mirror its feed, or use it in New Research BUY/SELL/HOLD calculations. It is not a Binance USDⓈ-M Futures market list. Quote timing and venue coverage depend on TradingView's underlying exchange data rights and may be delayed.
- New source-level regression assertions require the widget to be visible on Home, set to crypto market-movers mode, attributed, and explicitly excluded from Futures signals.
- Source change is a feature branch only until PR exact-head Actions and production deployment are verified. No backend deployment, paid resource, API key, provider proxy, or trading feature is included.
- TradingView sources: https://www.tradingview.com/widget-docs/widgets/watchlists/market-overview/ ; https://www.tradingview.com/widget-docs/whats-new/ ; https://www.tradingview.com/widget/
- Remaining proof points: CI, merge/deploy result, live homepage HTTP and widget bootstrap/element upgrade check, and finally user-side visibility from the target device/network.


## 2026-12-25 — Production resilience audit

- Read-only Render review found no error-level logs or 5xx request logs in the available window; request metrics were empty, so traffic/error-rate conclusions remain unavailable.
- API Free service metrics were sparse, with memory far below the 512 MiB limit and low sampled CPU. Free cold-start/process-local cache limitations are documented, but this API is not currently called by the frontend.
- Confirmed frontend risks: unbounded fetch requests could hold the refresh guard forever; missing funding data defaulted to 0.0000%; overview did not clearly classify 429/Retry-After and transient upstream failures.
- Candidate hardening on `fix/provider-timeouts-and-market-data-validation`: 15-second abortable requests in overview and profile; centralized 403/451, 429/Retry-After and generic HTTP failure messages; reject incomplete price/change/volume/funding values.
- Source assertions added. Await exact-head CI and review. Production branch `website` is unchanged; no deploy performed.
- No paid plan, keep-alive ping, paid storage, proxy, API key or exchange credential added.


## 2026-12-25 — Market-first homepage visual update (PR #9)

- Correct production source confirmed as subediujwal/New-research, branch website, Render static site new-research-market-dashboard (srv-dcmlnjjrjlhs73cb4870). The separate crypto-live-data-network repository PR #100 is not connected to this Render static site and must not be used for its deployment.
- Created feature branch feat/market-homepage-redesign and PR #9: https://github.com/subediujwal/New-research/pull/9.
- Updated the actual Overview heading and applied a dedicated responsive market-first visual system to the hero, summary cards, TradingView panel and Futures market table. Styles are scoped to market-home; research insights, data sources, audit reports and individual coin profiles retain their existing styling.
- Added source-level regression checks for the new heading and style scope.
- Exact-head GitHub Actions run 51765453347 passed npm test and npm run build on commit 074d0dac702c222603075d2fa328ab33d5cdfe56. Earlier iterations exposed and fixed JSX composition and test-regex issues before this passing run.
- Production has not yet been updated at the time of this entry. User explicitly requested deployment; after the final exact-head checks pass, merge PR #9 and verify the Render deploy reaches live, then run production homepage smoke checks. No paid services, API keys, new providers, exchange account access or trading behavior are included.
