"""Rules x profile to PASS/UNVERIFIED/FAIL with reasons, plus analyze().

Scheme data is read from data/schemes/*.yaml (project root). Schemes are
cached until a file changes; treat the returned data as read-only.
"""

import re
from pathlib import Path
from typing import Any

import yaml

from engine.checklist import build_checklist
from engine.extract_profile import _normalize_digits, extract_profile
from engine.guardrails import check_wording, mask_sensitive
from engine.i18n import (
    eligibility_source_label,
    has_scheme_translations,
    localize_scheme,
    normalize_language,
    t,
    value_label,
)
from engine.schema import PROFILE_FIELDS, validate_scheme

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SCHEMES_DIR = PROJECT_ROOT / "data" / "schemes"

# Every string the engine writes comes from engine/i18n/*.json, so the
# output follows the language the user picked. Scheme text stays as stored.

VERDICT_ORDER = {
    "likely_eligible": 0,
    "possibly_eligible": 1,
    "needs_verification": 2,
    "not_eligible": 3,
}

CHOICE_FIELDS = {
    "state": ["Andhra Pradesh"],
    "category": ["SC", "ST", "BC", "OC", "EWS", "MINORITY"],
    "education_level": ["primary", "secondary", "intermediate", "graduate", "postgraduate"],
    "occupation": [
        "student",
        "farmer",
        "daily_wage",
        "auto_driver",
        "self_employed",
        "salaried",
        "unemployed",
        "homemaker",
        "retired",
        "other",
    ],
    "gender": ["female", "male", "other"],
}

# field -> (kind, options). The question text comes from engine/i18n/*.json
# under the key "question.<field>".
QUESTION_META = {
    "age": ("number", None),
    "annual_family_income": ("number", None),
    "category": ("choice", CHOICE_FIELDS["category"]),
    "education_level": ("choice", CHOICE_FIELDS["education_level"]),
    "occupation": ("choice", CHOICE_FIELDS["occupation"]),
    "land_acres": ("number", None),
    "has_bank_account": ("bool", None),
    "has_ration_card": ("bool", None),
    "has_disability": ("bool", None),
    "gender": ("bool", None),
    "state": ("choice", CHOICE_FIELDS["state"]),
}

# Keyword groups: a group counts toward relevance when the user's text uses one
# of its words and the scheme fits the group (see relevance()).
KEYWORD_GROUPS = {
    "education": {
        "words": [
            "student",
            "school",
            "college",
            "scholarship",
            "fees",
            "study",
            "class",
            "degree",
            "bsc",
            "education",
            "masters",
            "postgraduate",
            "pg",
            "mtech",
            "mba",
            "విద్యార్థి",
            "చదువు",
            "छात्र",
            "पढ़",
            "తరగతి",
            "कक्षा",
        ],
        "categories": ["education"],
    },
    "agriculture": {
        "words": [
            "farmer",
            "farm",
            "crop",
            "rythu",
            "agriculture",
            "seeds",
            "land",
            "రైతు",
            "కిసాన",
            "किसान",
            "పంట",
        ],
        "categories": ["agriculture"],
    },
    "pension": {
        "words": [
            "pension",
            "old age",
            "elderly",
            "senior",
            "retired",
            "పెన్షన్",
            "పింఛన్",
            "पेंशन",
            "పదవీ విరమణ",
        ],
        "categories": ["pension"],
    },
    "health": {
        "words": [
            "health",
            "hospital",
            "medical",
            "insurance",
            "treatment",
            "sick",
            "ఆరోగ్యం",
            "అసుపత్రి",
            "स्वास्थ्य",
            "अस्पताल",
        ],
        "categories": ["health"],
    },
    "housing": {
        "words": ["house", "housing", "home", "shelter", "roof", "ఇల్లు", "ఇల్ల", "घर", "मकान"],
        "categories": ["housing"],
    },
    "travel": {
        "words": ["bus", "travel", "commute", "apsrtc", "work", "job", "training"],
        "categories": ["livelihood"],
    },
    "women": {
        "words": [
            "woman",
            "women",
            "mother",
            "girl",
            "widow",
            "mahila",
            "మహిళ",
            "అమ్మ",
            "महिला",
            "स्त्री",
            "लड़की",
        ],
        "categories": ["women"],
    },
    "livelihood": {
        "words": [
            "business",
            "loan",
            "enterprise",
            "self employed",
            "self-employed",
            "shop",
            "income",
            "daily wage",
            "job",
        ],
        "categories": ["livelihood"],
    },
}


