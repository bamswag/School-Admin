from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from queue import Queue
from threading import Event
from time import monotonic, sleep
from uuid import uuid4

import pytest
from django.db import DatabaseError, connection, connections
from django.utils import timezone
from rest_framework.test import APIClient

from apps.identity.models import Person
from apps.students import services
from apps.students.models import EmergencyContact, StudentRecord

from .test_student_crud import make_client, student_payload

pytestmark = pytest.mark.django_db
CONTACT = {"full_name": "Synthetic Contact", "relationship": "Sibling", "phone": "0000000000"}
STUDENTS = "/api/v1/students/"
FULL = {"detail": "This student already has two emergency contacts."}


@pytest.fixture
def writer(school_data):
    school, _, _, student, _ = school_data
    client, _ = make_client(school)
    return client, student, f"{STUDENTS}{student.pk}/emergency-contacts/"


def test_nested_contact_limit_validates_before_any_write(writer):
    client, student, _ = writer
    people = Person.objects.count()
    bad = client.post(STUDENTS, student_payload(emergency_contacts=[CONTACT] * 3), format="json")
    assert bad.status_code == 400 and set(bad.json()) == {"emergency_contacts"}
    assert Person.objects.count() == people and StudentRecord.objects.count() == 2
    assert student.audit_events.count() == 0 and not EmergencyContact.objects.exists()
    good = client.post(STUDENTS, student_payload(emergency_contacts=[CONTACT] * 2), format="json")
    assert good.status_code == 201 and len(good.json()["emergency_contacts"]) == 2
    assert good.json()["student_number"] == "BRS-0001"


@pytest.mark.parametrize("existing", [2, 3])
def test_add_cap_preserves_existing_contacts_and_allows_edits(writer, existing):
    client, student, url = writer
    contacts = [EmergencyContact.objects.create(student_record=student, **CONTACT) for _ in range(existing)]
    response = client.post(url, CONTACT, format="json")
    assert response.status_code == 409 and response.json() == FULL
    assert student.emergency_contacts.count() == existing and not student.audit_events.exists()
    response = client.patch(f"{url}{contacts[0].pk}/", {"version": 1, "relationship": "Parent"}, format="json")
    assert response.status_code == 200 and response.json()["relationship"] == "Parent"
    assert student.audit_events.get().event_type == "contact.updated"


def test_remove_hides_details_and_restore_respects_capacity_and_primary(writer, brs_client):
    client, student, url = writer
    original = client.post(url, {**CONTACT, "is_primary": True}, format="json").json()
    contact_id = original["id"]
    removed = client.post(f"{url}{contact_id}/remove/", {}, format="json")
    assert removed.status_code == 200 and set(removed.json()) == {"id", "removed_at", "restore_until"}
    assert client.get(url).json() == []
    assert "emergency_contacts" not in brs_client.get(STUDENTS).json()["results"][0]
    assert brs_client.get(f"{STUDENTS}{student.pk}/").json()["emergency_contacts"] == []
    assert brs_client.get(f"{url}removed/").status_code == 403
    recoverable = client.get(f"{url}removed/").json()
    assert recoverable == [{**removed.json(), "full_name": CONTACT["full_name"]}]
    assert client.patch(f"{url}{contact_id}/", CONTACT, format="json").status_code == 404
    assert client.post(f"{url}{contact_id}/remove/", {}, format="json").status_code == 404
    assert client.post(url, {**CONTACT, "is_primary": True}, format="json").status_code == 201
    extra = client.post(url, CONTACT, format="json")
    assert extra.status_code == 201
    blocked = client.post(f"{url}{contact_id}/restore/", {}, format="json")
    assert blocked.status_code == 409 and blocked.json() == FULL
    assert student.audit_events.filter(event_type="contact.restored").count() == 0
    assert client.post(f"{url}{extra.json()['id']}/remove/", {}, format="json").status_code == 200
    restored = client.post(f"{url}{contact_id}/restore/", {}, format="json")
    assert restored.status_code == 200 and restored.json() == {
        **original,
        "is_primary": False,
        "version": 3,
        "updated_at": restored.json()["updated_at"],
    }
    assert student.audit_events.filter(event_type="contact.removed").count() == 2
    assert student.audit_events.get(event_type="contact.restored").changed_fields == ["is_primary", "removed_at"]


def test_only_restore_before_48_hour_boundary(writer, monkeypatch):
    client, student, url = writer
    removed_at = timezone.now()
    monkeypatch.setattr(timezone, "now", lambda: removed_at)
    contact = EmergencyContact.objects.create(student_record=student, **CONTACT)
    assert client.post(f"{url}{contact.pk}/remove/", {}, format="json").status_code == 200
    monkeypatch.setattr(timezone, "now", lambda: removed_at + timedelta(hours=48))
    assert client.get(f"{url}removed/").json() == []
    assert client.post(f"{url}{contact.pk}/restore/", {}, format="json").status_code == 404
    assert EmergencyContact.objects.filter(pk=contact.pk).exists()
    assert not student.audit_events.filter(event_type="contact.restored").exists()


