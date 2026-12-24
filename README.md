# New Research — Market Intelligence

A responsive research dashboard built with React, TypeScript and Vite, with a FastAPI service retained for future integrations.

## Live market dashboard
- Tracks BTC, ETH, BNB, SOL, XRP, DOGE, ADA, AVAX, LINK and LTC against USDT.
- Ranks the monitored universe by live 24-hour quote volume from Binance public spot ticker data.
- Refreshes market ticker and hourly candle data every 60 seconds.
- Opens each coin research profile in a separate browser tab with an hourly candlestick chart, RSI(14), EMA20 and EMA50.

## Signal methodology
- **BUY:** latest hourly close above EMA20, EMA20 above EMA50, RSI(14) between 50 and 70, and latest hourly volume at least 0.85 times the average of the prior 19 hourly candles.
- **SELL:** inverse EMA trend, RSI(14) between 30 and 50, and the same volume confirmation.
- **HOLD:** all other conditions.
- The displayed score is a heuristic strength score, not a probability or a forecast.

Signals are research indicators, not investment advice, guaranteed outcomes, or exchange instructions. The data is **Binance public spot market data**, not Futures order-book, position, funding-rate or execution data. The monitored ten-asset universe is curated and is not a claim to rank every listed cryptocurrency on Binance.

## Data quality
The frontend shows only successful live provider responses and reports unavailable or partial data instead of inventing prices. The browser calls public Binance REST endpoints without an API key. Public provider rate limits, outages, network restrictions and browser connectivity can interrupt refreshes.

## Run locally
```bash
npm install
npm run dev
```

## API
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The FastAPI service currently exposes health and placeholder overview/source endpoints. The market dashboard obtains public spot data directly from Binance; it does not currently rely on a configured backend market-data integration.

## Quality checks
GitHub Actions runs TypeScript compilation and a production Vite build on pushes and pull requests to the `website` branch.

## Deployment
`render.yaml` describes separate free-tier services. Review the Render Blueprint before applying it. Existing Render services must remain untouched. No paid services or subscriptions are used.

Build audit workflow runs on pushes to the website branch.
