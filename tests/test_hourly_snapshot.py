import json
from pathlib import Path
import tempfile
import unittest
from datetime import datetime, timedelta, timezone

from scripts.publish_hourly_snapshot import (
    HISTORY_LIMIT,
    prepare_public_report,
    publish,
    read_json,
    record_failure,
)


def report(generated_at="2026-12-25T00:00:00+00:00", include_bybit=True):
    rows = [{
        "request": {"symbol": "BTCUSDT", "exchange": "binance"},
        "candle_window": {"symbol": "BTCUSDT", "exchange": "binance", "completion_time_reference": "exchange_server_time", "completed_candles_only": True, "completed_candle_count": 100, "last_completed_candle_close_time": "2026-12-25T00:00:00+00:00"},
        "technical_analysis": {"trend": "bullish", "rsi_14": 55},
        "data_quality": {"recent_trade_live_verified": False},
    }]
    if include_bybit:
        rows.append({
            "request": {"symbol": "ETHUSDT", "exchange": "bybit"},
            "candle_window": {"symbol": "ETHUSDT", "exchange": "bybit"},
            "technical_analysis": {"trend": "bearish", "rsi_14": 45},
            "data_quality": {"recent_trade_live_verified": False},
        })
    return {
        "schema_version": "1.0",
        "report_type": "hourly_market_research",
        "generated_at": generated_at,
        "status": "completed",
        "reports": rows,
        "errors": [],
        "coverage": ["BTCUSDT", "ETHUSDT"],
        "cache_ttl_seconds": 3600,
    }


class HourlySnapshotArchiveTests(unittest.TestCase):
    def test_public_archive_excludes_non_binance_fallback_rows(self):
        prepared = prepare_public_report(report(), "2026-12-25T00:01:00+00:00")
        self.assertEqual(len(prepared["reports"]), 1)
        self.assertEqual(prepared["reports"][0]["request"]["symbol"], "BTCUSDT")
        self.assertEqual(prepared["status"], "partial")
        self.assertFalse(prepared["fallback_used"])
        self.assertEqual(prepared["errors"][0]["data_status"], "excluded_non_binance_source")

    def test_local_receipt_time_candles_are_not_archived(self):
        unverified = report(include_bybit=False)
        unverified["reports"][0]["candle_window"]["completion_time_reference"] = "local_receipt_time"
        self.assertIsNone(
            prepare_public_report(unverified, "2026-12-25T00:01:00+00:00")
        )

    def test_incomplete_or_too_short_candle_windows_are_not_archived(self):
        incomplete = report(include_bybit=False)
        incomplete["reports"][0]["candle_window"]["completed_candles_only"] = False
        self.assertIsNone(
            prepare_public_report(incomplete, "2026-12-25T00:01:00+00:00")
        )
        short = report(include_bybit=False)
        short["reports"][0]["candle_window"]["completed_candle_count"] = 20
        self.assertIsNone(
            prepare_public_report(short, "2026-12-25T00:01:00+00:00")
        )

    def test_no_binance_rows_preserves_last_good_archive(self):
        bybit_only = report()
        bybit_only["reports"] = [bybit_only["reports"][1]]
        self.assertIsNone(
            prepare_public_report(bybit_only, "2026-12-25T00:01:00+00:00")
        )

    def test_publish_persists_latest_history_and_status(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            prepared = prepare_public_report(report(), "2026-12-25T00:01:00+00:00")
            publish(prepared, root, "2026-12-25T00:01:00+00:00")
            output = root / "docs" / "research" / "hourly"
            latest = read_json(output / "latest.json", {})
            history = read_json(output / "history.json", {})
            status = read_json(output / "status.json", {})
            self.assertEqual(latest["reports"][0]["request"]["symbol"], "BTCUSDT")
            self.assertEqual(len(history["reports"]), 1)
            self.assertEqual(status["status"], "partial")
            self.assertEqual(status["last_success_generated_at"], latest["generated_at"])

            publish(prepared, root, "2026-12-25T00:02:00+00:00")
            history = read_json(output / "history.json", {})
            self.assertEqual(len(history["reports"]), 1, "cached duplicate snapshots must not duplicate history")

    def test_history_is_bounded_to_last_24_distinct_reports(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            for index in range(HISTORY_LIMIT + 3):
                stamp = (datetime(2026, 12, 1, tzinfo=timezone.utc) + timedelta(hours=index)).isoformat()
                prepared = prepare_public_report(report(stamp, include_bybit=False), stamp)
                publish(prepared, root, stamp)
            history = read_json(root / "docs" / "research" / "hourly" / "history.json", {})
            self.assertEqual(len(history["reports"]), HISTORY_LIMIT)

    def test_failed_attempt_preserves_last_good_report(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            prepared = prepare_public_report(report(include_bybit=False), "2026-12-25T00:00:00+00:00")
            publish(prepared, root, "2026-12-25T00:00:00+00:00")
            latest_path = root / "docs" / "research" / "hourly" / "latest.json"
            before = latest_path.read_text(encoding="utf-8")
            record_failure(root, "2026-12-25T01:00:00+00:00", "API unavailable")
            self.assertEqual(latest_path.read_text(encoding="utf-8"), before)
            status = read_json(root / "docs" / "research" / "hourly" / "status.json", {})
            self.assertEqual(status["status"], "unavailable")
            self.assertEqual(status["last_error"], "API unavailable")
            self.assertEqual(status["last_success_generated_at"], prepared["generated_at"])


if __name__ == "__main__":
    unittest.main()
