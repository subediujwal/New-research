export interface CompletedBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  closeTime: number;
}
export function isValidFuturesSymbol(symbol: unknown): symbol is string;
export function parseCompletedCandles(raw: unknown, serverTime: number, intervalMs: number): CompletedBar[];

export interface FuturesResearchInput {
  ticker: unknown;
  raw1h: unknown;
  raw4h: unknown;
  raw1d: unknown;
  serverTime: number;
  trade: unknown;
  tradeReceivedAt: number;
}
export function buildFuturesResearch(input: Record<string, unknown>): any;

export interface MarketMover {
  symbol: string;
  base: string;
  price: number;
  change: number;
  quoteVolume: number;
}
export function rankMarketMovers(
  tickers: unknown,
  allowedSymbols: Set<string>,
  limit?: number,
): { gainers: MarketMover[]; losers: MarketMover[] };