# Cache of the parsed scheme files. The key is the list of file names with
# their change time and size, so an edit to any file reloads it on the next
# call without a restart (G3: rules must stay editable).
_SCHEME_CACHE: dict[str, Any] = {"stamp": None, "schemes": []}


def _scheme_files() -> list[Path]:
    return sorted(SCHEMES_DIR.glob("*.yaml"))


def _scheme_stamp() -> tuple:
    stamp = []
    for path in _scheme_files():
        stat = path.stat()
        stamp.append((path.name, stat.st_mtime_ns, stat.st_size))
    return tuple(stamp)


def load_schemes():
    """Load and validate every data/schemes/*.yaml file.

    The result is cached until a file changes. Do not mutate it.
    """
    stamp = _scheme_stamp()
    if _SCHEME_CACHE["stamp"] == stamp:
        return _SCHEME_CACHE["schemes"]
    schemes = []
    for path in _scheme_files():
        with path.open(encoding="utf-8") as handle:
            data = yaml.safe_load(handle)
        if isinstance(data, dict):
            schemes.append(validate_scheme(data, path.name))
    _SCHEME_CACHE["stamp"] = stamp
    _SCHEME_CACHE["schemes"] = schemes
    return schemes


def _has_word(text, word):
    return re.search(r"\b" + re.escape(word) + r"\b", text) is not None


def relevance(scheme, text_lower, profile=None):
    """Count the keyword groups that make this scheme relevant to the user.

    Rule: a group scores 1 when
      (a) any of its words appears in the user's text, AND
      (b) the scheme's category is in the group's categories, OR any of its
          words appears in the scheme's name or when_it_may_help.
    The score is the number of groups that score. `profile` is accepted for
    the calling convention but relevance is driven by the user's text only.
    """
    scheme_text = " ".join(
        str(scheme.get(key) or "") for key in ("name", "when_it_may_help")
    ).lower()
    category = scheme.get("category")
    score = 0
    for group in KEYWORD_GROUPS.values():
        if not any(_has_word(text_lower, word) for word in group["words"]):
            continue
        in_categories = category in group["categories"]
        in_scheme_text = any(_has_word(scheme_text, word) for word in group["words"])
        if in_categories or in_scheme_text:
            score += 1
    return score


def _field_label(field, language):
    """Readable field name in the chosen language, for use inside a sentence."""
    return t(f"field.{field}", language) if field else str(field)


def _not_eligible_by_rule(rule_id, text, field, op, value, actual_text, language="en"):
    return {
        "rule_id": rule_id,
        "text": text,
        "result": "FAIL",
        "explanation": t(
            "rule_fail",
            language,
            field=_field_label(field, language),
            actual=value_label(actual_text, language),
            op=op,
            value=value_label(value, language),
        ),
    }


