"""API surface: /api/meta, request logging and the JSON error handler."""

from __future__ import annotations

import io
import json
import logging
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from api import main as api_main  # noqa: E402
from api.logging_config import JsonFormatter  # noqa: E402
from api.meta import build_meta  # noqa: E402
from engine.match import load_schemes  # noqa: E402


@pytest.fixture()
def client():
    return TestClient(api_main.app)


def test_meta_counts_match_the_data():
    meta = build_meta()
    schemes = load_schemes()

    assert meta["schemes"]["total"] == len(schemes)
    assert meta["schemes"]["with_rules"] == sum(1 for s in schemes if s.get("rules"))
    for status in ("converted", "partial", "not_structurable"):
        expected = sum(1 for s in schemes if s["rule_conversion_status"] == status)
        assert meta["schemes"][status] == expected, status
    assert meta["languages"] == ["en", "te", "hi"]


def test_meta_dates_come_from_the_scheme_files():
    meta = build_meta()
    dates = sorted(s["last_verified"] for s in load_schemes())
    assert meta["last_verified"]["oldest"] == dates[0]
    assert meta["last_verified"]["newest"] == dates[-1]


def test_meta_endpoint(client):
    body = client.get("/api/meta").json()
    assert body["schemes"]["total"] == 31
    assert body["schemes"]["not_structurable"] > 0
    assert body["limits"]


def test_request_id_header_and_log_line(client, caplog):
    with caplog.at_level(logging.INFO, logger="cwy.api"):
        response = client.get("/api/meta")

    assert response.status_code == 200
    assert response.headers["X-Request-ID"]
    events = [record for record in caplog.records if record.getMessage() == "request"]
    assert events, "no request log line"
    assert events[-1].path == "/api/meta"  # type: ignore[attr-defined]
    assert events[-1].status == 200  # type: ignore[attr-defined]
    assert events[-1].duration_ms >= 0  # type: ignore[attr-defined]


def test_no_log_line_for_health(client, caplog):
    with caplog.at_level(logging.INFO, logger="cwy.api"):
        client.get("/api/health")
    assert [r for r in caplog.records if r.getMessage() == "request"] == []


def test_unexpected_error_returns_json_with_request_id(monkeypatch):
    def boom(*_args, **_kwargs):
        raise RuntimeError("engine exploded")

    monkeypatch.setattr(api_main, "analyze", boom)
    safe_client = TestClient(api_main.app, raise_server_exceptions=False)
    response = safe_client.post("/api/analyze", json={"text": "I am 17 in Andhra Pradesh"})

    assert response.status_code == 500
    body = response.json()
    assert body["detail"].startswith("Internal server error")
    assert len(body["request_id"]) == 12


def test_json_formatter_writes_one_line_with_fields():
    record = logging.LogRecord(
        name="cwy.api",
        level=logging.INFO,
        pathname=__file__,
        lineno=1,
        msg="request",
        args=(),
        exc_info=None,
    )
    record.request_id = "abc123"
    record.status = 200
    line = JsonFormatter().format(record)
    assert "\n" not in line
    data = json.loads(line)
    assert data["event"] == "request"
    assert data["request_id"] == "abc123"
    assert data["level"] == "INFO"
    assert data["time"].endswith("+00:00")


def test_voice_endpoint_is_not_implemented_without_a_provider(client):
    files = {"audio": ("a.webm", io.BytesIO(b"fake"), "audio/webm")}
    response = client.post("/api/voice-evaluate", files=files, data={"language": "en"})
    assert response.status_code == 501
