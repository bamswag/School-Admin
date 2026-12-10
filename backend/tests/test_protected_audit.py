import base64
import json
import secrets

import pytest
from django.db import DatabaseError, connection, transaction

from apps.accounts.models import Membership
from apps.students.models import AuditEvent, AuditHistoryRead

from .test_student_crud import make_client, student_payload


@pytest.fixture
def history_target(school_data):
    school, _, _, student, _ = school_data
    client, actor = make_client(school)
    return client, actor, student, f"/api/v1/students/{student.pk}/"


@pytest.mark.django_db
@pytest.mark.parametrize("role", [Membership.Role.INSTITUTION_ADMIN, Membership.Role.ADMIN_STAFF])
def test_protected_history_reads_new_values_and_preserves_legacy_metadata(school_data, role):
    school, _, _, student, _ = school_data
    client, actor = make_client(school, role)
    path = f"/api/v1/students/{student.pk}/"
    old = AuditEvent.objects.create(
        actor=actor,
        organisation=student.organisation,
        student_record=student,
        event_type="student.updated",
        changed_fields=["phone"],
        reactivation_reason="legacy-private-reason",
    )
    response = client.patch(path, {"version": 1, "phone": "+440000000001"}, format="json")
    assert response.status_code == 200

    response = client.get(path + "history/?include_values=true")
    assert response.status_code == 200
    assert "no-store" in response.headers["Cache-Control"]
    assert "legacy-private-reason" not in response.content.decode()
    recent, legacy = response.json()["results"]
    assert recent["subject"] == {"type": "student", "id": str(student.pk)}
    assert recent["student_version"] == 2
    assert recent["values_available"] is True
    assert recent["changes"] == {"phone": {"before": "", "after": "+440000000001"}}
    assert legacy["id"] == str(old.pk)
    assert legacy["values_available"] is False
    assert legacy["changes"] is None

    metadata = client.get(path + "history/")
    assert metadata.status_code == 200
    assert "no-store" in metadata.headers["Cache-Control"]
    assert set(metadata.json()[0]) == {"id", "occurred_at", "actor_email", "event_type", "changed_fields"}
    assert "+440000000001" not in metadata.content.decode()
    assert list(
        AuditHistoryRead.objects.filter(actor=actor, student_record=student)
        .order_by("pk")
        .values_list("include_values", "page", "organisation_id")
    ) == [(True, 1, student.organisation_id), (False, None, student.organisation_id)]


@pytest.mark.django_db
def test_protected_history_is_scoped_and_paged(history_target, school_data, brs_client):
    client, actor, student, path = history_target
    foreign = school_data[-1]
    AuditEvent.objects.bulk_create(
        [
            AuditEvent(
                actor=actor, organisation=student.organisation, student_record=student, event_type="student.updated"
            )
            for _ in range(26)
        ]
    )
    AuditEvent.objects.create(
        actor=actor, organisation=foreign.organisation, student_record=student, event_type="other"
    )
    url = path + "history/?include_values=true"
    assert brs_client.get(url).status_code == 403
    assert client.get(f"/api/v1/students/{foreign.pk}/history/?include_values=true").status_code == 404
    assert client.get(url + "&page=0").status_code == 400
    assert not AuditHistoryRead.objects.exists()

    first = client.get(url).json()
    second = client.get(first["next"]).json()
    assert first["count"] == second["count"] == 26
    assert len(first["results"]) == 25 and len(second["results"]) == 1
    assert second["next"] is None and second["previous"] is not None
    assert {event["id"] for event in first["results"]}.isdisjoint(event["id"] for event in second["results"])
    Membership.objects.filter(user=actor).update(active=False)
    response = client.get(url)
    assert response.status_code == 403 and "no-store" in response.headers["Cache-Control"]
    assert AuditHistoryRead.objects.count() == 2


@pytest.mark.django_db
@pytest.mark.parametrize("include_values", [False, True])
def test_failed_receipt_withholds_history(history_target, monkeypatch, include_values):
    client, _, _, path = history_target
    assert client.patch(path, {"version": 1, "phone": "+440000000001"}, format="json").status_code == 200

    create_receipt = AuditHistoryRead.objects.create

    def fail_receipt(**kwargs):
        create_receipt(**kwargs)
        raise DatabaseError("private diagnostic details")

    monkeypatch.setattr(AuditHistoryRead.objects, "create", fail_receipt)
    response = client.get(path + "history/", {"include_values": "true"} if include_values else {})
    assert response.status_code == 503
    assert response.json() == {"detail": "Student history is temporarily unavailable."}
    assert "no-store" in response.headers["Cache-Control"]
    assert not AuditHistoryRead.objects.exists()


