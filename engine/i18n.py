"""Text for the strings the engine writes, in English, Telugu and Hindi.

Scheme text (name, benefit, steps, documents) comes from the YAML data and
stays in English. Only text the engine itself writes is translated here.
"""

from __future__ import annotations

import json
from functools import cache
from pathlib import Path

I18N_DIR = Path(__file__).resolve().parent / "i18n"
DEFAULT_LANGUAGE = "en"
SUPPORTED_LANGUAGES = ("en", "te", "hi")


def normalize_language(language: str | None) -> str:
    """Return a supported code, or English for anything else."""
    code = (language or "").strip().lower()[:2]
    return code if code in SUPPORTED_LANGUAGES else DEFAULT_LANGUAGE


@cache
def catalog(language: str) -> dict[str, str]:
    """Load one language file. Files do not change while the app runs."""
    path = I18N_DIR / f"{normalize_language(language)}.json"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, dict) else {}


def t(key: str, language: str = DEFAULT_LANGUAGE, **values: object) -> str:
    """Return the text for a key. Fall back to English, then to the key."""
    text = catalog(normalize_language(language)).get(key)
    if not text:
        text = catalog(DEFAULT_LANGUAGE).get(key, key)
    if not values:
        return text
    try:
        return text.format(**values)
    except (KeyError, IndexError, ValueError):
        return text


def value_label(value: object, language: str = DEFAULT_LANGUAGE) -> str:
    """Readable text for a profile value, e.g. "farmer" -> "రైతు".

    Unknown values are shown as they are, so a new option never breaks.
    """
    key = "value." + str(value).strip().lower()
    text = catalog(normalize_language(language)).get(key)
    if not text:
        text = catalog(DEFAULT_LANGUAGE).get(key, str(value))
    return text or str(value)


def all_keys(language: str = DEFAULT_LANGUAGE) -> set[str]:
    return set(catalog(language))
