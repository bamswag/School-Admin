import pytest
from django.db import DatabaseError

from apps.students import services

from .test_student_crud import make_client

pytestmark = pytest.mark.django_db


@pytest.fixture
def lifecycle(school_data):
    school, _, _, student, foreign = school_data
    client, writer = make_client(school)
    return client, writer, student, foreign, f"/api/v1/students/{student.pk}/"


@pytest.mark.parametrize("previous", ["completed", "withdrawn"])
def test_reactivation_records_reason_only_in_audit(lifecycle, previous):
    client, writer, student, _, url = lifecycle
    assert client.patch(url, {"version": 1, "status": previous}, format="json").status_code == 200
    response = client.patch(
        url, {"version": 2, "status": "active", "reactivation_reason": "  Resumed  "}, format="json"
    )
    assert response.status_code == 200
    assert (response.json()["status"], response.json()["version"]) == ("active", 3)
    assert "Resumed" not in response.content.decode()
    event = student.audit_events.get(event_type="student.reactivated")
    assert (event.actor, event.changed_fields, event.reactivation_reason) == (writer, ["status"], "Resumed")
    assert "Resumed" not in client.get(url + "history/").content.decode()


@pytest.mark.parametrize("reason", [None, "", "   ", "x" * 501, 123])
def test_reactivation_requires_a_valid_reason(lifecycle, reason):
    client, _, student, _, url = lifecycle
    student.status = "withdrawn"
    student.save()
    body = {"version": 1, "status": "active"}
    if reason is not None:
        body["reactivation_reason"] = reason
    response = client.patch(url, body, format="json")
    assert response.status_code == 400 and "reactivation_reason" in response.json()
    student.refresh_from_db()
    assert (student.status, student.version) == ("withdrawn", 1)
    assert not student.audit_events.exists()


def test_rejects_reason_outside_reactivation_and_direct_terminal_transition(lifecycle):
    client, _, student, _, url = lifecycle
    response = client.patch(url, {"version": 1, "status": "completed", "reactivation_reason": "Extra"}, format="json")
    assert response.status_code == 400 and "reactivation_reason" in response.json()
    assert client.patch(url, {"version": 1, "status": "completed"}, format="json").status_code == 200
    response = client.patch(url, {"version": 2, "status": "withdrawn"}, format="json")
    assert response.status_code == 400 and "status" in response.json()
    assert student.audit_events.count() == 1


def test_current_noop_preserves_record_and_stale_noop_conflicts(lifecycle):
    client, _, student, _, url = lifecycle
    original = client.get(url).json()
    response = client.patch(url, {"version": 1, "status": "active", "legal_first_name": "Avery"}, format="json")
    assert response.status_code == 200 and response.json() == original
    student.refresh_from_db()
    assert student.updated_by_id is None
    assert not student.audit_events.exists()
    assert client.patch(url, {"version": 1, "legal_first_name": "New"}, format="json").status_code == 200
    assert client.patch(url, {"version": 1, "legal_first_name": "New"}, format="json").status_code == 409
    assert student.audit_events.count() == 1


def test_archive_and_reactivation_stay_school_scoped(brs_client, lifecycle):
    client, _, student, foreign, url = lifecycle
    body = {"version": 1, "status": "active", "reactivation_reason": "Resumed"}
    assert brs_client.patch(url, body, format="json").status_code == 403
    assert brs_client.post(url + "archive/", {"version": 1}, format="json").status_code == 403
    foreign_url = f"/api/v1/students/{foreign.pk}/"
    assert client.patch(foreign_url, body, format="json").status_code == 404
    assert client.post(foreign_url + "archive/", {"version": 1}, format="json").status_code == 404
    student.status = "completed"
    student.save()
    archived = client.post(url + "archive/", {"version": 1}, format="json")
    assert archived.status_code == 200 and archived.json()["status"] == "completed"
    assert client.patch(url, {**body, "version": 2}, format="json").status_code == 409
    assert client.post(url + "archive/", {"version": 2}, format="json").status_code == 409
    assert student.audit_events.get().event_type == "student.archived"


@pytest.mark.parametrize("action", ["reactivate", "archive"])
def test_lifecycle_rolls_back_if_audit_transaction_fails(lifecycle, monkeypatch, action):
    client, _, student, _, url = lifecycle
    student.status = "completed"
    student.save()
    audit = services._audit

    def fail_after_audit(*args, **kwargs):
        audit(*args, **kwargs)
        raise DatabaseError("synthetic write failure")

    monkeypatch.setattr(services, "_audit", fail_after_audit)
    client.raise_request_exception = False
    if action == "archive":
        response = client.post(url + "archive/", {"version": 1}, format="json")
    else:
        response = client.patch(
            url, {"version": 1, "status": "active", "reactivation_reason": "Resumed"}, format="json"
        )
    assert response.status_code == 500
    student.refresh_from_db()
    assert (student.status, student.version, student.archived_at) == ("completed", 1, None)
    assert not student.audit_events.exists()
