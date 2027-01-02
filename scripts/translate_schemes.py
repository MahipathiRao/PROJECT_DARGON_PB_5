#!/usr/bin/env python3
"""Translate every scheme's display text into Telugu and Hindi.

Reads data/schemes/*.yaml and writes engine/i18n/schemes_te.json and
engine/i18n/schemes_hi.json, which engine/i18n.py loads at runtime.

Uses the public Google Translate web endpoint (no API key). Curated names and
benefits from app/src/schemeTranslations.js are kept when present. Run from the
project root:  python scripts/translate_schemes.py
"""

from __future__ import annotations

import json
import re
import sys
import time
from pathlib import Path

import requests
import yaml

ROOT = Path(__file__).resolve().parent.parent
SCHEMES_DIR = ROOT / "data" / "schemes"
I18N_DIR = ROOT / "engine" / "i18n"
CURATED_PATH = ROOT / "app" / "src" / "schemeTranslations.js"
LANGUAGES = ("te", "hi")

SCALAR_FIELDS = (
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
LIST_FIELDS = ("documents", "steps", "unresolved_conditions")

ENDPOINT = "https://translate.googleapis.com/translate_a/single"
BATCH_SIZE = 20
SESSION = requests.Session()


def load_schemes() -> dict[str, dict]:
    schemes = {}
    for path in sorted(SCHEMES_DIR.glob("*.yaml")):
        with path.open(encoding="utf-8") as handle:
            data = yaml.safe_load(handle)
        if isinstance(data, dict) and data.get("scheme_id"):
            schemes[data["scheme_id"]] = data
    return schemes


def load_curated() -> dict[str, dict[str, dict]]:
    """Read name/benefit overrides from app/src/schemeTranslations.js."""
    if not CURATED_PATH.exists():
        return {}
    text = CURATED_PATH.read_text(encoding="utf-8")
    curated: dict[str, dict[str, dict]] = {}
    entry = re.compile(
        r"'((?:[^'\\]|\\.)+)':\s*\{\s*name:\s*'((?:[^'\\]|\\.)*)',\s*"
        r"benefit:\s*'((?:[^'\\]|\\.)*)',?\s*\}",
        re.S,
    )
    for lang in LANGUAGES:
        block = re.search(
            rf"^\s*{lang}:\s*\{{\s*$(.*?)^\s*\}},\s*$",
            text,
            re.M | re.S,
        )
        if not block:
            continue
        curated[lang] = {
            unescape(m.group(1)): {
                "name": unescape(m.group(2)),
                "benefit": unescape(m.group(3)),
            }
            for m in entry.finditer(block.group(1))
        }
    return curated


def unescape(value: str) -> str:
    return value.replace("\\'", "'").replace("\\\\", "\\")


def collect_rule_texts(rules, out: dict[str, str] | None = None) -> dict[str, str]:
    out = {} if out is None else out
    for rule in rules or []:
        if rule.get("id") and rule.get("text") and str(rule["text"]).strip():
            out[rule["id"]] = str(rule["text"]).strip()
        for key in ("all_of", "any_of"):
            if isinstance(rule.get(key), list):
                collect_rule_texts(rule[key], out)
    return out


def translate_batch(texts: list[str], lang: str) -> list[str]:
    """Translate a list of single-line strings, preserving order."""
    cleaned = [" ".join(str(text).split()) for text in texts]
    joined = "\n".join(cleaned)
    for attempt in range(4):
        try:
            response = SESSION.post(
                ENDPOINT,
                params={"client": "gtx", "sl": "en", "tl": lang, "dt": "t"},
                data={"q": joined},
                timeout=30,
            )
            if response.status_code == 429 or response.status_code >= 500:
                raise requests.RequestException(f"HTTP {response.status_code}")
            response.raise_for_status()
            payload = response.json()
            translated = "".join(segment[0] for segment in payload[0])
            lines = [line.strip() for line in translated.split("\n")]
            if len(lines) != len(cleaned):
                # Line count changed; translate one by one to stay exact.
                return [translate_one(text, lang) for text in cleaned]
            return lines
        except (requests.RequestException, ValueError, IndexError, TypeError):
            if attempt == 3:
                raise
            time.sleep(1.5 * (attempt + 1))
    return cleaned


def translate_one(text: str, lang: str) -> str:
    for attempt in range(4):
        try:
            response = SESSION.post(
                ENDPOINT,
                params={"client": "gtx", "sl": "en", "tl": lang, "dt": "t"},
                data={"q": " ".join(str(text).split())},
                timeout=30,
            )
            if response.status_code == 429 or response.status_code >= 500:
                raise requests.RequestException(f"HTTP {response.status_code}")
            response.raise_for_status()
            payload = response.json()
            return "".join(segment[0] for segment in payload[0]).strip()
        except (requests.RequestException, ValueError, IndexError, TypeError):
            if attempt == 3:
                raise
            time.sleep(1.5 * (attempt + 1))
    return text


def translate_all(strings: set[str], lang: str) -> dict[str, str]:
    ordered = sorted(s for s in strings if str(s).strip())
    result: dict[str, str] = {}
    for start in range(0, len(ordered), BATCH_SIZE):
        batch = ordered[start : start + BATCH_SIZE]
        translated = translate_batch(batch, lang)
        for source, target in zip(batch, translated, strict=True):
            result[source] = target
        done = min(start + BATCH_SIZE, len(ordered))
        print(f"  [{lang}] {done}/{len(ordered)} strings")
        time.sleep(0.3)
    return result


def build_catalog(schemes: dict[str, dict], lang: str, curated: dict) -> dict:
    needed: set[str] = set()
    rule_ids: dict[str, dict[str, str]] = {}
    for sid, scheme in schemes.items():
        for field in SCALAR_FIELDS:
            value = scheme.get(field)
            if isinstance(value, str) and value.strip():
                needed.add(value.strip())
        for field in LIST_FIELDS:
            for item in scheme.get(field) or []:
                if str(item).strip():
                    needed.add(str(item).strip())
        rules = collect_rule_texts(scheme.get("rules"))
        rule_ids[sid] = rules
        needed.update(rules.values())

    translations = translate_all(needed, lang)

    catalog = {}
    for sid, scheme in schemes.items():
        entry: dict = {}
        for field in SCALAR_FIELDS:
            value = scheme.get(field)
            if isinstance(value, str) and value.strip():
                entry[field] = translations[value.strip()]
        for field in LIST_FIELDS:
            items = [str(item).strip() for item in (scheme.get(field) or []) if str(item).strip()]
            if items:
                entry[field] = [translations[item] for item in items]
        if rule_ids[sid]:
            entry["rules"] = {rid: translations[text] for rid, text in rule_ids[sid].items()}
        override = curated.get(sid) or {}
        for field in ("name", "benefit"):
            if override.get(field):
                entry[field] = override[field]
        catalog[sid] = entry
    return catalog


def main() -> None:
    schemes = load_schemes()
    curated = load_curated()
    I18N_DIR.mkdir(parents=True, exist_ok=True)
    for lang in LANGUAGES:
        print(f"Translating {len(schemes)} schemes into {lang}...")
        catalog = build_catalog(schemes, lang, curated.get(lang) or {})
        out_path = I18N_DIR / f"schemes_{lang}.json"
        out_path.write_text(
            json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
        print(f"Wrote {out_path} ({len(catalog)} schemes)")


if __name__ == "__main__":
    sys.exit(main())
