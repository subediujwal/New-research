# 2026-12-25 — Independent ChatGPT capability and integration audit

## Status
**IN PROGRESS — critical integration and operational proof gaps remain.** This is a read-only audit of the GitHub feature branches and Render configuration. No code, production settings, deployment, or `main` branch was changed.

## Mission
The project exists to extend ChatGPT's practical capabilities by providing it with reliable, source-attributed, fresh cryptocurrency market evidence. A website displaying market data is not sufficient: ChatGPT must have a supported, reachable integration to retrieve structured data at answer time. This project does not retrain GPT model weights; it supplies external evidence to the model at inference time.

## Repositories and branches inspected
- Website: `subediujwal/New-research`, default branch `main`, inspected `website` and `claude/integrated-feed-reliability`.
- API: `subediujwal/crypto-live-data-network`, default branch `main`, inspected `main` and `claude/integrated-feed-reliability`.
- The feature branch `claude/integrated-feed-reliability` exists in both repositories.
- GitHub repository metadata confirms the API repository is private and the website repository is public.
- Render service configuration confirms the website is a static site tracking `website` with auto-deploy enabled; the API is a Free Python web service in Singapore tracking `main` with auto-deploy disabled.

## Confirmed architecture and critical findings

### 1. Website is not connected to the project's API
The current deployed website source `src/App.tsx` uses the browser-side constant `https://fapi.binance.com/fapi/v1` and makes direct browser requests for exchange info, 24-hour tickers, premium index/funding, server time and klines. It computes its own Futures dashboard signals in the browser. It does not call `https://crypto-live-data-network-api.onrender.com` or consume the API's AI research JSON contract.

The separate TradingView market-movers panel is an informational embed; the website handoff explicitly says its values are not read or used in the Futures signal calculation.

**Impact:** ChatGPT cannot rely on the website's visible dashboard as a data API. Browser-rendered UI and third-party embeds are not an integration contract.

### 2. The API contains useful machine-readable research endpoints, but the main integration is not active
The API code and data contract document JSON endpoints including:
- `GET /api/v1/research/summary/{symbol}`
- `GET /api/v1/analysis/multi-timeframe/{symbol}`
- `GET /api/v1/last-trade/binance/{symbol}`
- `GET /api/v1/last-trade/coinbase/{product_id}`
- `GET /api/v1/data-quality`
- `GET /api/v1/health`

The five-timeframe analyst endpoint `GET /api/v1/analysis/analyst/{symbol}` is documented as **private-mode-only**, protected by HTTP Basic authentication, and has a shared process-local budget. The API documentation explicitly says the public New Research static site does not call this route.

The `/assistant/market/{symbol}` path is described in the README as browser-readable HTML, not a native JSON API. For AI/API consumers, the versioned JSON research-summary route is the better contract.

**Impact:** An API implementation existing in GitHub does not itself grant this ChatGPT session a live connection. A supported connector/tool must be configured and permitted to call the API, with a clear auth/access model.

### 3. Production deployment and source branches are different
Render configuration inspected:
- Website service `new-research-market-dashboard`: branch `website`, auto-deploy enabled.
- API service `crypto-live-data-network-api`: branch `main`, auto-deploy disabled, Free plan, Singapore region.
- API Render service is publicly addressable at `https://crypto-live-data-network-api.onrender.com`; its IP allowlist is `0.0.0.0/0`.
- The reliability feature branch is not the API service's configured deployment branch. Changes committed only to `claude/integrated-feed-reliability` are not deployed by the current API service configuration.
- Latest API deploy returned by Render was live on commit `b59541ace443f72e92504773c18f96427c7bc421` from 2026-12-24 17:42:54Z. It is not the reliability-branch commit `5d69d7753901bd9b7db148f37c067b2d4ce8cbf0`.
- Latest website deploy record returned was live on commit `ef65a6bc03599a587bfc06477e430961fe0c8a42`; the static-site service tracks `website`.