@pytest.mark.django_db
def test_protected_history_records_nested_contacts_and_lifecycle(history_target):
    client, _, _, _ = history_target
    created = client.post("/api/v1/students/", student_payload(), format="json")
    assert created.status_code == 201
    student = created.json()
    contact = student["emergency_contacts"][0]
    path = f"/api/v1/students/{student['id']}/"
    contact_path = f"{path}emergency-contacts/{contact['id']}/"
    assert client.patch(contact_path, {"version": 1, "email": ""}, format="json").status_code == 200
    assert client.post(contact_path + "remove/", {}, format="json").status_code == 200
    assert client.post(contact_path + "restore/", {}, format="json").status_code == 200
    assert client.post(path + "archive/", {"version": 1}, format="json").status_code == 200
    results = client.get(path + "history/?include_values=true").json()["results"]
    by_type = {entry["event_type"]: entry for entry in results}
    assert by_type["student.created"]["changes"]["date_of_birth"] == {"before": None, "after": "2006-02-14"}
    assert by_type["student.archived"]["student_version"] == 2
    assert by_type["student.archived"]["changes"]["archived_at"]["before"] is None
    assert by_type["contact.created"]["changes"]["is_primary"] == {"before": None, "after": True}
    assert by_type["contact.updated"]["subject"] == {"type": "contact", "id": contact["id"]}
    assert by_type["contact.updated"]["changes"] == {"email": {"before": contact["email"], "after": ""}}
    removed_at = by_type["contact.removed"]["changes"]["removed_at"]["after"]
    assert by_type["contact.restored"]["changes"] == {"removed_at": {"before": removed_at, "after": None}}


@pytest.mark.django_db
def test_protected_values_require_retained_keys(history_target, settings):
    client, _, student, path = history_target
    assert client.patch(path, {"version": 1, "phone": "+440000000001"}, format="json").status_code == 200
    event = student.audit_events.get()
    assert b"+440000000001" not in bytes(event.payload_ciphertext)
    config = json.loads(settings.STUDENT_AUDIT_KEYRING)
    config["keys"]["new"] = base64.urlsafe_b64encode(secrets.token_bytes(32)).decode()
    config["active"] = "new"
    settings.STUDENT_AUDIT_KEYRING = json.dumps(config)
    assert client.patch(path, {"version": 2, "phone": ""}, format="json").status_code == 200
    assert student.audit_events.first().payload_key_id == "new"
    url = path + "history/?include_values=true"
    assert client.get(url).status_code == 200

    del config["keys"][event.payload_key_id]
    settings.STUDENT_AUDIT_KEYRING = json.dumps(config)
    assert client.get(url).status_code == 503
    assert AuditHistoryRead.objects.count() == 1
    assert client.get(path + "history/").status_code == 200


@pytest.mark.django_db
def test_protected_history_rejects_ciphertext_copied_to_another_event(history_target):
    client, actor, student, path = history_target
    assert client.patch(path, {"version": 1, "phone": "+440000000001"}, format="json").status_code == 200
    event = student.audit_events.get()
    AuditEvent.objects.create(
        actor=actor,
        organisation=student.organisation,
        student_record=student,
        event_type=event.event_type,
        changed_fields=event.changed_fields,
        payload_version=event.payload_version,
        payload_key_id=event.payload_key_id,
        payload_ciphertext=event.payload_ciphertext,
    )
    assert client.get(path + "history/?include_values=true").status_code == 503
    assert not AuditHistoryRead.objects.exists()


@pytest.mark.django_db
def test_missing_write_key_rolls_back_student_change(history_target, settings):
    client, _, student, path = history_target
    settings.STUDENT_AUDIT_KEYRING = ""
    response = client.patch(path, {"version": 1, "legal_first_name": "Synthetic changed name"}, format="json")
    assert response.status_code == 503
    student.refresh_from_db()
    assert student.legal_first_name == "Avery" and student.version == 1
    assert not student.audit_events.exists()


@pytest.mark.django_db
def test_postgresql_rejects_bulk_changes_to_both_audit_tables(history_target):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL audit triggers")
    client, _, _, path = history_target
    assert client.patch(path, {"version": 1, "phone": "+440000000001"}, format="json").status_code == 200
    assert client.get(path + "history/?include_values=true").status_code == 200
    for table in (AuditEvent, AuditHistoryRead):
        for operation in ("update", "delete"):
            with pytest.raises(DatabaseError, match="Audit entries are append-only"), transaction.atomic():
                if operation == "update":
                    table.objects.update(occurred_at=table.objects.get().occurred_at)
                else:
                    table.objects.all().delete()
        assert table.objects.count() == 1
