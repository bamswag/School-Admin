from concurrent.futures import ThreadPoolExecutor
from queue import Queue
from threading import Event
from time import monotonic

import pytest
from django.db import IntegrityError, connection, connections, transaction
from rest_framework.test import APIClient

from apps.accounts.models import Membership
from apps.organisations.models import Organisation
from apps.students import field_settings, services
from apps.students.audit import protected_values
from apps.students.models import (
    AuditEvent,
    CustomStudentAnswer,
    CustomStudentField,
    EmergencyContact,
    StudentFieldConfiguration,
    StudentFieldConfigurationSnapshot,
    StudentRecord,
)


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("first_operation", ["delete", "update"])
def test_postgresql_delete_and_student_edit_serialize(school_data, monkeypatch, first_operation):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, student, _ = school_data
    Membership.objects.filter(user=user, organisation=school).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=school, name="Synthetic", field_type="short_text")
    CustomStudentAnswer.objects.create(student=student, field=field, value="Before")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()
    original_delete = field_settings.encrypt_event
    original_update = services._save_custom_changes

    def wait_for_second():
        first_pid.put(connection.connection.info.backend_pid)
        held.set()
        assert release.wait(10)

    def hold_delete(*args, **kwargs):
        original_delete(*args, **kwargs)
        if first_operation == "delete":
            wait_for_second()

    def hold_update(*args, **kwargs):
        original_update(*args, **kwargs)
        if first_operation == "update":
            wait_for_second()

    monkeypatch.setattr(field_settings, "encrypt_event", hold_delete)
    monkeypatch.setattr(services, "_save_custom_changes", hold_update)

    def request(operation, second=False):
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            if second:
                connection.ensure_connection()
                second_pid.put(connection.connection.info.backend_pid)
            if operation == "delete":
                return client.delete(f"/api/v1/students/custom-fields/{field.id}/", {"version": 1}, format="json")
            return client.patch(f"/api/v1/students/{student.id}/",
                                {"version": 1, "custom_values": {str(field.id): "After"}}, format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(request, first_operation)
        try:
            assert held.wait(10)
            second = workers.submit(request, "update" if first_operation == "delete" else "delete", True)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("The concurrent operation did not wait for the school lock")
        finally:
            release.set()
        assert first.result(timeout=10).status_code == 200
        assert second.result(timeout=10).status_code == (409 if first_operation == "delete" else 200)
    assert not CustomStudentField.objects.filter(pk=field.pk).exists()
    assert not CustomStudentAnswer.objects.filter(student=student, field_id=field.pk).exists()
    student.refresh_from_db()
    assert student.version == (2 if first_operation == "delete" else 3)
    assert AuditEvent.objects.filter(student_record=student, event_type="student.updated").count() == (
        1 if first_operation == "delete" else 2
    )
    changes = [protected_values(event)["changes"][f"custom:{field.id}"]
               for event in AuditEvent.objects.filter(student_record=student).order_by("occurred_at", "id")]
    expected = [{"before": "Before", "after": None}] if first_operation == "delete" else [
        {"before": "Before", "after": "After"}, {"before": "After", "after": None},
    ]
    assert changes == expected


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("other_operation", ["settings", "create"])
@pytest.mark.parametrize("first_operation", ["delete", "other"])
def test_postgresql_delete_serializes_with_settings_and_creation(school_data, monkeypatch, other_operation,
                                                                 first_operation):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=school).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=school, name="Synthetic", field_type="short_text")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()
    original_settings = field_settings.encrypt_settings_event
    original_audit = services._audit

    def wait_for_second():
        first_pid.put(connection.connection.info.backend_pid)
        held.set()
        assert release.wait(10)

    def hold_settings(event, before, after):
        original_settings(event, before, after)
        is_delete = after.get("field", "missing") is None
        if (first_operation == "delete" and is_delete) or (
            first_operation == "other" and other_operation == "settings" and "required_standard_fields" in after
        ):
            wait_for_second()

    def hold_create(actor, record, event_type, *args, **kwargs):
        original_audit(actor, record, event_type, *args, **kwargs)
        if first_operation == "other" and other_operation == "create" and event_type == "student.created":
            wait_for_second()

    monkeypatch.setattr(field_settings, "encrypt_settings_event", hold_settings)
    monkeypatch.setattr(services, "_audit", hold_create)

    def request(operation, second=False):
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            if second:
                connection.ensure_connection()
                second_pid.put(connection.connection.info.backend_pid)
            if operation == "delete":
                return client.delete(f"/api/v1/students/custom-fields/{field.id}/", {"version": 1}, format="json")
            if other_operation == "settings":
                return client.patch("/api/v1/students/field-configuration/",
                                    {"version": 1, "required_standard_fields": ["email"]}, format="json")
            return client.post("/api/v1/students/", {"legal_first_name": "Synthetic", "legal_last_name": "New",
                               "date_of_birth": "2005-01-02", "custom_values": {str(field.id): "Answer"}},
                               format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(request, first_operation)
        try:
            assert held.wait(10)
            second = workers.submit(request, "other" if first_operation == "delete" else "delete", True)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("The concurrent operation did not wait for the school lock")
        finally:
            release.set()
        assert first.result(timeout=10).status_code == (201 if first_operation == "other" and
                                                        other_operation == "create" else 200)
        expected = 409 if other_operation == "settings" else (400 if first_operation == "delete" else 200)
        assert second.result(timeout=10).status_code == expected
    assert CustomStudentField.objects.filter(pk=field.pk).exists() == (
        other_operation == "settings" and first_operation == "other"
    )
    assert not CustomStudentAnswer.objects.filter(field_id=field.pk).exists()


@pytest.mark.django_db(transaction=True)
def test_postgresql_delete_rechecks_revocation_after_waiting(school_data):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, _, _ = school_data
    membership = Membership.objects.get(user=user, organisation=school)
    membership.role = "admin_staff"
    membership.save()
    field = CustomStudentField.objects.create(organisation=school, name="Synthetic", field_type="short_text")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()

    def revoke():
        try:
            with transaction.atomic():
                Organisation.objects.select_for_update().get(pk=school.pk)
                first_pid.put(connection.connection.info.backend_pid)
                held.set()
                assert release.wait(10)
                Membership.objects.filter(pk=membership.pk).update(active=False)
        finally:
            connections.close_all()

    def delete():
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            connection.ensure_connection()
            second_pid.put(connection.connection.info.backend_pid)
            return client.delete(f"/api/v1/students/custom-fields/{field.id}/", {"version": 1}, format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(revoke)
        try:
            assert held.wait(10)
            second = workers.submit(delete)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("The delete request did not wait for the school lock")
        finally:
            release.set()
        first.result(timeout=10)
        assert second.result(timeout=10).status_code == 403
    assert CustomStudentField.objects.filter(pk=field.pk).exists()


@pytest.mark.django_db(transaction=True)
def test_postgresql_concurrent_settings_writes_keep_one_version(school_data, monkeypatch):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=school).update(role="admin_staff")
    first_saved, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()
    original = field_settings.encrypt_settings_event

    def hold(*args, **kwargs):
        original(*args, **kwargs)
        first_pid.put(connection.connection.info.backend_pid)
        first_saved.set()
        assert release.wait(10)

    monkeypatch.setattr(field_settings, "encrypt_settings_event", hold)

    def write(value, second=False):
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            if second:
                connection.ensure_connection()
                second_pid.put(connection.connection.info.backend_pid)
            return client.patch("/api/v1/students/field-configuration/",
                                {"version": 1, "required_standard_fields": [value]}, format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(write, "email")
        try:
            assert first_saved.wait(10)
            second = workers.submit(write, "phone", True)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("The second settings writer did not wait for the school lock")
        finally:
            release.set()
        assert first.result(timeout=10).status_code == 200
        assert second.result(timeout=10).status_code == 409
    config = StudentFieldConfiguration.objects.get(organisation=school)
    assert config.version == 2 and config.required_standard_fields == ["email"]
    assert set(StudentFieldConfigurationSnapshot.objects.filter(organisation=school)
               .values_list("configuration_version", flat=True)) == {1, 2}


@pytest.mark.django_db(transaction=True)
def test_postgresql_student_creation_waits_for_new_required_rule(school_data, monkeypatch):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=school).update(role="admin_staff")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()
    original = field_settings.encrypt_settings_event

    def hold(*args, **kwargs):
        original(*args, **kwargs)
        first_pid.put(connection.connection.info.backend_pid)
        held.set()
        assert release.wait(10)

    monkeypatch.setattr(field_settings, "encrypt_settings_event", hold)

    def request(settings_write):
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            if settings_write:
                return client.patch("/api/v1/students/field-configuration/",
                                    {"version": 1, "required_standard_fields": ["email"]}, format="json")
            connection.ensure_connection()
            second_pid.put(connection.connection.info.backend_pid)
            return client.post("/api/v1/students/", {"legal_first_name": "Synthetic", "legal_last_name": "Student",
                               "date_of_birth": "2005-01-02"}, format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(request, True)
        try:
            assert held.wait(10)
            second = workers.submit(request, False)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("Student creation did not wait for the settings transaction")
        finally:
            release.set()
        assert first.result(timeout=10).status_code == 200
        rejected = second.result(timeout=10)
        assert rejected.status_code == 400 and "email" in rejected.json()
    assert StudentRecord.objects.filter(organisation=school).count() == 1


@pytest.mark.django_db(transaction=True)
def test_postgresql_contact_and_student_edits_serialize_without_losing_changes(school_data, monkeypatch):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, user, student, _ = school_data
    Membership.objects.filter(user=user, organisation=school).update(role="admin_staff")
    contact = EmergencyContact.objects.create(student_record=student, full_name="Synthetic Contact",
                                              relationship="Sibling", phone="0000000000")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()
    original = services._audit

    def hold(actor, record, event_type, *args, **kwargs):
        original(actor, record, event_type, *args, **kwargs)
        if event_type == "contact.updated":
            first_pid.put(connection.connection.info.backend_pid)
            held.set()
            assert release.wait(10)

    monkeypatch.setattr(services, "_audit", hold)

    def request(contact_write):
        client = APIClient()
        client.force_authenticate(user)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            if contact_write:
                return client.patch(f"/api/v1/students/{student.pk}/emergency-contacts/{contact.pk}/",
                                    {"version": 1, "relationship": "Parent"}, format="json")
            connection.ensure_connection()
            second_pid.put(connection.connection.info.backend_pid)
            return client.patch(f"/api/v1/students/{student.pk}/",
                                {"version": 1, "legal_first_name": "Changed"}, format="json")
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(request, True)
        try:
            assert held.wait(10)
            second = workers.submit(request, False)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("Student update did not wait for the contact transaction")
        finally:
            release.set()
        assert first.result(timeout=10).status_code == 200
        assert second.result(timeout=10).status_code == 200
    student.refresh_from_db()
    contact.refresh_from_db()
    assert student.legal_first_name == "Changed" and student.version == 2
    assert contact.relationship == "Parent" and contact.version == 2


@pytest.mark.django_db(transaction=True)
@pytest.mark.parametrize("parent", ["student", "field"])
@pytest.mark.parametrize("first_operation", ["insert", "move"])
def test_postgresql_answer_and_parent_school_change_race(school_data, parent, first_operation):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL foreign key locks")
    school, other, _, student, _ = school_data
    field = CustomStudentField.objects.create(organisation=school, name="Synthetic", field_type="short_text")
    held, release = Event(), Event()
    first_pid, second_pid = Queue(), Queue()

    def run(operation, first):
        try:
            with transaction.atomic():
                connection.ensure_connection()
                (first_pid if first else second_pid).put(connection.connection.info.backend_pid)
                if operation == "insert":
                    CustomStudentAnswer.objects.bulk_create([
                        CustomStudentAnswer(student=student, field=field, organisation=school, value="Synthetic")
                    ])
                elif parent == "student":
                    StudentRecord.objects.filter(pk=student.pk).update(organisation=other)
                else:
                    CustomStudentField.objects.filter(pk=field.pk).update(organisation=other)
                if first:
                    held.set()
                    assert release.wait(10)
            return "committed"
        except IntegrityError:
            return "rejected"
        finally:
            connections.close_all()

    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(run, first_operation, True)
        try:
            assert held.wait(10)
            second = workers.submit(run, "move" if first_operation == "insert" else "insert", False)
            blocker, waiting = first_pid.get(timeout=5), second_pid.get(timeout=5)
            deadline = monotonic() + 5
            with connection.cursor() as cursor:
                while monotonic() < deadline:
                    cursor.execute("SELECT pg_blocking_pids(%s)", [waiting])
                    if blocker in cursor.fetchone()[0]:
                        break
                    release.wait(0.02)
                else:
                    pytest.fail("The conflicting write did not wait for the first transaction")
        finally:
            release.set()
        assert first.result(timeout=10) == "committed"
        assert second.result(timeout=10) == "rejected"
    assert CustomStudentAnswer.objects.count() == (1 if first_operation == "insert" else 0)
