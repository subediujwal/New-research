import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');

const stylesheet = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
assert.ok(stylesheet.includes('color-scheme:dark'), 'All routes must force native browser controls into dark mode');
assert.ok(stylesheet.includes('html,body,#root,.shell,.main,.content{background-color:var(--workspace-bg)'), 'Every page shell must use the shared dark workspace background');
assert.ok(stylesheet.includes('select option,optgroup{background:#111a2d;color:#e7eaf3}'), 'Native select menus must retain readable dark surfaces');
assert.ok(stylesheet.includes(':focus-visible{'), 'Dark controls must keep visible keyboard focus');
assert.ok(stylesheet.includes('outline:2px solid #9295ff'), 'Keyboard focus must remain visible against dark surfaces');
assert.ok(stylesheet.includes('@media(prefers-color-scheme:light)'), 'A light OS preference must not switch the website to light mode');
assert.ok(stylesheet.includes('dialog,.modal,.popover,[role="dialog"],[role="menu"]'), 'Overlays and menus must use dark surfaces');

const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');

assert.match(app, /function ResearchInsights\(/, 'Research insights view must exist');
assert.match(app, /function ResearchSources\(/, 'Data-source view must exist');
assert.match(app, /relativeVolume/, 'Relative-volume data must be calculated and displayed');
assert.match(app, /trend1h/, 'One-hour trend must be available');
assert.match(app, /trend4h/, 'Four-hour trend must be available');
assert.match(app, /parseCompletedCandles/, 'Indicators must use validated completed candles');
assert.match(app, /fetchJson\(api\+'\/time'\)/, 'Binance server time must be used for candle finality through the bounded request helper');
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

console.log('Research UI audit passed: visible insights, provenance, source disclosure and no placeholder panel.');


// The TradingView market-movers panel must be visible on Home but kept
// separate from all Binance Futures signal calculations and provider APIs.
const tradingViewPanel = readFileSync(new URL('../src/TradingViewMarketPanel.tsx', import.meta.url), 'utf8');
assert.match(app, /import TradingViewMarketPanel from '\.\/TradingViewMarketPanel'/, 'Home must import the independent TradingView market panel');
assert.match(app, /<TradingViewMarketPanel\/>/, 'Home must render the third-party crypto market panel');
assert.match(tradingViewPanel, /tv-market-overview\.js/, 'The official TradingView Market Overview web component must be loaded');
assert.match(tradingViewPanel, /setAttribute\('mode','market-movers'\)/, 'The TradingView embed must use market-movers mode');
assert.match(tradingViewPanel, /setAttribute\('asset-type','crypto'\)/, 'The TradingView embed must use crypto markets rather than the default stock view');
assert.match(tradingViewPanel, /Market view provided by/, 'TradingView attribution must be visible');
assert.match(tradingViewPanel, /delayed data may be shown/, 'The UI must disclose feed-dependent quote delays');
assert.match(tradingViewPanel, /not used to calculate New Research BUY\/SELL\/HOLD signals/, 'Third-party market data must not be mixed into the Binance Futures signal engine');
assert.match(tradingViewPanel, /prices-all\//, 'A full-market fallback link must be available');

// Provider resilience regression checks.
assert.match(app, /REQUEST_TIMEOUT_MS=15000/, 'Market-data requests must have a bounded timeout');
assert.match(app, /new AbortController\(\)/, 'Timed-out network requests must be abortable');
assert.match(app, /function providerFailure\(responses:Response\[\]\)/, 'Provider failure classification must be centralized');
assert.match(app, /status===429/, 'HTTP 429 must be reported separately');
assert.match(app, /Retry-After/, 'Rate-limit retry timing must be surfaced');
assert.match(app, /status===451\|\|r.status===403/, 'Region/access restrictions must remain explicit');
assert.match(app, /fundingRate=Number\(funding\?\.lastFundingRate\)/, 'Missing funding data must not silently become a fabricated zero');
assert.match(app, /!Number\.isFinite\(change\)\|\|!Number\.isFinite\(volume\)\|\|volume<=0\|\|!Number\.isFinite\(fundingRate\)/, 'Invalid quote and funding fields must be rejected');
assert.match(app, /Market-data request timed out after/, 'Timeouts must produce a recoverable user-facing error');

const tradingViewFallback = readFileSync(new URL('../src/TradingViewFallbackChart.tsx', import.meta.url), 'utf8');
assert.match(app, /TradingViewFallbackChart symbol=\{symbol\}/, 'A display-only chart must remain visible when exchange-native profile data is unavailable');
assert.match(tradingViewFallback, /tv-advanced-chart\.js/, 'The fallback must use TradingView official Advanced Chart web component');
assert.match(tradingViewFallback, /setAttribute\('symbol','BINANCE:'\+symbol\+'\.P'\)/, 'The fallback must request the matching Binance perpetual chart symbol');
assert.match(tradingViewFallback, /not used for New Research signal calculations/, 'The TradingView chart must remain display-only and separate from signals');
assert.match(tradingViewFallback, /TradingView/, 'The fallback must retain visible provider attribution');

assert.match(app, /chart-fallback-shortcuts/, 'The overview must offer a route to display-only charts when no exchange markets load');
assert.match(app, /#\/coin\/BTCUSDT/, 'A BTC perpetual chart shortcut must remain available during Binance data outages');
