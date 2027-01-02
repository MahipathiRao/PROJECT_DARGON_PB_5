"""Language layer and per-rule source line."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine.i18n import (  # noqa: E402
    SUPPORTED_LANGUAGES,
    all_keys,
    catalog,
    has_scheme_translations,
    localize_scheme,
    normalize_language,
    scheme_catalog,
    t,
    value_label,
)
from engine.match import analyze, load_schemes  # noqa: E402

TEXT = "I am 17, I study in class 11 in Andhra Pradesh, our income is 1.8 lakh"
SOURCE_KEYS = {"label", "note", "url", "last_verified", "verified_by", "eligibility_source"}


def test_supported_languages():
    assert SUPPORTED_LANGUAGES == ("en", "te", "hi")


@pytest.mark.parametrize("language", ["te", "hi"])
def test_catalog_has_the_same_keys_as_english(language):
    missing = all_keys("en") - all_keys(language)
    extra = all_keys(language) - all_keys("en")
    assert missing == set(), f"missing keys in {language}: {sorted(missing)}"
    assert extra == set(), f"unexpected keys in {language}: {sorted(extra)}"


@pytest.mark.parametrize("language", SUPPORTED_LANGUAGES)
def test_no_empty_text(language):
    empty = [key for key, value in catalog(language).items() if not str(value).strip()]
    assert empty == [], empty


def test_unknown_language_falls_back_to_english():
    assert normalize_language("fr") == "en"
    assert normalize_language(None) == "en"
    assert normalize_language("TE") == "te"
    assert t("disclaimer", "fr") == t("disclaimer", "en")


@pytest.mark.parametrize("language", ["te", "hi"])
def test_analyze_writes_in_the_chosen_language(language):
    output = analyze(TEXT, language=language)
    assert output["language"] == language
    assert output["disclaimer"] == t("disclaimer", language)
    assert output["disclaimer"] != t("disclaimer", "en")
    for result in output["results"]:
        assert result["verdict_label"] == t(f"verdict.{result['verdict']}", language)
        for reason in result["reasons"]:
            assert str(reason["explanation"]).strip() != "", reason


def test_profile_values_are_translated():
    assert value_label("farmer", "te") == "రైతు"
    assert value_label("farmer", "en") == "farmer"
    assert value_label(True, "hi") == "हाँ"
    assert value_label("something_new", "te") == "something_new"


def test_question_text_is_translated():
    output = analyze("I am 17 in Andhra Pradesh", language="te")
    assert output["questions"], "expected follow-up questions"
    for question in output["questions"]:
        assert question["question"] == t(f"question.{question['field']}", "te")
        assert question["question"] != t(f"question.{question['field']}", "en")


@pytest.mark.parametrize("language", SUPPORTED_LANGUAGES)
def test_every_reason_has_a_source_line(language):
    output = analyze(TEXT, language=language)
    checked = 0
    for result in output["results"]:
        assert result["source"]["url"], result["scheme_id"]
        for reason in result["reasons"]:
            source = reason["source"]
            assert set(source) >= SOURCE_KEYS, reason
            assert str(source["url"]).startswith("http"), reason
            assert source["last_verified"], reason
            checked += 1
    assert checked > 0


def test_source_line_matches_the_scheme_file():
    schemes = {s["scheme_id"]: s for s in load_schemes()}
    for result in analyze(TEXT)["results"]:
        scheme = schemes[result["scheme_id"]]
        assert result["source"]["url"] == scheme["official_source"]
        assert result["source"]["last_verified"] == scheme["last_verified"]


def _collect_rule_ids(rules):
    ids = {}
    for rule in rules or []:
        if rule.get("id") and rule.get("text"):
            ids[rule["id"]] = rule["text"]
        for key in ("all_of", "any_of"):
            if key in rule:
                ids.update(_collect_rule_ids(rule[key]))
    return ids


@pytest.mark.parametrize("language", ["te", "hi"])
def test_scheme_catalog_parity_and_analyze_flag(language):
    assert has_scheme_translations(language) is True
    cat = scheme_catalog(language)
    schemes = {s["scheme_id"]: s for s in load_schemes()}
    assert set(cat) == set(schemes)

    for sid, scheme in schemes.items():
        tr = cat[sid]
        for field in (
            "name",
            "benefit",
            "where_to_apply",
            "terms_and_conditions",
            "does_not_provide",
            "when_it_may_help",
            "deadline",
        ):
            if scheme.get(field):
                assert isinstance(tr.get(field), str) and tr[field].strip(), (language, sid, field)
        for field in ("documents", "steps", "unresolved_conditions"):
            expected = scheme.get(field) or []
            if expected:
                actual = tr.get(field)
                assert isinstance(actual, list) and len(actual) == len(expected), (
                    language,
                    sid,
                    field,
                )
                assert all(isinstance(x, str) and x.strip() for x in actual), (
                    language,
                    sid,
                    field,
                )
        expected_rules = _collect_rule_ids(scheme.get("rules"))
        if expected_rules:
            actual_rules = tr.get("rules")
            assert isinstance(actual_rules, dict), (language, sid, "rules")
            assert set(actual_rules) == set(expected_rules), (language, sid, "rules")
            assert all(isinstance(v, str) and v.strip() for v in actual_rules.values()), (
                language,
                sid,
                "rules",
            )

        localized = localize_scheme(scheme, language)
        assert localized["name"] == tr["name"]
        assert localized["name"] != scheme["name"] or sid == "pm_kisan"

    output = analyze(TEXT, language=language)
    assert output["schemes_translated"] is True
