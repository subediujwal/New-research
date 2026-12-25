# Data licensing and attribution

This repository is a non-commercial research project. It does not sell data, provide paid signals, run advertisements or execute trades.

## Binance public market data

The hourly public archive uses Binance Spot public market data and preserves Binance attribution. The project's research notes record the Binance API Market Data Terms (version 1.0, updated 4 December 2026) as applying CC BY-NC-SA 4.0 to covered non-commercial datasets and derivative research, with commercial use requiring separate written permission.

- Attribution: Binance Spot public market data.
- License notice: CC BY-NC-SA 4.0 for covered Binance-derived material, subject to the official terms.
- No commercial redistribution, resale, monetization, advertising, sponsorship or paid signals.
- Official API documentation: https://developers.binance.com/docs/binance-spot-api-docs
- Official terms must be rechecked before any change in use, public distribution or monetization.

## Bybit fallback policy

The API can use Bybit Spot as a separately attributed fallback for on-demand research. The public hourly GitHub archive deliberately excludes rows whose candle venue is not Binance Spot until Bybit's applicable redistribution terms have been independently reviewed. Do not apply Binance's license to Bybit-derived content.

## Data handling

- Reports contain research summaries and provenance, not exchange account data or orders.
- Source timestamps, receipt timestamps, venue identity and limitations must be preserved.
- Stale, partial or unavailable data must be labelled; never replace missing values with invented data.
- No API keys, exchange credentials or private account endpoints are used by the archive workflow.
