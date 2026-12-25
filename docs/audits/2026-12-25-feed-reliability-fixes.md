# Feed reliability fixes (2026-12-25, branch claude/integrated-feed-reliability)

## Fixed
| Problem | Before | After |
|---|---|---|
| One failed candle request | 0 of 10 markets shown | 9 of 10, labelled partial |
| 30-hour-old or gapped candles | 10 rows, signals calculated | those 2 omitted |
| Feed drops after a good load | tag stays LIVE FUTURES | STALE SNAPSHOT plus warning |
| HTTP 429, then 2 manual refreshes | 8 more requests | 0 |
| Profile page, 3 minutes | never refreshed | refreshes every 60 s |
| Profile feed drops | old chart, no warning | old chart marked STALE |
| Very small prices | rounded to 6 decimals | 6 significant digits |

Before/after figures: headless Chromium with **simulated** Binance responses. Not a live-feed test.
Also: `npm test` passes, with new cases for gaps, staleness, cooldown and price format.

## Open
- No WebSocket code exists; data is REST polling every 60 s.
- The site calls Binance Futures directly from the browser. It does not call either backend API, and has no Bybit integration.
- Pages are rendered by JavaScript, so a client that only fetches HTML sees no market data.
- `render.yaml` defines a `new-research-api` stub that always returns UNAVAILABLE.
- RSI uses a simple 14-period average, not Wilder smoothing, so it can differ from exchange charts. Not changed: it would change signals.
- Live connectivity and Render settings are NOT VERIFIED.

## Optional API connection panel
`src/ApiStatusPanel.tsx` appears under Data sources only when `VITE_API_BASE_URL` is set at build time.
It calls the API's `/api/v1/ai/snapshot` endpoint, which exists only after that API branch is deployed.
