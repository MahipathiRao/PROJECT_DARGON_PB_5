"""FastAPI app: connects the UI to the engine."""

from __future__ import annotations

import json
import logging
import os
import sys
import time
import uuid
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile  # noqa: E402
from fastapi.middleware.cors import CORSMiddleware  # noqa: E402
from fastapi.responses import JSONResponse, Response  # noqa: E402
from pydantic import BaseModel, Field  # noqa: E402

from api.logging_config import setup_logging  # noqa: E402
from api.meta import build_meta  # noqa: E402
from config import OUTDATED_REPORTS_PATH  # noqa: E402
from engine.match import analyze, apply_answers, load_schemes  # noqa: E402
from engine.stt import transcribe  # noqa: E402
from reminders.reminders import (  # noqa: E402
    compute_reminders,
    get_entries,
    make_ics,
    save_entry,
)

setup_logging()
log = logging.getLogger("cwy.api")

app = FastAPI(title="Claim What's Yours")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("CORS_ORIGIN", "http://localhost:5173")],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def log_request(request: Request, call_next):
    """Give each request an id, log one JSON line, and turn errors into JSON 500."""
    request_id = uuid.uuid4().hex[:12]
    started = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        elapsed = round((time.perf_counter() - started) * 1000, 1)
        log.exception(
            "request_failed",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "duration_ms": elapsed,
            },
        )
        return JSONResponse(
            status_code=500,
            content={
                "detail": "Internal server error. Please try again later.",
                "request_id": request_id,
            },
        )

    elapsed = round((time.perf_counter() - started) * 1000, 1)
    response.headers["X-Request-ID"] = request_id
    # Health checks are frequent and noisy; do not log them.
    if request.url.path != "/api/health":
        log.info(
            "request",
            extra={
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status": response.status_code,
                "duration_ms": elapsed,
            },
        )
    return response


class AnalyzeRequest(BaseModel):
    text: str = Field(..., max_length=2000)
    language: str = "en"


class AnswersRequest(BaseModel):
    profile: dict
    answers: dict
    language: str = "en"


class TrackerEntry(BaseModel):
    user_id: str
    scheme_id: str
    status: str
    application_id: str | None = None
    applied_on: str | None = None


class OutdatedReport(BaseModel):
    scheme_id: str
    note: str = ""


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/meta")
def meta():
    """Scheme counts, rule coverage, the oldest verification date and the languages."""
    return build_meta()


@app.get("/")
def root():
    return {"status": "ok", "message": "API running. See /docs"}


@app.post("/api/report-outdated")
def report_outdated(report: OutdatedReport):
    """Append one report to the state folder. Never touches the scheme files."""
    OUTDATED_REPORTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    line = {
        "timestamp": datetime.now(UTC).isoformat(),
        "scheme_id": report.scheme_id,
        "note": report.note,
    }
    with OUTDATED_REPORTS_PATH.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(line, ensure_ascii=False) + "\n")
    log.info("outdated_report", extra={"scheme_id": report.scheme_id})
    return {"status": "received"}


@app.post("/api/analyze")
def analyze_text(req: AnalyzeRequest):
    try:
        return analyze(req.text, language=req.language)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.post("/api/answers")
def answers(req: AnswersRequest):
    try:
        merged = apply_answers(req.profile, req.answers)
        return analyze("", language=req.language, profile_overrides=merged)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/schemes/{scheme_id}")
def get_scheme(scheme_id: str):
    for scheme in load_schemes():
        if scheme.get("scheme_id") == scheme_id:
            return scheme
    raise HTTPException(status_code=404, detail=f"unknown scheme_id: {scheme_id}")


@app.post("/api/voice-evaluate")
async def voice_evaluate(
    audio: UploadFile = File(...),
    language: str = Form("en"),
):
    audio_bytes = await audio.read()
    try:
        transcript = transcribe(audio_bytes, language)
    except RuntimeError as exc:
        raise HTTPException(status_code=501, detail=str(exc)) from exc
    return analyze(transcript, language)


@app.post("/api/tracker")
def tracker_save(entry: TrackerEntry):
    try:
        return save_entry(entry.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/tracker/{user_id}")
def tracker_get(user_id: str):
    try:
        return {
            "entries": get_entries(user_id),
            "reminders": compute_reminders(user_id),
        }
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/api/reminders/ics")
def reminders_ics(user_id: str):
    try:
        content = make_ics(user_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    return Response(
        content=content,
        media_type="text/calendar",
        headers={"Content-Disposition": 'attachment; filename="reminders.ics"'},
    )