**Impact:** Source changes and live production behaviour must be audited separately. Do not infer production has a fix merely because it exists on the feature branch.

### 4. Live production endpoint verification could not be completed from this session
Attempts to open the Render API health, data-quality, Binance recent-trade, Coinbase recent-trade endpoints and website through the available web retrieval interface returned inaccessible/internal errors. This is a limitation of the current audit tools/network path, not proof that Render itself is down.

Render service configuration and deploy history were readable. No successful live JSON response, two successive event timestamps, browser network trace, or target-device rendering evidence was obtained in this audit.

**Impact:** Current live data availability, endpoint status, CORS behaviour, freshness, and the user's iPhone/browser experience remain unverified. Need a direct HTTP probe from an allowed environment or GitHub Actions workflow, plus an actual browser test.

### 5. Data freshness and semantics are correctly treated as separate concerns, but not all data is live-verified
The API data contract explicitly states:
- Binance ticker responses do not supply a source event timestamp and remain unverified.
- Candle timestamps identify candle buckets, not latest trades.
- Recent trade endpoints can verify freshness by comparing exchange event time with service receipt time.
- Aggregated CoinPaprika/CoinLore ranking and quote data are not exchange-specific trades or executable liquidity and remain `live_verified=false`.
- Cross-exchange aggregation is not implemented; time alignment and methodology would need to be disclosed.

This is good provenance discipline, but it means many market values should not be represented as independently live-verified. A successful HTTP 200 or fresh service receipt time is not enough.

### 6. Hosting and persistence limitations
The API is on Render Free with one instance. Architecture documentation says caches, request budgets, and some refresh state are process-local; they can reset on sleep/restart and are not shared across instances. No database, persistent market-data collector, persistent volume, or always-on worker is configured. Free service sleep/cold-start and resource limits apply.

**Impact:** This is not yet a durable continuous market-data archive or guaranteed always-on stream. It is principally an on-demand API with bounded process-local caching. No claim of continuous collection should be made.

### 7. Provider and licensing constraints
The API README/data contract and website license documentation record provider-specific restrictions and attribution requirements. In particular, the project documentation flags CoinPaprika Free as personal-use-limited and records conflicting/unclear CoinLore public redistribution terms; the website documents Binance market-data terms and a non-commercial/share-alike attribution condition. Provider terms must be rechecked for the exact use case before public redistribution. Non-commercial intent does not automatically grant redistribution rights.

The API is publicly reachable according to Render's current IP allowlist and access mode documentation. The owner must decide whether public access is appropriate. Do not change access mode or provider exposure without explicit owner direction.

## ChatGPT's own limitations identified

1. **No automatic model retraining:** connecting this network supplies external evidence at answer time; it does not modify GPT-6 model weights or permanently train the base model.
2. **No automatic access just because a site exists:** this ChatGPT session needs an available, configured connector/tool or other supported integration that can call the API. A URL in a repository or website is not sufficient.
3. **Current retrieval path could not open Render endpoints:** direct endpoint access through the web retrieval tool failed during this audit. I cannot claim that I have fetched live production prices in this session.
4. **No persistent background work between turns:** I cannot promise continuous monitoring or autonomous execution after the conversation stops unless a separately configured automation/service is running.
5. **No direct access to Render secret values:** I can inspect service configuration metadata and use authorized tools, but should not ask for or expose secrets. Owner-managed environment variables remain owner-controlled.
6. **Repository inspection is not equivalent to running the code:** GitHub file access allowed source review, but this audit did not execute the full test suite locally or prove production behaviour. Exact-head CI and live smoke tests are still required.
7. **Market data cannot guarantee profitable decisions:** even correct live inputs can be noisy, incomplete, venue-specific, manipulated, or rapidly invalidated. Strategy performance needs point-in-time backtesting, fees, slippage, out-of-sample tests and paper-trading evaluation.

