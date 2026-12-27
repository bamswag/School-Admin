from concurrent.futures import ThreadPoolExecutor
from importlib import import_module
from queue import Queue
from threading import Event
from time import monotonic, sleep
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import connection, connections, transaction
from django.utils import timezone
from rest_framework.test import APIClient

from apps.identity.models import Person
from apps.organisations.models import Organisation
from apps.students import services
from apps.students.models import AuditEvent, StudentRecord

from .test_student_crud import make_client

pytestmark = pytest.mark.django_db

STUDENTS = "/api/v1/students/"
REQUIRED_FIELDS = {"legal_first_name": "Fictional", "legal_last_name": "Student", "date_of_birth": "2006-02-14"}


def test_number_sequences_start_independently_for_the_four_schools():
    for code in ("BRS", "SRA", "NHC", "STUD"):
        school = Organisation.objects.create(code=code, name=f"Synthetic {code}", organisation_type="institution")
        client, _ = make_client(school)
        for expected in (f"{code}-0001", f"{code}-0002"):
            response = client.post(STUDENTS, REQUIRED_FIELDS, format="json")
            assert response.status_code == 201
            assert response.json()["student_number"] == expected
            assert StudentRecord.objects.get(pk=response.json()["id"]).organisation_id == school.pk


@pytest.mark.parametrize("field", ["legal_first_name", "legal_last_name", "date_of_birth"])
def test_create_requires_each_core_field(school_data, field):
    school, *_ = school_data
    client, _ = make_client(school)
    response = client.post(
        STUDENTS, {key: value for key, value in REQUIRED_FIELDS.items() if key != field}, format="json"
    )
    assert response.status_code == 400
    assert set(response.json()) == {field}


@pytest.mark.parametrize("number", ["BRS-9999", None])
def test_client_cannot_supply_a_number_on_create_or_change_existing_number(school_data, number):
    school, _, _, own, _ = school_data
    client, _ = make_client(school)
    created = client.post(STUDENTS, {**REQUIRED_FIELDS, "student_number": number}, format="json")
    edited = client.patch(f"{STUDENTS}{own.pk}/", {"version": 1, "student_number": number}, format="json")
    for response in (created, edited):
        assert response.status_code == 400
        assert set(response.json()) == {"student_number"}
    assert StudentRecord.objects.count() == 2
    assert not AuditEvent.objects.exists()
    assert StudentRecord.objects.get(pk=own.pk).student_number == own.student_number


def test_backfill_reserves_existing_numbers_and_preserves_legacy_ids(school_data):
    school, other, _, own, foreign = school_data
    StudentRecord.objects.filter(pk=own.pk).update(student_number="BRS-0065", archived_at=timezone.now())
    StudentRecord.objects.filter(pk=foreign.pk).update(student_number="SRA-0087")
    migration = import_module("apps.organisations.migrations.0002_student_number_high_water")
    migration.seed_student_number_high_water(apps, SimpleNamespace(connection=connection))

    for institution, existing, legacy, expected in (
        (school, own, "BRS-0065", "BRS-0066"),
        (other, foreign, "SRA-0087", "SRA-0088"),
    ):
        client, _ = make_client(institution)
        response = client.post(STUDENTS, REQUIRED_FIELDS, format="json")
        assert response.status_code == 201
        assert response.json()["student_number"] == expected
        assert StudentRecord.objects.get(pk=existing.pk).student_number == legacy


def test_student_number_is_not_reissued_after_archive_and_purge(school_data):
    school, *_ = school_data
    client, _ = make_client(school)
    response = client.post(STUDENTS, REQUIRED_FIELDS, format="json")
    assert response.status_code == 201
    student = response.json()
    assert student["student_number"] == "BRS-0001"
    assert client.post(f"{STUDENTS}{student['id']}/archive/", {"version": 1}, format="json").status_code == 200
    # Simulate a previously purged record without deleting protected audit history.
    with transaction.atomic():
        number = services._allocate_student_number(school)
        purged = StudentRecord.objects.create(
            person=Person.objects.create(), organisation=school, student_number=number, **REQUIRED_FIELDS
        )
        purged.delete()

    response = client.post(STUDENTS, REQUIRED_FIELDS, format="json")
    assert response.status_code == 201
    assert response.json()["student_number"] == "BRS-0003"


@pytest.mark.django_db(transaction=True)
def test_postgresql_concurrent_creates_allocate_distinct_numbers(school_data, monkeypatch):
    if connection.vendor != "postgresql":
        pytest.skip("Requires PostgreSQL row locks")
    school, _, _, _, _ = school_data
    _, actor = make_client(school)
    first_pid = Queue()
    second_pid = Queue()
    first_holding_lock = Event()
    release_first = Event()
    lock_writer = services._lock_writer
    audit = services._audit

    def report_waiter(actor, organisation_id):
        if first_holding_lock.is_set():
            second_pid.put(connection.connection.info.backend_pid)
        return lock_writer(actor, organisation_id)

    def hold_first_after_audit(*args, **kwargs):
        audit(*args, **kwargs)
        if not first_holding_lock.is_set():
            first_pid.put(connection.connection.info.backend_pid)
            first_holding_lock.set()
            assert release_first.wait(20)

    def create():
        client = APIClient()
        client.force_authenticate(actor)
        client.credentials(HTTP_X_ORGANISATION_CODE=school.code)
        try:
            return client.post(STUDENTS, REQUIRED_FIELDS, format="json")
        finally:
            connections.close_all()

    monkeypatch.setattr(services, "_lock_writer", report_waiter)
    monkeypatch.setattr(services, "_audit", hold_first_after_audit)
    with ThreadPoolExecutor(max_workers=2) as workers:
        first = workers.submit(create)
        try:
            assert first_holding_lock.wait(10)
            second = workers.submit(create)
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
                    pytest.fail("The second create did not wait for the first create's transaction")
        finally:
            release_first.set()
        responses = [request.result(timeout=10) for request in (first, second)]

    assert [response.status_code for response in responses] == [201, 201]
    assert [response.json()["student_number"] for response in responses] == ["BRS-0001", "BRS-0002"]
    assert AuditEvent.objects.filter(organisation=school, event_type="student.created").count() == 2
