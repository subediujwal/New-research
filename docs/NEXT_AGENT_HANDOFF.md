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
