"""Data quality numbers for GET /api/meta.

One call tells a reviewer how much of the dataset is machine-checkable and how
old the rules are.
"""

from __future__ import annotations

from datetime import UTC, datetime

from engine.i18n import SUPPORTED_LANGUAGES
from engine.match import load_schemes


def _count_rules(scheme: dict) -> int:
    rules = scheme.get("rules") or []
    return len(rules)


def build_meta() -> dict:
    """Return counts, the oldest verification date and the language list."""
    schemes = load_schemes()
    statuses = {"converted": 0, "partial": 0, "not_structurable": 0}
    for scheme in schemes:
        status = str(scheme.get("rule_conversion_status") or "")
        if status in statuses:
            statuses[status] += 1

    dates = sorted(
        str(scheme["last_verified"])
        for scheme in schemes
        if str(scheme.get("last_verified") or "").strip()
    )
    with_rules = sum(1 for scheme in schemes if scheme.get("rules"))

    return {
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "schemes": {
            "total": len(schemes),
            "with_rules": with_rules,
            "converted": statuses["converted"],
            "partial": statuses["partial"],
            "not_structurable": statuses["not_structurable"],
            "rules": sum(_count_rules(scheme) for scheme in schemes),
        },
        "last_verified": {
            "oldest": dates[0] if dates else None,
            "newest": dates[-1] if dates else None,
        },
        "languages": list(SUPPORTED_LANGUAGES),
        "data": {
            "schemes_file_pattern": "data/schemes/*.yaml",
            "verification_log": "data/verification_log.csv",
            "rules_need_a_date": True,
        },
        "limits": [
            "Rules come from a compiled dataset. No portal was re-checked to set these dates.",
            "Schemes with no machine-readable rules can never be likely_eligible.",
        ],
    }