def test_contact_lifecycle_scope_and_archival(writer, school_data, brs_client):
    client, student, url = writer
    _, _, _, _, foreign = school_data
    own = EmergencyContact.objects.create(student_record=student, **CONTACT)
    other = EmergencyContact.objects.create(student_record=foreign, **CONTACT)
    for action in ("remove", "restore"):
        assert brs_client.post(f"{url}{own.pk}/{action}/", {}, format="json").status_code == 403
        for wrong in (other.pk, uuid4()):
            result = client.post(f"{url}{wrong}/{action}/", {}, format="json")
            assert result.status_code == 404 and result.json() == {"detail": "Not found."}
        assert (
            client.post(
                f"{STUDENTS}{foreign.pk}/emergency-contacts/{other.pk}/{action}/", {}, format="json"
            ).status_code
            == 404
        )
    assert brs_client.patch(f"{url}{own.pk}/", CONTACT, format="json").status_code == 403
    assert client.post(f"{STUDENTS}{student.pk}/archive/", {"version": 1}, format="json").status_code == 200
    assert client.get(url).status_code == 200
    assert client.get(f"{url}removed/").status_code == 409
    assert client.post(url, CONTACT, format="json").status_code == 409
    assert client.patch(f"{url}{own.pk}/", {**CONTACT, "version": 1}, format="json").status_code == 409
    assert client.post(f"{url}{own.pk}/remove/", {}, format="json").status_code == 409
    assert list(student.audit_events.values_list("event_type", flat=True)) == ["student.archived"]


def test_late_audit_failure_rolls_back_removal(writer, monkeypatch):
    client, student, url = writer
    contact = EmergencyContact.objects.create(student_record=student, **CONTACT)
    audit = services._audit

    def fail_after_audit(*args, **kwargs):
        audit(*args, **kwargs)
        raise DatabaseError("synthetic audit failure")

    monkeypatch.setattr(services, "_audit", fail_after_audit)
    assert client.post(f"{url}{contact.pk}/remove/", {}, format="json").status_code == 500
    assert client.get(url).json()[0]["id"] == str(contact.pk)
    assert client.get(f"{url}removed/").json() == []
    assert not student.audit_events.exists()


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("competing_action", ["add", "restore"])
def test_postgresql_contact_writes_serialize_last_slot(school_data, monkeypatch, competing_action):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, _, student, _ = school_data
    _, actor = make_client(school)
    url = f"{STUDENTS}{student.pk}/emergency-contacts/"
    EmergencyContact.objects.create(student_record=student, **CONTACT)
    removed = EmergencyContact.objects.create(student_record=student, removed_at=timezone.now(), **CONTACT)
    audit = services._audit
    lock_writer = services._lock_writer
    first_holds_lock = Event()
    release_first = Event()
    first_pid, second_pid = Queue(), Queue()

    def hold_first_after_audit(*args, **kwargs):
        audit(*args, **kwargs)
        if not first_holds_lock.is_set():
            first_pid.put(connection.connection.info.backend_pid)
            first_holds_lock.set()
            assert release_first.wait(20)

    def report_second_lock(actor, organisation_id):
        if first_holds_lock.is_set():
            second_pid.put(connection.connection.info.backend_pid)
        return lock_writer(actor, organisation_id)

    def post(path):
        client = APIClient()
        client.force_authenticate(actor)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            return client.post(path, CONTACT if path == url else {}, format="json")
        finally:
            connections.close_all()

    monkeypatch.setattr(services, "_audit", hold_first_after_audit)
    monkeypatch.setattr(services, "_lock_writer", report_second_lock)
    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(post, url)
        try:
            assert first_holds_lock.wait(10)
            second = workers.submit(post, url if competing_action == "add" else f"{url}{removed.pk}/restore/")
            blocker = first_pid.get(timeout=5)
            waiter = second_pid.get(timeout=10)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiter])
                    if blocker in cursor.fetchone()[0]:
                        break
                    sleep(0.02)
                else:
                    pytest.fail("The competing contact request did not wait for the first write")
        finally:
            release_first.set()
        assert first.result(timeout=10).status_code == 201
        rejected = second.result(timeout=10)

    assert rejected.status_code == 409 and rejected.json() == FULL
    assert student.emergency_contacts.active().count() == 2
    assert list(student.audit_events.values_list("event_type", flat=True)) == ["contact.created"]
