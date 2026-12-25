import pytest
from django.core.exceptions import ValidationError

from apps.students.custom_fields import validate_custom_value


@pytest.mark.parametrize("value", ["0", "-42", "1.2345", "99999999999999.9999", "-99999999999999.9999"])
def test_valid_number_is_preserved(value):
    assert validate_custom_value("number", value) == value


@pytest.mark.parametrize("value", ["100000000000000", "1.23456", "NaN", "1e2", True])
def test_invalid_number_is_rejected_without_rounding(value):
    with pytest.raises(ValidationError):
        validate_custom_value("number", value)


@pytest.mark.parametrize("field_type,value", [("short_text", "example"), ("long_text", "example"),
                                               ("date", "2026-12-24"), ("yes_no", False)])
def test_other_typed_values(field_type, value):
    assert validate_custom_value(field_type, value) == value


@pytest.mark.parametrize("field_type,value", [("date", "2026-02-30"), ("yes_no", "false"),
                                               ("short_text", 1), ("unsupported", "x")])
def test_invalid_typed_values(field_type, value):
    with pytest.raises(ValidationError):
        validate_custom_value(field_type, value)


def test_dropdown_allows_an_offered_or_unchanged_historical_value():
    assert validate_custom_value("dropdown", "current", options=["current"], previous="old") == "current"
    assert validate_custom_value("dropdown", "old", options=["current"], previous="old") == "old"
    with pytest.raises(ValidationError):
        validate_custom_value("dropdown", "old", options=["current"])
