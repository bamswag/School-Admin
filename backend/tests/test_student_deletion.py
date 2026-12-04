from datetime import timedelta

import pytest
from django.db import DatabaseError
from django.utils import timezone

from apps.students import services
from apps.students.models import EmergencyContact

from .test_student_crud import make_client

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("archived", [False, True])
def test_deleted_student_is_hidden_and_restored_with_original_state(school_data, archived):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    url = f"/api/v1/students/{student.pk}/"
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Fictional Contact", relationship="Parent", phone="123"
    )
    student.status = "withdrawn"
    student.save()
    version = 1
    if archived:
        assert client.post(url + "archive/", {"version": version}, format="json").status_code == 200
        version += 1
    student.refresh_from_db()
    original_archived_at = student.archived_at
    response = client.post(url + "delete/", {"version": version}, format="json")
    assert response.status_code == 200
    assert response.json()["version"] == version + 1
    assert client.get(url).status_code == 404
    assert client.get(url + "history/").status_code == 404
    assert client.get(url + "emergency-contacts/").status_code == 404
    assert str(student.pk) not in str(client.get("/api/v1/students/?include_archived=true").json())
    deleted = client.get("/api/v1/students/deleted/")
    assert str(student.pk) in str(deleted.json())
    restored = client.post(url + "restore-deleted/", {"version": version + 1}, format="json")
    assert restored.status_code == 200
    student.refresh_from_db()
    assert student.deleted_at is None and student.archived_at == original_archived_at
    assert student.status == "withdrawn" and student.version == version + 2
    assert student.emergency_contacts.get().pk == contact.pk
    assert student.audit_events.filter(event_type__in=["student.deleted", "student.deletion_restored"]).count() == 2


def test_deleted_recovery_denies_expired_and_unauthorised(school_data, brs_client):
    school, _, _, student, foreign = school_data
    client, _ = make_client(school)
    url = f"/api/v1/students/{student.pk}/"
    assert brs_client.post(url + "delete/", {"version": 1}, format="json").status_code == 403
    assert client.post(f"/api/v1/students/{foreign.pk}/delete/", {"version": 1}, format="json").status_code == 404
    assert client.post(url + "delete/", {"version": 1}, format="json").status_code == 200
    assert client.post(url + "restore-deleted/", {"version": 1}, format="json").status_code == 409
    student.refresh_from_db()
    student.deleted_at = timezone.now() - timedelta(hours=48)
    student.save()
    assert client.post(url + "restore-deleted/", {"version": 2}, format="json").status_code == 404
    assert client.post(url + "restore-deleted/", {}, format="json").status_code == 404
    assert str(student.pk) not in str(client.get("/api/v1/students/deleted/").json())


@pytest.mark.parametrize("operation", ["delete", "restore"])
def test_failed_audit_rolls_back_deletion_and_recovery(school_data, monkeypatch, operation):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    url = f"/api/v1/students/{student.pk}/"
    if operation == "restore":
        assert client.post(url + "delete/", {"version": 1}, format="json").status_code == 200
    student.refresh_from_db()
    before = (student.deleted_at, student.deleted_by_id, student.version, student.audit_events.count())
    audit = services._audit

    def fail(*args, **kwargs):
        audit(*args, **kwargs)
        raise DatabaseError("synthetic audit failure")

    monkeypatch.setattr(services, "_audit", fail)
    action = "delete/" if operation == "delete" else "restore-deleted/"
    assert client.post(url + action, {"version": student.version}, format="json").status_code == 500
    student.refresh_from_db()
    assert (student.deleted_at, student.deleted_by_id, student.version, student.audit_events.count()) == before
