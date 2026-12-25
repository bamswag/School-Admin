import re
from datetime import date

from django.core.exceptions import ValidationError


def validate_custom_value(field_type, value, *, options=(), previous=None):
    if field_type in {"short_text", "long_text"} and isinstance(value, str):
        return value
    if field_type == "number" and isinstance(value, str) and re.fullmatch(r"-?[0-9]{1,14}(?:\.[0-9]{1,4})?", value):
        return value
    if field_type == "date" and isinstance(value, str):
        try:
            if date.fromisoformat(value).isoformat() == value:
                return value
        except ValueError:
            pass
    if field_type == "yes_no" and isinstance(value, bool):
        return value
    if field_type == "dropdown" and isinstance(value, str) and (value in options or value == previous):
        return value
    raise ValidationError("Enter a valid value for this field.")
