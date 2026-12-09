"""Paths and settings that can come from the environment.

Two folders, on purpose:

- DATA_DIR holds the scheme files. Treat it as read-only.
- STATE_DIR holds the files the app writes: the tracker and the outdated reports.

They are the same folder by default, so local runs work as before. In Docker the
data folder is mounted read-only and STATE_DIR points at a writable volume.
"""

from __future__ import annotations

import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def _resolve(env_name: str, default: Path) -> Path:
    value = os.environ.get(env_name)
    return Path(value).expanduser() if value else default


DATA_DIR = _resolve("DATA_DIR", ROOT / "data")
STATE_DIR = _resolve("STATE_DIR", DATA_DIR)

SCHEMES_DIR = DATA_DIR / "schemes"
TRACKER_PATH = STATE_DIR / "tracker.json"
OUTDATED_REPORTS_PATH = STATE_DIR / "outdated_reports.jsonl"
