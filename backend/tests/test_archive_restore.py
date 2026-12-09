import pytest
from django.db import DatabaseError

from apps.accounts.models import Membership
from apps.students import services
from apps.students.audit import protected_values
from apps.students.models import EmergencyContact

from .test_student_crud import make_client

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("status", ["active", "completed", "withdrawn"])
@pytest.mark.parametrize("role", [Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF])
def test_restore_preserves_record_and_audits_selected_status(school_data, status, role):
    school, _, _, student, _ = school_data
    client, actor = make_client(school, role)
    contact = EmergencyContact.objects.create(
        student_record=student, full_name="Fictional Contact", relationship="Parent", phone="123"
    )
    path = f"/api/v1/students/{student.pk}/"
    assert client.post(path + "archive/", {"version": 1}, format="json").status_code == 200
    assert str(student.pk) not in [item["id"] for item in client.get("/api/v1/students/").json()["results"]]
    response = client.post(path + "restore-archive/", {"version": 2, "status": status}, format="json")
    assert response.status_code == 200
    assert (response.json()["id"], response.json()["status"], response.json()["version"]) == (
        str(student.pk),
        status,
        3,
    )
    student.refresh_from_db()
    assert student.archived_at is None and student.archived_by is None and student.updated_by == actor
    assert student.emergency_contacts.get().pk == contact.pk
    assert str(student.pk) in [item["id"] for item in client.get("/api/v1/students/").json()["results"]]
    event = student.audit_events.get(event_type="student.archive_restored")
    assert protected_values(event)["changes"]["archived_at"]["after"] is None
    assert {item["event_type"] for item in client.get(path + "history/?include_values=true").json()["results"]} == {
        "student.archived",
        "student.archive_restored",
    }
    assert client.post(path + "restore-archive/", {"version": 3, "status": status}, format="json").status_code == 409
    assert student.audit_events.count() == 2


def test_restore_denials_and_invalid_input(school_data, brs_client):
    school, _, _, student, foreign = school_data
    client, writer = make_client(school)
    path = f"/api/v1/students/{student.pk}/"
    assert brs_client.post(path + "restore-archive/", {}, format="json").status_code == 403
    assert client.post(f"/api/v1/students/{foreign.pk}/restore-archive/", {}, format="json").status_code == 404
    assert client.post(path + "archive/", {"version": 1}, format="json").status_code == 200
    for body in (
        {"version": 2},
        {"status": "active"},
        {"version": 2, "status": "bad"},
        {"version": 2, "status": "active", "extra": 1},
    ):
        assert client.post(path + "restore-archive/", body, format="json").status_code == 400
    assert client.post(path + "restore-archive/", {"version": 1, "status": "active"}, format="json").status_code == 409
    Membership.objects.filter(user=writer).update(active=False)
    assert client.post(path + "restore-archive/", {"version": 2, "status": "active"}, format="json").status_code == 403
    student.refresh_from_db()
    assert student.archived_at is not None and student.version == 2 and student.audit_events.count() == 1


def test_restore_rolls_back_after_audit_failure(school_data, monkeypatch):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    path = f"/api/v1/students/{student.pk}/"
    assert client.post(path + "archive/", {"version": 1}, format="json").status_code == 200
    audit = services._audit

    def fail(*args, **kwargs):
        audit(*args, **kwargs)
        raise DatabaseError("synthetic failure")

    monkeypatch.setattr(services, "_audit", fail)
    response = client.post(path + "restore-archive/", {"version": 2, "status": "completed"}, format="json")
    assert response.status_code == 500
    student.refresh_from_db()
    assert student.archived_at is not None and student.version == 2 and student.status == "active"
    assert student.audit_events.count() == 1
