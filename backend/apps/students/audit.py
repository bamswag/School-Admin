import base64
import binascii
import json
import os
import re
from datetime import date

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from django.conf import settings
from django.views.decorators.debug import sensitive_variables

from .models import EmergencyContact

PAYLOAD_VERSION = 1
NONCE_SIZE = 12
STUDENT_FIELDS = frozenset(
    {
        "student_number",
        "legal_first_name",
        "legal_middle_names",
        "legal_last_name",
        "date_of_birth",
        "gender",
        "nationality",
        "email",
        "phone",
        "address_line_1",
        "address_line_2",
        "city",
        "region",
        "postcode",
        "country",
        "status",
        "archived_at",
        "deleted_at",
    }
)
CONTACT_FIELDS = frozenset({"full_name", "relationship", "phone", "email", "is_primary", "removed_at"})


class AuditUnavailable(Exception):
    pass


@sensitive_variables()
def _keyring():
    try:
        config = json.loads(settings.STUDENT_AUDIT_KEYRING)
        active = config["active"]
        keys = {}
        for key_id, encoded in config["keys"].items():
            key = base64.b64decode(encoded, altchars=b"-_", validate=True)
            if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", key_id) or len(key) != 32:
                raise ValueError
            keys[key_id] = key
        if active not in keys:
            raise ValueError
    except (AttributeError, KeyError, TypeError, ValueError, binascii.Error):
        raise AuditUnavailable from None
    return active, keys


def snapshot(subject, fields):
    allowed = CONTACT_FIELDS if isinstance(subject, EmergencyContact) else STUDENT_FIELDS
    return {field: getattr(subject, field) for field in sorted(allowed.intersection(fields))}


def _json_value(value):
    return value.isoformat() if isinstance(value, date) else value


def _aad(event):
    return json.dumps(
        [
            "student-audit",
            event.payload_version,
            event.payload_key_id,
            str(event.pk),
            str(event.organisation_id),
            str(event.student_record_id),
            str(event.actor_id),
            event.event_type,
            event.changed_fields,
        ],
        separators=(",", ":"),
    ).encode()


def _settings_aad(event):
    domain = ("student-field-snapshot" if event._meta.model_name == "studentfieldconfigurationsnapshot"
              else "student-field-settings")
    return json.dumps([domain, str(event.pk), str(event.organisation_id),
                       str(event.actor_id), event.configuration_version, event.key_id], separators=(",", ":")).encode()


@sensitive_variables()
def encrypt_settings_event(event, before, after):
    active, keys = _keyring()
    event.key_id = active
    nonce = os.urandom(NONCE_SIZE)
    event.ciphertext = nonce + AESGCM(keys[active]).encrypt(
        nonce, json.dumps({"before": before, "after": after}, separators=(",", ":")).encode(), _settings_aad(event)
    )


@sensitive_variables()
def protected_settings_values(event):
    _, keys = _keyring()
    try:
        encrypted = bytes(event.ciphertext)
        if len(encrypted) < NONCE_SIZE + 16:
            raise ValueError
        plaintext = AESGCM(keys[event.key_id]).decrypt(
            encrypted[:NONCE_SIZE], encrypted[NONCE_SIZE:], _settings_aad(event)
        )
        return json.loads(plaintext)
    except (InvalidTag, KeyError, TypeError, ValueError):
        raise AuditUnavailable from None


@sensitive_variables()
def encrypt_event(event, student, subject, before, after):
    active, keys = _keyring()
    payload = {
        "subject": {"type": "contact" if isinstance(subject, EmergencyContact) else "student", "id": str(subject.pk)},
        "student_version": student.version,
        "changes": {
            field: {"before": _json_value(before.get(field)), "after": _json_value(value)}
            for field, value in after.items()
            if field not in before or before[field] != value
        },
    }
    if isinstance(subject, EmergencyContact):
        payload["contact_version"] = subject.version
    event.payload_version = PAYLOAD_VERSION
    event.payload_key_id = active
    nonce = os.urandom(NONCE_SIZE)
    event.payload_ciphertext = nonce + AESGCM(keys[active]).encrypt(nonce, json.dumps(payload).encode(), _aad(event))


@sensitive_variables()
def protected_values(event):
    envelope = (event.payload_version, event.payload_key_id, event.payload_ciphertext)
    if all(part is None for part in envelope):
        return {"values_available": False, "subject": None, "student_version": None, "changes": None}
    if event.payload_version != PAYLOAD_VERSION or any(part is None for part in envelope):
        raise AuditUnavailable
    _, keys = _keyring()
    encrypted = bytes(event.payload_ciphertext)
    if len(encrypted) < NONCE_SIZE + 16:
        raise AuditUnavailable
    try:
        plaintext = AESGCM(keys[event.payload_key_id]).decrypt(
            encrypted[:NONCE_SIZE], encrypted[NONCE_SIZE:], _aad(event)
        )
        return {"values_available": True, **json.loads(plaintext)}
    except (InvalidTag, KeyError, ValueError):
        raise AuditUnavailable from None
