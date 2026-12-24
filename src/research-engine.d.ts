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
export function parseCompletedCandles(raw: unknown, serverTime: number): CompletedBar[];
