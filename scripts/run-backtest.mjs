import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { backtestFuturesStrategy } from '../src/backtest-engine.js';

const inputPath = process.argv[2];
const outputPath = process.argv[3];
if (!inputPath) {
  process.stderr.write('Usage: node scripts/run-backtest.mjs <input.json> [output.json]\n');
  process.exit(2);
}

let input;
try {
  input = JSON.parse(readFileSync(resolve(inputPath), 'utf8'));
} catch (error) {
  process.stderr.write('Unable to read/parse input JSON: ' + (error instanceof Error ? error.message : String(error)) + '\n');
  process.exit(2);
}

if (input?.tradeTapeSource !== 'binance_futures_aggTrades' || input?.allowSyntheticTestFixture === true) {
  process.stderr.write('A real Binance USD-M Futures aggTrades event tape is required; synthetic test fixtures cannot be used for a performance report.\\n');
  process.exit(2);
}

const report = backtestFuturesStrategy({ ...input, allowSyntheticTestFixture: false });
const serialized = JSON.stringify(report, null, 2) + '\n';
if (outputPath) writeFileSync(resolve(outputPath), serialized, 'utf8');
else process.stdout.write(serialized);

if (report.status === 'invalid_input' || report.status === 'invalid_data') process.exitCode = 2;