def _evaluate_group(rule, profile, language="en"):
    """Evaluate an all_of / any_of group. Returns {rule_id, text, result, explanation}."""
    rule_id = rule.get("id")
    text = rule.get("text") or ""
    is_all = "all_of" in rule
    children = (rule.get("all_of") if is_all else rule.get("any_of")) or []
    reasons = [evaluate_rule(child, profile, language) for child in children]
    results = {reason["result"] for reason in reasons}
    if is_all:
        if "FAIL" in results:
            result = "FAIL"
        elif results == {"PASS"}:
            result = "PASS"
        else:
            result = "UNVERIFIED"
    else:
        if "PASS" in results:
            result = "PASS"
        elif reasons and results == {"FAIL"}:
            result = "FAIL"
        else:
            result = "UNVERIFIED"
    explanation = " ; ".join(reason["explanation"] for reason in reasons)
    return {"rule_id": rule_id, "text": text, "result": result, "explanation": explanation}


def evaluate_rule(rule, profile, language="en"):
    """Check one rule against the profile. Returns {rule_id, text, result, explanation}.

    A rule may also be a group: {"id", "all_of": [...]} or {"id", "any_of": [...]}.
    """
    if "all_of" in rule or "any_of" in rule:
        return _evaluate_group(rule, profile, language)
    rule_id = rule.get("id")
    text = rule.get("text")
    field = rule.get("field")
    op = rule.get("op")
    value = rule.get("value")
    base = {"rule_id": rule_id, "text": text}

    # A state rule that names "All India" applies everywhere, so it does not
    # need the user's state.
    if field == "state" and value == "All India":
        return {**base, "result": "PASS", "explanation": t("all_india", language)}

    if profile.get(field) is None:
        return {
            **base,
            "result": "UNVERIFIED",
            "explanation": t("unknown_field", language, field=_field_label(field, language)),
        }

    actual = profile[field]
    try:
        if op == "<=":
            ok = actual <= value
        elif op == ">=":
            ok = actual >= value
        elif op == "==":
            ok = actual == value
        elif op == "!=":
            ok = actual != value
        elif op == "in":
            ok = actual in (value or [])
        elif op == "not_in":
            ok = actual not in (value or [])
        elif op == "bool":
            ok = actual == value
        else:
            return {
                **base,
                "result": "UNVERIFIED",
                "explanation": t("unsupported_op", language, op=op),
            }
    except TypeError:
        return {
            **base,
            "result": "UNVERIFIED",
            "explanation": t("compare_failed", language, field=_field_label(field, language)),
        }

    if ok:
        return {
            **base,
            "result": "PASS",
            "explanation": t(
                "rule_pass",
                language,
                field=_field_label(field, language),
                value=value_label(actual, language),
            ),
        }
    return _not_eligible_by_rule(rule_id, text, field, op, value, actual, language)


def _rule_source(scheme, language):
    """Provenance for one rule: where it comes from and when it was checked."""
    return {
        "label": t("source_label", language),
        "note": t("source_note", language),
        "url": scheme.get("official_source"),
        "last_verified": scheme.get("last_verified"),
        "verified_by": scheme.get("verified_by") or None,
        "eligibility_source": eligibility_source_label(scheme.get("eligibility_source"), language),
        "criteria_text": scheme.get("criteria_text") or None,
    }


def scheme_verdict(scheme, profile, language="en"):
    """Return (verdict, reasons) for one scheme.

    No rules -> needs_verification. Any FAIL -> not_eligible.
    Any UNVERIFIED -> possibly_eligible. All PASS -> possibly_eligible if the scheme
    has unresolved_conditions (with an extra reason listing them), else likely_eligible.
    Every reason carries the source line for the rule.
    """
    source = _rule_source(scheme, language)
    rules = scheme.get("rules") or []
    if not rules:
        return "needs_verification", [
            {
                "rule_id": "no_machine_rules",
                "text": t("no_rules_text", language),
                "result": "UNVERIFIED",
                "explanation": t("no_rules_explanation", language),
                "source": source,
            }
        ]

    reasons = [evaluate_rule(rule, profile, language) for rule in rules]
    for reason in reasons:
        reason["source"] = source
    results = {reason["result"] for reason in reasons}
    if "FAIL" in results:
        return "not_eligible", reasons
    if "UNVERIFIED" in results:
        return "possibly_eligible", reasons
    unresolved = list(scheme.get("unresolved_conditions") or [])
    if unresolved:
        reasons.append(
            {
                "rule_id": "unresolved_conditions",
                "text": t("unresolved_text", language),
                "result": "UNVERIFIED",
                "explanation": t(
                    "unresolved_explanation",
                    language,
                    items="; ".join(str(item) for item in unresolved),
                ),
                "source": source,
            }
        )
        return "possibly_eligible", reasons
    return "likely_eligible", reasons


