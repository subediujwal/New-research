"""Fetch and archive one hourly research snapshot without publishing non-Binance fallback data."""
from __future__ import annotations

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

API_URL = os.getenv(
    "HOURLY_RESEARCH_API_URL",
    "https://crypto-live-data-network-api.onrender.com/api/v1/research/hourly/latest",
)
ROOT = Path(__file__).resolve().parents[1]
OUTPUT_DIR = ROOT / "docs" / "research" / "hourly"
HISTORY_LIMIT = 24
REQUEST_TIMEOUT_SECONDS = 150
ATTEMPTS = 2


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def read_json(path: Path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        return default


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def fetch_report():
    request = Request(API_URL, headers={
        "Accept": "application/json",
        "User-Agent": "NewResearch-HourlyArchive/1.0",
    })
    last_error = None
    for attempt in range(ATTEMPTS):
        try:
            with urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                payload = json.loads(response.read().decode("utf-8"))
            if not isinstance(payload, dict) or payload.get("report_type") != "hourly_market_research":
                raise ValueError("Research API returned an unexpected report schema.")
            if not isinstance(payload.get("reports"), list) or not isinstance(payload.get("errors"), list):
                raise ValueError("Research API report is missing report/error arrays.")
            return payload
        except (HTTPError, URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError) as exc:
            last_error = f"{type(exc).__name__}: {exc}"
            if attempt + 1 < ATTEMPTS:
                time.sleep(20)
    raise RuntimeError(last_error or "Hourly research request failed.")


def prepare_public_report(report: dict, attempted_at: str) -> dict | None:
    """Keep only Binance Spot results; do not republish Bybit fallback until its terms are reviewed."""
    published = json.loads(json.dumps(report))
    accepted = []
    excluded = []
    for item in report.get("reports", []):
        request = item.get("request") if isinstance(item, dict) else None
        window = item.get("candle_window") if isinstance(item, dict) else None
        analysis = item.get("technical_analysis") if isinstance(item, dict) else None
        if not isinstance(analysis, dict):
            analysis = {}
        eligible = (
            isinstance(request, dict)
            and isinstance(window, dict)
            and request.get("exchange") == "binance"
            and window.get("exchange") == "binance"
            and request.get("symbol") == window.get("symbol")
            and window.get("completion_time_reference") == "exchange_server_time"
            and window.get("completed_candles_only") is True
            and isinstance(window.get("completed_candle_count"), int)
            and window.get("completed_candle_count", 0) >= 34
            and bool(window.get("last_completed_candle_close_time"))
            and bool(analysis)
        )
        if eligible:
            accepted.append(item)
        else:
            symbol = request.get("symbol") if isinstance(request, dict) else "unknown"
            venue_matches = (
                isinstance(request, dict) and isinstance(window, dict)
                and request.get("exchange") == "binance"
                and window.get("exchange") == "binance"
                and request.get("symbol") == window.get("symbol")
            )
            excluded.append({
                "symbol": symbol,
                "error": (
                    "Excluded because the candle window lacks exchange-server-time verification, "
                    "completed-candle evidence, sufficient history or matching Binance Spot identity."
                ),
                "data_status": "excluded_unverified_candle_window" if venue_matches else "excluded_non_binance_source",
            })

    if not accepted:
        return None

    errors = list(report.get("errors", [])) + excluded
    published["reports"] = accepted
    published["errors"] = errors
    published["fallback_used"] = False
    published["status"] = "completed" if report.get("status") == "completed" and not errors else "partial"
    published["source"] = "Binance Spot public REST API; non-Binance fallback rows are excluded from this public archive."
    published["generation_mode"] = "hourly_public_github_archive"
    published["archive"] = {
        "published_at": attempted_at,
        "attribution": "Binance Spot public market data",
        "policy": "Non-commercial research archive; only same-symbol Binance Spot candle results are included.",
        "license_notice": "See docs/DATA_LICENSE_AND_ATTRIBUTION.md. No commercial redistribution is authorized.",
    }
    return published


def history_entry(report: dict) -> dict:
    symbols = []
    for item in report.get("reports", []):
        request = item.get("request") if isinstance(item, dict) else {}
        analysis = item.get("technical_analysis") if isinstance(item, dict) else {}
        quality = item.get("data_quality") if isinstance(item, dict) else {}
        request = request if isinstance(request, dict) else {}
        analysis = analysis if isinstance(analysis, dict) else {}
        quality = quality if isinstance(quality, dict) else {}
        symbols.append({
            "symbol": request.get("symbol"),
            "exchange": request.get("exchange"),
            "trend": analysis.get("trend"),
            "rsi_14": analysis.get("rsi_14"),
            "recent_trade_live_verified": quality.get("recent_trade_live_verified") is True,
        })
    return {
        "generated_at": report.get("generated_at"),
        "published_at": report.get("archive", {}).get("published_at"),
        "status": report.get("status"),
        "symbols_completed": len(report.get("reports", [])),
        "symbols_failed": len(report.get("errors", [])),
        "symbols": symbols,
    }


def publish(report: dict, root: Path, attempted_at: str) -> None:
    output = root / "docs" / "research" / "hourly"
    latest_path = output / "latest.json"
    history_path = output / "history.json"
    status_path = output / "status.json"

    latest = read_json(latest_path, {})
    history = read_json(history_path, {
        "schema_version": "1.0", "retention_runs": HISTORY_LIMIT,
        "storage": "git_repository", "reports": [],
    })
    entries = history.get("reports", []) if isinstance(history, dict) else []
    if not isinstance(entries, list):
        entries = []

    if not latest or latest.get("generated_at") != report.get("generated_at"):
        entry = history_entry(report)
        if not entries or entries[-1].get("generated_at") != entry["generated_at"]:
            entries.append(entry)
    entries = entries[-HISTORY_LIMIT:]

    write_json(latest_path, report)
    write_json(history_path, {
        "schema_version": "1.0",
        "retention_runs": HISTORY_LIMIT,
        "storage": "git_repository",
        "limitations": [
            "This is a scheduled archive of hourly research snapshots, not an execution or trading system.",
            "Only Binance Spot candle results are archived; non-Binance fallback rows are excluded.",
            "The workflow can be delayed or skipped; always inspect generated_at and source freshness.",
        ],
        "reports": entries,
    })
    write_json(status_path, {
        "schema_version": "1.0",
        "status": report.get("status"),
        "last_attempt_at": attempted_at,
        "last_success_generated_at": report.get("generated_at"),
        "last_success_published_at": attempted_at,
        "last_error": None,
        "cache_status_at_fetch": report.get("cache_status"),
        "cache_age_seconds_at_fetch": report.get("cache_age_seconds"),
    })


def record_failure(root: Path, attempted_at: str, error: str) -> None:
    output = root / "docs" / "research" / "hourly"
    latest = read_json(output / "latest.json", {})
    previous_status = read_json(output / "status.json", {})
    write_json(output / "status.json", {
        "schema_version": "1.0",
        "status": "unavailable",
        "last_attempt_at": attempted_at,
        "last_success_generated_at": latest.get("generated_at") or previous_status.get("last_success_generated_at"),
        "last_success_published_at": previous_status.get("last_success_published_at"),
        "last_error": error[:500],
        "cache_status_at_fetch": None,
        "cache_age_seconds_at_fetch": None,
    })


def main() -> int:
    attempted_at = utc_now()
    try:
        source_report = fetch_report()
        report = prepare_public_report(source_report, attempted_at)
        if report is None:
            record_failure(ROOT, attempted_at, "No eligible Binance Spot research rows were available; last-good archive preserved.")
            print("::warning::No eligible Binance Spot results; preserving last-good report.")
            return 0
        publish(report, ROOT, attempted_at)
        print(
            f"Archived {len(report['reports'])} Binance Spot markets; "
            f"{len(report['errors'])} unavailable/excluded; status={report['status']}."
        )
        return 0
    except Exception as exc:
        record_failure(ROOT, attempted_at, f"{type(exc).__name__}: {exc}")
        print(f"::warning::Hourly research unavailable; last-good report preserved: {type(exc).__name__}: {exc}")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
