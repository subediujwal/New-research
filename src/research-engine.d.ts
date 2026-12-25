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
export function candleSeriesProblem(bars: CompletedBar[], intervalMs: number, serverTime: number): '' | 'empty' | 'gap' | 'stale';
export function cooldownMs(status: number, retryAfter: string | null): number;
export function formatPrice(n: number): string;
export function isSnapshotStale(receivedAt: number, now: number, lastAttemptFailed: boolean): boolean;
