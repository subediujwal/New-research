# Hourly research archive

This directory contains the latest scheduled research snapshot, a bounded 24-entry history, and the latest archive-attempt status.

- `latest.json`: most recent eligible Binance Spot-only research snapshot.
- `history.json`: last 24 distinct successful/partial snapshots (newest last).
- `status.json`: latest workflow attempt, including failures. A failed attempt never overwrites the last-good report.

The GitHub Actions workflow is currently manual-only. Its hourly schedule is intentionally paused until the API returns exchange-server-time-verified completed candle windows. It calls the existing read-only API endpoint; it does not place orders or access exchange accounts. The workflow uses the repository's public Actions runner and the existing free Render API service. It does not create a new hosted service or paid resource.

**Source policy:** only rows whose request and candle-window venue are both Binance Spot are archived. Bybit fallback rows are excluded until their redistribution terms have been separately reviewed. Each report retains the source and timestamp metadata returned by the API.

**Freshness:** scheduled Actions can be delayed or skipped. Always inspect `generated_at`, `archive.published_at`, `status.json` and each source timestamp. The API cache can return an older report; the website computes age from `generated_at`, not from the cache age captured at publication time. The archive publisher rejects any report that does not include `completion_time_reference=exchange_server_time`, completed-candle-only confirmation, sufficient candle count and a completed close boundary.

This is non-commercial research only. Binance-derived content is attributed and subject to the applicable Binance API Market Data Terms and CC BY-NC-SA 4.0 requirements. No commercial redistribution, resale, paid signals or monetization is authorized.
