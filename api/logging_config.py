"""JSON log lines for the API.

One line per event, so a log viewer or a free service such as Render can read
it without a parser. The format keeps the fields we search for: time, level,
event, request_id, method, path, status and duration_ms.
"""

from __future__ import annotations

import json
import logging
import os
import sys
from datetime import UTC, datetime

EXTRA_FIELDS = ("request_id", "method", "path", "status", "duration_ms", "scheme_id", "language")


class JsonFormatter(logging.Formatter):
    """Format one log record as one JSON object."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, object] = {
            "time": datetime.fromtimestamp(record.created, UTC).isoformat(timespec="milliseconds"),
            "level": record.levelname,
            "logger": record.name,
            "event": record.getMessage(),
        }
        for field in EXTRA_FIELDS:
            value = getattr(record, field, None)
            if value is not None:
                payload[field] = value
        if record.exc_info:
            payload["error"] = self.formatException(record.exc_info)
        return json.dumps(payload, ensure_ascii=False, default=str)


def setup_logging(level: str | None = None) -> None:
    """Send all logs to stdout as JSON. Safe to call more than once."""
    resolved = (level or os.environ.get("LOG_LEVEL") or "INFO").upper()
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(JsonFormatter())
    root = logging.getLogger()
    for existing in list(root.handlers):
        root.removeHandler(existing)
    root.addHandler(handler)
    root.setLevel(getattr(logging, resolved, logging.INFO))
    # uvicorn writes its own lines; keep them out of the JSON stream.
    for name in ("uvicorn.access", "uvicorn.error"):
        logging.getLogger(name).handlers = []
        logging.getLogger(name).propagate = False
