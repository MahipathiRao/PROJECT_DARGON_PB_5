"""Schema tests: every scheme file must be valid, and bad data must fail."""

from __future__ import annotations

import sys
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from engine import match  # noqa: E402
from engine.schema import Scheme, validate_scheme  # noqa: E402

SCHEMES_DIR = ROOT / "data" / "schemes"


def _files():
    return sorted(SCHEMES_DIR.glob("*.yaml"))


def test_there_are_scheme_files():
    assert len(_files()) == 31


@pytest.mark.parametrize("path", _files(), ids=lambda p: p.stem)
def test_scheme_file_is_valid(path):
    data = yaml.safe_load(path.read_text(encoding="utf-8"))
    validate_scheme(data, path.name)


def test_scheme_ids_are_unique():
    ids = [s["scheme_id"] for s in match.load_schemes()]
    assert len(ids) == len(set(ids))


def test_load_schemes_returns_validated_dicts():
    for scheme in match.load_schemes():
        Scheme.model_validate(scheme)


def test_unknown_key_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["surprise_key"] = "x"
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_bad_last_verified_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["last_verified"] = "21-11-2026"
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_unknown_rule_field_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["rules"] = [{"id": "r1", "text": "t", "field": "favourite_colour", "op": "==", "value": 1}]
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_rule_without_op_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["rules"] = [{"id": "r1", "text": "t", "field": "age"}]
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_unsupported_operator_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["rules"] = [{"id": "r1", "text": "t", "field": "age", "op": "~", "value": 1}]
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_rules_with_not_structurable_status_is_rejected():
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    data["rules"] = [{"id": "r1", "text": "t", "field": "age", "op": ">=", "value": 18}]
    data["rule_conversion_status"] = "not_structurable"
    with pytest.raises(ValueError):
        validate_scheme(data)


def test_rule_edit_reloads_without_restart(tmp_path, monkeypatch):
    path = tmp_path / "demo_scheme.yaml"
    data = yaml.safe_load(_files()[0].read_text(encoding="utf-8"))
    path.write_text(yaml.safe_dump(data), encoding="utf-8")

    monkeypatch.setattr(match, "SCHEMES_DIR", tmp_path)
    monkeypatch.setattr(match, "_SCHEME_CACHE", {"stamp": None, "schemes": []})

    first = match.load_schemes()
    assert [s["name"] for s in first] == [data["name"]]

    data["name"] = "Edited name for the cache test"
    path.write_text(yaml.safe_dump(data), encoding="utf-8")

    second = match.load_schemes()
    assert [s["name"] for s in second] == ["Edited name for the cache test"]


def test_cache_is_reused_without_changes(monkeypatch):
    monkeypatch.setattr(match, "_SCHEME_CACHE", {"stamp": None, "schemes": []})
    first = match.load_schemes()
    second = match.load_schemes()
    assert first is second
