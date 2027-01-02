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


_ELIGIBILITY_SOURCE_KEYS = {
    "dataset eligibility_criteria": "eligibility_source.dataset",
    "dataset eligibility_criteria; curated rules: data/rule_overrides.yaml": (
        "eligibility_source.dataset_curated"
    ),
}

_LOCALIZABLE_SCALAR_FIELDS = (
    "name",
    "benefit",
    "where_to_apply",
    "terms_and_conditions",
    "does_not_provide",
    "when_it_may_help",
    "deadline",
    "criteria_text",
    "notes",
)

_LOCALIZABLE_LIST_FIELDS = (
    "documents",
    "steps",
    "unresolved_conditions",
)


def eligibility_source_label(value: object, language: str = DEFAULT_LANGUAGE) -> str | None:
    """Translate known eligibility_source metadata strings into the chosen language."""
    if not value:
        return None
    raw = str(value).strip()
    key = _ELIGIBILITY_SOURCE_KEYS.get(raw)
    return t(key, language) if key else raw


@cache
def scheme_catalog(language: str) -> dict[str, dict]:
    """Load localized scheme content (schemes_<lang>.json), or {} if unavailable."""
    code = normalize_language(language)
    if code == DEFAULT_LANGUAGE:
        return {}
    path = I18N_DIR / f"schemes_{code}.json"
    if not path.exists():
        return {}
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    return data if isinstance(data, dict) else {}


def has_scheme_translations(language: str) -> bool:
    """True when a localized scheme catalog exists for the given language."""
    return bool(scheme_catalog(language))


def _localize_rules(rules: list[dict], rule_texts: dict[str, str]) -> list[dict]:
    localized_rules = []
    for rule in rules:
        rid = rule.get("id")
        updated = dict(rule)
        if rid in rule_texts and rule_texts[rid]:
            updated["text"] = rule_texts[rid]
        for group_key in ("all_of", "any_of"):
            if group_key in rule and isinstance(rule[group_key], list):
                updated[group_key] = _localize_rules(rule[group_key], rule_texts)
        localized_rules.append(updated)
    return localized_rules


def localize_scheme(scheme: dict, language: str = DEFAULT_LANGUAGE) -> dict:
    """Return a copy of scheme with display text translated when available.

    Never mutates the input dict (which may be shared from the YAML cache).
    """
    code = normalize_language(language)
    localized = dict(scheme)
    if localized.get("eligibility_source"):
        localized["eligibility_source"] = eligibility_source_label(
            localized["eligibility_source"], code
        )

    translations = scheme_catalog(code).get(str(scheme.get("scheme_id") or ""))
    if not translations:
        return localized

    for field in _LOCALIZABLE_SCALAR_FIELDS:
        if translations.get(field):
            localized[field] = translations[field]

    for field in _LOCALIZABLE_LIST_FIELDS:
        if translations.get(field) and isinstance(translations[field], list):
            localized[field] = list(translations[field])

    rule_texts = translations.get("rules")
    if rule_texts and isinstance(rule_texts, dict) and scheme.get("rules"):
        localized["rules"] = _localize_rules(scheme["rules"], rule_texts)

    return localized
