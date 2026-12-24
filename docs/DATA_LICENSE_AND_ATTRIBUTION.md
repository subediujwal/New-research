# Market-data license and attribution

**Website:** New Research — Binance USDⓈ-M Futures dashboard  
**Active market-data source:** Binance USDⓈ-M Futures public REST API  
**Terms reviewed:** Binance API Market Data Terms, version 1.0, last updated 4 December 2026  
**License stated by provider:** Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)

## Provider terms reviewed

Binance defines the covered datasets as public digital-asset trading records, machine-readable archives and analytical time-series made available through its developer documentation and associated endpoints. The terms state that the datasets are provided under CC BY-NC-SA 4.0, subject to the additional API Market Data Terms.

Relevant conditions in the provider terms:

- Section 3.1: covered datasets are provided under CC BY-NC-SA 4.0, except where designated otherwise.
- Section 3.4: commercial use outside the express personal-trading permission requires a separate written enterprise data license.
- Section 4.1: examples of permitted non-commercial uses include non-monetized open educational projects.
- Section 4.7: redistributed derivative work must attribute Binance Vision and remain under the identical CC BY-NC-SA 4.0 terms.

Official sources:
- [Binance API Market Data Terms (PDF)](https://bin.bnbstatic.com/static/cms/cg08ou2ak0tn7mcplvfg/file/357e770240217327e18cb0709bffb5012253c00efaa7b52eb96add4d2fdb99c9.pdf)
- [CC BY-NC-SA 4.0 legal code](https://creativecommons.org/licenses/by-nc-sa/4.0/)

This is a project compliance summary, not legal advice. The provider may update its terms; recheck before material changes or monetization.

## Required website treatment

The live dashboard displays Binance USDⓈ-M Futures market data and calculates derived indicators, rankings and research observations. The Research data sources view and site footer therefore display:

> Attribution: Binance USDⓈ-M Futures public market data. Research calculations, rankings and indicators are derived by New Research; Binance does not endorse these outputs.

The public-facing notice links to the provider terms and CC BY-NC-SA 4.0. The same license must accompany redistributed derivative research. The data license does not automatically license the website's source code.

## Commercial-use gate

The public website's commercial status has not been confirmed in this repository. The Binance API Market Data Terms restrict commercial use unless a separate written enterprise data license is obtained.

- If the website remains non-monetized and non-commercial, keep the attribution and share-alike notice visible.
- If ads, subscriptions, paid access, sponsored signals, commercial customers or other commercial use are introduced, disable Binance-derived data and derivative research until written licensing permission is obtained.
- Do not assume that free API access grants commercial display or redistribution rights.

## Other providers

CoinGecko, DefiLlama, Coin Metrics, Glassnode and CryptoQuant remain unconnected to the public website. Bybit and OKX market data are not active public website sources. Do not add provider data until its current terms explicitly permit the intended public display, derivative research and redistribution.

## Operational constraints

- Use only official public endpoints and comply with documented rate limits.
- Never bypass HTTP 403/451 or other geographic, account or technical restrictions.
- Keep source, venue, quote currency, event timestamp and receipt timestamp distinct.
- Do not silently mix Binance Futures data with Spot or another venue.
- No exchange credentials, private account endpoints, order placement or automated trading are used by this website.
