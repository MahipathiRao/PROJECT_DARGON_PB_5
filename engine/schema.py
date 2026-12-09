"""Pydantic models for a scheme file in data/schemes/*.yaml.

Bad data must fail at test time, not at demo time. Every file is validated
when it is loaded and again by tests/test_schema.py.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

PROFILE_FIELDS = (
    "state",
    "age",
    "annual_family_income",
    "category",
    "education_level",
    "occupation",
    "land_acres",
    "gender",
    "has_bank_account",
    "has_ration_card",
    "has_disability",
)

OPERATORS = ("<=", ">=", "==", "!=", "in", "not_in", "bool")
LEVELS = ("central", "state")
CONVERSION_STATUSES = ("converted", "partial", "not_structurable")
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")


class Rule(BaseModel):
    """One checkable rule, or a group of rules joined by all_of / any_of."""

    model_config = ConfigDict(extra="forbid")

    id: str = Field(min_length=1)
    text: str = Field(min_length=1)
    field: str | None = None
    op: Literal["<=", ">=", "==", "!=", "in", "not_in", "bool"] | None = None
    value: Any = None
    all_of: list[Rule] | None = None
    any_of: list[Rule] | None = None

    @field_validator("field")
    @classmethod
    def _known_field(cls, value: str | None) -> str | None:
        if value is not None and value not in PROFILE_FIELDS:
            raise ValueError(f"unknown profile field: {value}")
        return value

    @model_validator(mode="after")
    def _is_checkable(self) -> Rule:
        is_group = self.all_of is not None or self.any_of is not None
        if is_group:
            children = (self.all_of or []) + (self.any_of or [])
            if not children:
                raise ValueError(f"rule {self.id} has an empty group")
            return self
        if not self.field or not self.op:
            raise ValueError(f"rule {self.id} needs field and op, or all_of / any_of")
        if self.op in ("in", "not_in") and not isinstance(self.value, list):
            raise ValueError(f"rule {self.id} with op {self.op} needs a list value")
        return self


class Scheme(BaseModel):
    """One government scheme. Unknown keys are rejected to catch typos."""

    model_config = ConfigDict(extra="forbid")

    scheme_id: str = Field(min_length=1, pattern=r"^[a-z0-9_]+$")
    name: str = Field(min_length=1)
    level: Literal["central", "state"]
    state: str = Field(min_length=1)
    category: str = Field(min_length=1)
    benefit: str = ""
    official_source: str = Field(min_length=1)
    last_verified: str
    verified_by: str = ""
    criteria_text: str = ""
    rules: list[Rule] = Field(default_factory=list)
    documents: list[str] = Field(default_factory=list)
    steps: list[str] = Field(default_factory=list)
    deadline: str | None = None
    deadline_date: str | None = None
    notes: str = ""
    where_to_apply: str = ""
    terms_and_conditions: str = ""
    does_not_provide: str = ""
    when_it_may_help: str = ""
    rule_conversion_status: Literal["converted", "partial", "not_structurable"]
    eligibility_source: str = ""
    unresolved_conditions: list[str] = Field(default_factory=list)
    manual_verification_required: bool = False

    @field_validator("official_source")
    @classmethod
    def _is_url(cls, value: str) -> str:
        if not value.startswith(("http://", "https://")):
            raise ValueError(f"official_source must be a URL, got {value!r}")
        return value

    @field_validator("last_verified")
    @classmethod
    def _is_date(cls, value: str) -> str:
        if not DATE_PATTERN.match(value):
            raise ValueError(f"last_verified must be YYYY-MM-DD, got {value!r}")
        try:
            date.fromisoformat(value)
        except ValueError as exc:
            raise ValueError(f"last_verified is not a real date: {value!r}") from exc
        return value

    @model_validator(mode="after")
    def _status_matches_rules(self) -> Scheme:
        if self.rules and self.rule_conversion_status == "not_structurable":
            raise ValueError("scheme has rules but status is not_structurable")
        if not self.rules and self.rule_conversion_status == "converted":
            raise ValueError("scheme has no rules but status is converted")
        return self


def validate_scheme(data: Any, source: str = "<data>") -> dict:
    """Validate one scheme dict. Returns a plain dict. Raises ValueError on bad data.

    Unset optional keys are left out. A dumped `all_of: None` would make a
    plain rule look like a group and would never pass.
    """
    try:
        scheme = Scheme.model_validate(data)
    except Exception as exc:  # pydantic ValidationError
        raise ValueError(f"invalid scheme file {source}: {exc}") from exc
    return scheme.model_dump(exclude_none=True)
