import pytest
from django.db import DatabaseError, IntegrityError, transaction

from apps.students import services
from apps.students.audit import protected_values
from apps.students.models import EmergencyContact

from .test_student_crud import make_client, student_payload

pytestmark = pytest.mark.django_db


def test_contact_version_is_server_controlled_and_validated(school_data):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    contacts = f"/api/v1/students/{student.pk}/emergency-contacts/"
    payload = {"full_name": "Synthetic", "relationship": "Parent", "phone": "123", "version": 5}
    assert client.post(contacts, payload, format="json").status_code == 400
    assert (
        client.post("/api/v1/students/", student_payload(emergency_contacts=[payload]), format="json").status_code
        == 400
    )
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    for invalid in (0, -1, "bad", None):
        response = client.patch(f"{contacts}{contact.pk}/", {"version": invalid}, format="json")
        assert response.status_code == 400 and "version" in response.json()
    assert not student.audit_events.exists()


def test_database_rejects_zero_contact_version(school_data):
    _, _, _, student, _ = school_data
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    with pytest.raises(IntegrityError), transaction.atomic():
        EmergencyContact.objects.filter(pk=contact.pk).update(version=0)


def test_contact_edit_requires_current_version_and_noop_is_silent(school_data):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    path = f"/api/v1/students/{student.pk}/emergency-contacts/{contact.pk}/"
    assert client.patch(path, {"phone": "456"}, format="json").status_code == 400
    first = client.patch(path, {"version": 1, "phone": "456"}, format="json")
    assert first.status_code == 200 and first.json()["version"] == 2
    contact.refresh_from_db()
    updated = contact.updated_at
    assert client.patch(path, {"version": 1, "phone": "456"}, format="json").status_code == 409
    assert client.patch(path, {"version": 2, "phone": "456"}, format="json").status_code == 200
    contact.refresh_from_db()
    assert contact.version == 2 and contact.updated_at == updated
    assert student.audit_events.count() == 1


def test_remove_restore_invalidates_old_contact_version(school_data):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    path = f"/api/v1/students/{student.pk}/emergency-contacts/{contact.pk}/"
    assert client.post(path + "remove/", {}, format="json").status_code == 200
    restored = client.post(path + "restore/", {}, format="json")
    assert restored.status_code == 200 and restored.json()["version"] == 3
    assert client.patch(path, {"version": 1, "phone": "456"}, format="json").status_code == 409
    contact.refresh_from_db()
    assert contact.phone == "123" and contact.version == 3
    assert [protected_values(event)["contact_version"] for event in student.audit_events.order_by("occurred_at")] == [
        2,
        3,
    ]


def test_profile_and_contact_versions_are_independent(school_data):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    base = f"/api/v1/students/{student.pk}/"
    assert client.patch(base, {"version": 1, "phone": "456"}, format="json").status_code == 200
    assert (
        client.patch(
            base + f"emergency-contacts/{contact.pk}/", {"version": 1, "phone": "789"}, format="json"
        ).status_code
        == 200
    )
    assert client.patch(base, {"version": 1, "city": "Synthetic"}, format="json").status_code == 409
    student.refresh_from_db()
    contact.refresh_from_db()
    assert student.version == 2 and student.phone == "456" and contact.version == 2 and contact.phone == "789"


def test_contact_edit_audit_failure_rolls_back_version_and_data(school_data, monkeypatch):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Synthetic", relationship="Parent", phone="123"
    )
    original_time = contact.updated_at
    audit = services._audit

    def fail(*args, **kwargs):
        audit(*args, **kwargs)
        raise DatabaseError("synthetic audit failure")

    monkeypatch.setattr(services, "_audit", fail)
    path = f"/api/v1/students/{student.pk}/emergency-contacts/{contact.pk}/"
    assert client.patch(path, {"version": 1, "phone": "456"}, format="json").status_code == 500
    contact.refresh_from_db()
    assert (contact.phone, contact.version, contact.updated_at) == ("123", 1, original_time)
    assert not student.audit_events.exists()