## Additional code/research risks to investigate
- The website's browser-side signal formula uses heuristic thresholds and a score field. The score must not be described as a calibrated probability or proven edge; validate the formula with out-of-sample backtests and realistic fees/slippage before relying on it.
- The website's displayed funding, ticker and candle data are sourced from Binance USDⓈ-M Futures, while API research also contains Spot, Coinbase and aggregated data. Preserve venue, product type and quote currency; never combine these as if they were one market.
- Website client-side calls expose the visitor's network as the Binance API client. This makes availability dependent on the user's region/network and can encounter CORS, 403/451 and rate limits. A server-side adapter may improve consistency only where provider terms and geography permit; never bypass restrictions.
- API public exposure, shared process-local request budgets, and lack of durable per-client quotas remain security/abuse-control considerations documented in `docs/ACCESS_CONTROL.md`.

## Prioritized work plan
1. **P0 — Establish a real ChatGPT-to-API integration.** Select a supported connector/plugin or tool route, define authentication, test from this assistant environment, and prove a current BTC response with source event timestamp, receipt timestamp, age, venue and `live_verified`.
2. **P0 — Verify production endpoints independently.** Run non-invasive live smoke tests from GitHub Actions or another permitted environment; test health, data-quality, BTC/ETH recent trades, candles, CORS, error handling and repeated timestamp advancement. Do not expose credentials in logs.
3. **P0 — Resolve access and provider-license policy.** Confirm public vs owner-only API access and permitted use for each public-facing provider. No deployment/access changes without owner authorization.
4. **P1 — Connect website to the API or explicitly document why the browser dashboard is intentionally separate.** Avoid maintaining two conflicting data paths and make the ChatGPT research endpoint the canonical structured contract.
5. **P1 — Add operational evidence.** Capture exact-head CI, endpoint response fixtures, source timestamps, deploy SHA, freshness status and target-device browser checks in audit records.
6. **P1 — Evaluate hosting durability.** Document Free-tier sleep, process-local cache loss, request budget reset and lack of persistent storage. Design within the no-spend constraint.
7. **P2 — Validate signal methodology.** Add reproducible backtests, survivorship-bias controls, transaction costs, slippage, out-of-sample periods and paper trading. Do not claim predictive power before evidence.

## Help required / explicit blockers
- **Owner decision required:** whether the API and dashboard should be public or owner-only. Current Render IP allowlist is open to all IPv4 addresses; private-mode code exists but is not configured.
- **Owner action may be required:** if ChatGPT's current session cannot access the Render URL, connect/enable a supported API integration or approve an available connector. I cannot enable a new external connection solely by writing a URL in the repo.
- **Independent AI review useful:** review provider licensing interpretation, API authentication design, and signal/backtesting methodology. ChatGPT remains responsible for reconciling recommendations and verifying changes.
- **Network proof needed:** a successful response from the deployed service and the target iPhone/Safari network is still needed; the web retrieval tool's failure is not sufficient to diagnose the origin.

## Evidence inspected
- GitHub repo metadata and branch search for both repositories.
- Website `src/App.tsx` on `website` and `claude/integrated-feed-reliability`; `src/research-engine.js`; website handoff and license/capacity docs.
- API `app/main.py`, `app/security.py`, `app/exchanges/bybit.py`, `app/exchanges/binance_futures_research.py`, `README.md`, `docs/DATA_CONTRACT.md`, `docs/ACCESS_CONTROL.md`, `docs/ARCHITECTURE.md`, and `docs/NEXT_AI_AGENT_HANDOFF.md`.
- Render service configuration and latest deploy records for both services.
- Web retrieval attempts for five live Render URLs; all returned inaccessible/internal errors in this session.

## Completion standard
This audit is complete as a source/configuration review only. The overall live-data mission is **NOT COMPLETE** until ChatGPT can retrieve a fresh machine-readable market response through a supported integration, production endpoint behaviour is independently verified, and the access/licensing model is resolved.
