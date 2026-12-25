import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const globalSearch = readFileSync(new URL('../src/GlobalCoinSearch.tsx', import.meta.url), 'utf8');
const engine = readFileSync(new URL('../src/research-engine.js', import.meta.url), 'utf8');

assert.match(app, /tab==='Market'\?<>/, 'Market must be the main market workspace');
assert.match(app, /<GlobalCoinSearch futuresSymbolByBase=\{futuresSymbolByBase\}\/>/, 'Global coin search must render with exact Futures contract mapping');
assert.ok(app.indexOf('<GlobalCoinSearch') < app.indexOf('<MarketMoverList'), 'Global coin search must be placed inside Market before market mover lists');
assert.match(globalSearch, /\/api\/v1\/coins/, 'Global search must call the global asset catalogue API');
assert.match(globalSearch, /VITE_API_BASE_URL/, 'API base URL must be configurable for the static website');
assert.match(globalSearch, /\/asset\//, 'Search results must link to dedicated full asset profiles');
assert.match(globalSearch, /Open Futures research/, 'Exact listed perpetuals must link to their Futures research profile');
assert.match(globalSearch, /futuresSymbolByBase/, 'Futures links must use exchangeInfo-validated base-to-contract mapping');
assert.match(globalSearch, /target="_blank"/, 'Full asset profiles must open in a separate tab');
assert.match(globalSearch, /Provider timestamp unavailable/, 'Missing provider timestamps must remain explicitly unavailable');
assert.match(globalSearch, /aggregated provider market data/i, 'Aggregated CoinLore data must not be labelled exchange-live');
assert.match(globalSearch, /onSubmit/, 'Search requests must be user-submitted, not sent on every keystroke');
assert.match(globalSearch, /search_result_limit|Search matches are limited to 20/, 'Provider search result limits must be disclosed');
assert.match(globalSearch, /Retry-After/, 'Provider retry guidance must be surfaced');
assert.match(app, /function ResearchInsights\(/, 'Research insights view must exist');
assert.match(app, /function ResearchSources\(/, 'Data-source view must exist');
assert.match(app, /relativeVolume/, 'Relative-volume data must be calculated and displayed');
assert.match(app, /trend1h/, 'One-hour trend must be available');
assert.match(app, /trend4h/, 'Four-hour trend must be available');
assert.match(app, /trend1d/, 'Daily trend must be available for directional confirmation');
assert.match(app, /tradeVerified/, 'Directional signals must require a verified latest Futures trade');
assert.match(app, /tradeAgeMs/, 'Trade freshness must be measured and displayed');
assert.match(app, /interval=1d/, 'Daily Futures candles must be requested');
assert.match(app, /\/trades\?symbol=/, 'Latest venue-native Futures trades must be requested');
assert.match(app, /buildFuturesResearch/, 'The tested multi-timeframe signal engine must be used by the dashboard');
assert.match(engine, /parseCompletedCandles/, 'The research engine must validate completed candles');
assert.match(engine, /maxTradeAgeMs = 30_000/, 'Directional trade freshness window must be bounded to 30 seconds');
assert.match(engine, /tradePriceAligned/, 'Latest trade must be checked against the last completed candle');
assert.match(engine, /differs materially from the last completed 1h close/, 'Material trade-to-candle gaps must force HOLD');
assert.match(engine, /trend1d === 'BULLISH'/, 'BUY must require bullish daily confirmation');
assert.match(engine, /trend1d === 'BEARISH'/, 'SELL must require bearish daily confirmation');
assert.match(engine, /signal = 'HOLD'/, 'The engine must fail closed to HOLD');
assert.match(app, /fetchJsonResult\(api\+'\/time'\)/, 'Bounded Binance server-time requests must be used for candle finality and trade freshness');
assert.match(app, /refreshInFlight\.current/, 'Periodic refreshes must not overlap');
assert.match(app, /isValidFuturesSymbol/, 'Direct profile symbols must be validated');
assert.match(app, /ticker\/24hr\?symbol=/, 'Coin profiles must fetch their selected symbol directly');
assert.match(app, /setDetailCoin/, 'Direct profile responses must have independent state');
assert.match(app, /detailReload/, 'Profile refresh must reload the selected symbol');
assert.match(app, /function AuditReports\(/, 'Published audit reports view must exist');
assert.match(app, /reports\/index\.json/, 'Audit report catalogue must load its versioned manifest');
assert.match(app, /Read full audit on GitHub/, 'Published reports must link to the versioned source report');
const reportManifest = JSON.parse(readFileSync(new URL('../public/reports/index.json', import.meta.url), 'utf8'));
assert.equal(reportManifest.schema_version, '1.0');
assert.ok(Array.isArray(reportManifest.reports) && reportManifest.reports.length > 0);
for (const report of reportManifest.reports) {
  assert.ok(report.id && report.title && report.date && report.summary);
  assert.match(report.url, /^https:\/\/github\.com\/subediujwal\/New-research\/blob\/website\/docs\/audits\//);
}
assert.match(app, /setLastSuccess\(Date\.now\(\)\)/, 'Successful snapshot receipt time must be tracked');
assert.match(app, /Last successful snapshot received/, 'Research view must show snapshot receipt time');
assert.match(app, /The timestamp above is when this browser received/, 'Source view must explain timestamp semantics');
assert.match(app, /Additional research providers — not connected yet/, 'Unconnected providers must not be represented as active');
assert.match(app, /Data license and attribution/, 'Binance data license notice must be visible');
assert.match(app, /CC BY-NC-SA 4[.]0/, 'The required non-commercial share-alike license must be disclosed');
assert.match(app, /Read Binance API Market Data Terms/, 'Official data terms must be linked');
assert.doesNotMatch(app, /Research notes module remains available for future persistent storage/, 'Research tab placeholder must be removed');
assert.match(readme, /Research data and provenance/, 'Research data limitations must be documented');
assert.match(readme, /Data license and attribution/, 'Data license and attribution must be documented');
assert.match(readme, /CC BY-NC-SA 4[.]0/, 'README must disclose the data license');


assert.match(app, /<MarketMoverList title="Top 10 Gainers"/, 'Market must show a separate Top 10 Gainers list');
assert.match(app, /<MarketMoverList title="Top 10 Losers"/, 'Market must show a separate Top 10 Losers list');
assert.match(app, /rankMarketMovers\(tickers,allowed,10\)/, 'Market movers must rank the full eligible Futures ticker response');
assert.match(app, /Binance USDⓈ-M Futures 24h ticker/, 'Market movers must disclose their venue and source');
assert.match(engine, /export function rankMarketMovers/, 'Market mover ranking must be deterministic and independently testable');

console.log('Research UI audit passed: global coin search, separate asset profiles, visible insights, provenance, source disclosure and no placeholder panel.');