def _rule_fields(rule):
    """Yield the profile field of a rule, walking into all_of / any_of children."""
    if "all_of" in rule or "any_of" in rule:
        for child in (rule.get("all_of") or []) + (rule.get("any_of") or []):
            yield from _rule_fields(child)
    elif rule.get("field"):
        yield rule["field"]


def missing_fields(schemes):
    """Return the set of profile fields used by any rule in these schemes."""
    fields = set()
    for scheme in schemes:
        for rule in scheme.get("rules") or []:
            fields.update(_rule_fields(rule))
    return fields


def _to_number(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        try:
            return float(value.replace(",", "").strip())
        except ValueError:
            return None
    return None


def _clean_value(field, value):
    """Return the cleaned value for a profile field, or None if invalid."""
    if field == "gender" and isinstance(value, bool):
        return "female" if value else "male"
    if field in CHOICE_FIELDS:
        if not isinstance(value, str):
            return None
        for option in CHOICE_FIELDS[field]:
            if value.strip().lower() == option.lower():
                return option
        return None
    if field == "age":
        number = _to_number(value)
        if number is None or not 1 <= round(number) <= 110:
            return None
        return int(round(number))
    if field == "annual_family_income":
        number = _to_number(value)
        if number is None or round(number) < 0:
            return None
        return int(round(number))
    if field == "land_acres":
        number = _to_number(value)
        if number is None or number < 0:
            return None
        return number
    if field in ("has_bank_account", "has_ration_card", "has_disability"):
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            lowered = value.strip().lower()
            if lowered in ("yes", "true"):
                return True
            if lowered in ("no", "false"):
                return False
        return None
    return None


def _validate_fields(values):
    """Return (clean_dict, warnings). Unknown keys and invalid values are dropped."""
    clean = {}
    warnings = []
    for key, value in values.items():
        if value is None:
            continue
        if key not in PROFILE_FIELDS:
            warnings.append(f"Ignored unknown field '{key}'.")
            continue
        cleaned = _clean_value(key, value)
        if cleaned is None:
            warnings.append(f"Ignored invalid value for {key}: {value!r}.")
            continue
        clean[key] = cleaned
    return clean, warnings


def apply_answers(profile, answers):
    """Return profile merged with validated answers. Raises ValueError if any answer is rejected."""
    clean, warnings = _validate_fields(answers or {})
    if warnings:
        raise ValueError(" ".join(warnings))
    merged = dict(profile or {})
    merged.update(clean)
    return merged


def _question_for(field, language="en"):
    kind, options = QUESTION_META[field]
    return {
        "field": field,
        "question": t(f"question.{field}", language),
        "label": _field_label(field, language),
        "kind": kind,
        "options": options,
    }


def _scheme_result(scheme, relevance_score, verdict, reasons, language="en"):
    localized = localize_scheme(scheme, language)
    return {
        "scheme_id": localized.get("scheme_id"),
        "name": localized.get("name"),
        "level": localized.get("level"),
        "state": localized.get("state"),
        "category": localized.get("category"),
        "benefit": localized.get("benefit"),
        "official_source": localized.get("official_source"),
        "last_verified": localized.get("last_verified"),
        "rule_conversion_status": localized.get("rule_conversion_status"),
        "manual_verification_required": bool(localized.get("manual_verification_required")),
        "unresolved_conditions": list(localized.get("unresolved_conditions") or []),
        "verdict": verdict,
        "verdict_label": t(f"verdict.{verdict}", language),
        "source": _rule_source(localized, language),
        "relevance": relevance_score,
        "reasons": reasons,
        "documents": localized.get("documents") or [],
        "steps": localized.get("steps") or [],
        "deadline": localized.get("deadline"),
        "deadline_date": localized.get("deadline_date"),
        "context": {
            "where_to_apply": localized.get("where_to_apply"),
            "terms_and_conditions": localized.get("terms_and_conditions"),
            "does_not_provide": localized.get("does_not_provide"),
            "when_it_may_help": localized.get("when_it_may_help"),
        },
        "checklist": build_checklist(localized),
    }


def _collect_generated_strings(output):
    """Strings the engine itself writes. Scheme-authored text is excluded:
    the source data may quote terms such as "not a guaranteed job" in
    does_not_provide, and that is the official wording, not an engine claim."""
    generated = [output["disclaimer"], output["selection_note"]]
    generated.extend(output["warnings"])
    generated.extend(q["question"] for q in output["questions"])
    for result in output["results"]:
        generated.extend(reason["explanation"] for reason in result["reasons"])
    for item in output["not_matching"]:
        generated.extend(reason["explanation"] for reason in item["reasons"])
    return [text for text in generated if text]


def analyze(text, language="en", profile_overrides=None):
    """Turn a plain-language situation into scheme results and follow-up questions.

    The language code picks the text for everything the engine writes. Scheme
    names, benefits and steps stay as stored in the YAML data.
    """
    language = normalize_language(language)
    masked, _ = mask_sensitive(text or "")
    masked = _normalize_digits(masked)
    text_lower = masked.lower()

    extracted = extract_profile(text or "", language)
    profile = dict(extracted["profile"])
    warnings = list(extracted["warnings"])
    overrides, override_warnings = _validate_fields(profile_overrides or {})
    profile.update(overrides)
    warnings.extend(override_warnings)

    candidates = []  # relevance > 0, not not_eligible
    fallback = []  # relevance == 0, not not_eligible
    not_matching = []
    for scheme in load_schemes():
        rel = relevance(scheme, text_lower, profile)
        localized_scheme = localize_scheme(scheme, language)
        verdict, reasons = scheme_verdict(localized_scheme, profile, language)
        result = _scheme_result(scheme, rel, verdict, reasons, language)
        if rel > 0 and verdict == "not_eligible":
            not_matching.append(
                {
                    "scheme_id": scheme.get("scheme_id"),
                    "name": result["name"],
                    "reasons": [r for r in reasons if r["result"] == "FAIL"],
                }
            )
        elif rel > 0:
            candidates.append((scheme, result))
        elif verdict != "not_eligible":
            fallback.append((scheme, result))

    if candidates:
        chosen = candidates
        selection_note = ""
    else:
        chosen = fallback
        selection_note = t("selection_note", language)

    chosen.sort(key=lambda pair: (-pair[1]["relevance"], VERDICT_ORDER[pair[1]["verdict"]]))
    results = [result for _, result in chosen]

    seen = set()
    missing = []
    for scheme, _ in chosen:
        for rule in scheme.get("rules") or []:
            field = rule.get("field")
            if not field or field in seen or field in profile:
                continue
            if field == "state" and rule.get("value") == "All India":
                continue
            seen.add(field)
            missing.append(field)
    questions = [_question_for(field, language) for field in missing]

    output = {
        "language": language,
        "schemes_translated": has_scheme_translations(language),
        "profile": profile,
        "warnings": warnings,
        "missing_fields": missing,
        "questions": questions,
        "results": results,
        "not_matching": not_matching,
        "selection_note": selection_note,
        "disclaimer": t("disclaimer", language),
    }

    violations = check_wording(_collect_generated_strings(output))
    if violations:
        raise ValueError("; ".join(violations))
    return output
