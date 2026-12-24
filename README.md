# New Research — Futures Market Intelligence

A responsive React + TypeScript dashboard for Binance USDⓈ-M perpetual Futures market research.

## Live dashboard
- Discovers eligible, trading USDT perpetual contracts from Binance Futures exchange metadata.
- Ranks all eligible contracts dynamically by live 24-hour Futures quote volume and displays the top ten.
- Shows last price, 24-hour change, traded quote volume, current funding rate and a rule-based research signal.
- Refreshes market data every 60 seconds.
- Opens each contract in a separate research tab with an hourly Futures candlestick chart, RSI(14), EMA20 and EMA50.

## Signal methodology
- **BUY:** latest 1-hour close above EMA20, EMA20 above EMA50, 4-hour trend also bullish (close above EMA20 above EMA50), 1-hour RSI(14) between 50 and 70, 4-hour RSI above 50, and latest hourly volume at least equal to the average of the prior 19 hourly candles.
- **SELL:** inverse 1-hour and 4-hour EMA trends, 1-hour RSI(14) between 30 and 50, 4-hour RSI below 50, and the same volume confirmation.
- **HOLD:** all other conditions.
- Funding rate is displayed as market context but is not part of the signal score. Research profiles also show illustrative stop and target references at 1.5× and 3× hourly ATR; these are not account-specific trade sizes.
- The score is a heuristic strength score, not a probability or forecast.

Signals are research indicators, not investment advice, guaranteed outcomes, or exchange instructions. The dashboard uses public Binance USDⓈ-M perpetual Futures data. It does not read private account positions, balances or orders, and it never places trades. Public API rate limits, regional restrictions, outages and network access may interrupt updates.

## Run locally
```bash
npm install
npm run dev
```

## API and deployment
The FastAPI service is retained for future integrations; the live market dashboard currently calls Binance's public Futures REST endpoints directly from the browser. No API key is required. The frontend is deployed as a separate Render static site using the free static hosting tier; the existing Render API service remains untouched.

## Quality checks
GitHub Actions runs TypeScript compilation, a production Vite build and live homepage HTTP smoke checks on pushes to the `website` branch.
