"""Start the API and the web UI together for local development.

Use it instead of two terminals. The UI needs the API on port 8000; when the
API is down the browser shows "service not available".

    python scripts/dev.py

Press Ctrl+C to stop both.
"""

from __future__ import annotations

import shutil
import signal
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP_DIR = ROOT / "app"
API_URL = "http://127.0.0.1:8000/api/health"
UI_URL = "http://localhost:5173"


def start_api() -> subprocess.Popen:
    return subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "api.main:app", "--port", "8000"],
        cwd=ROOT,
    )


def start_ui() -> subprocess.Popen:
    npm = shutil.which("npm")
    if npm is None:
        raise SystemExit("npm was not found. Install Node.js first.")
    return subprocess.Popen([npm, "run", "dev"], cwd=APP_DIR, shell=False)


def main() -> int:
    if shutil.which("uvicorn") is None and not (ROOT / "api").is_dir():
        print("Run this script from the project folder.", file=sys.stderr)
        return 1
    if not (APP_DIR / "node_modules").is_dir():
        print("The app has no node_modules. Run: cd app && npm install", file=sys.stderr)
        return 1

    print("Starting the API on port 8000 ...")
    api = start_api()
    print("Starting the UI on port 5173 ...")
    ui = start_ui()

    time.sleep(3)
    print(f"API: {API_URL}")
    print(f"Open: {UI_URL}")
    print("Press Ctrl+C to stop both.")

    def stop(*_args: object) -> None:
        for process in (ui, api):
            if process.poll() is None:
                process.terminate()
        sys.exit(0)

    signal.signal(signal.SIGINT, stop)
    signal.signal(signal.SIGTERM, stop)

    # If either side stops, stop the other one too.
    while True:
        if api.poll() is not None:
            print("The API stopped. Shutting down.", file=sys.stderr)
            stop()
        if ui.poll() is not None:
            print("The UI stopped. Shutting down.", file=sys.stderr)
            stop()
        time.sleep(1)


if __name__ == "__main__":
    raise SystemExit(main())
