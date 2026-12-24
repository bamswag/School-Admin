import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Membership
from apps.students.models import StudentRecord

STUDENTS = "/api/v1/students/"


@pytest.mark.parametrize("query", ["Morgan Sample", "Sample Morgan", "Mor Sam", "sAm  mOr", "Lee Mor Sam", "Mor Mor"])
@pytest.mark.parametrize("role", ["institution_admin", "admin_staff", "read_only"])
def test_name_words_search_within_authorised_school(brs_client, school_data, query, role):
    brs, _, user, own, foreign = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role=role)
    StudentRecord.objects.filter(pk=own.pk).update(
        legal_first_name="Morgan", legal_middle_names="Lee", legal_last_name="Sample", status="active"
    )
    StudentRecord.objects.filter(pk=foreign.pk).update(
        legal_first_name="Morgan", legal_middle_names="Lee", legal_last_name="Sample"
    )
    result = brs_client.get(STUDENTS, {"q": query, "status": "active", "page": 1}).json()
    assert result["count"] == 1
    assert [row["id"] for row in result["results"]] == [str(own.pk)]
    assert brs_client.get(STUDENTS, {"q": query, "status": "completed"}).json()["count"] == 0


def test_search_preserves_existing_fields_and_archive_deletion_rules(brs_client, school_data):
    _, _, user, own, _ = school_data
    StudentRecord.objects.filter(pk=own.pk).update(
        legal_first_name="Morgan", legal_last_name="Sample", email="test person@example.invalid", phone="123 456"
    )
    for query in ("DEMO-BRS-001", "test person@example.invalid", "123 456", "Morgan"):
        assert brs_client.get(STUDENTS, {"q": query}).json()["count"] == 1
    StudentRecord.objects.filter(pk=own.pk).update(archived_at=timezone.now())
    assert brs_client.get(STUDENTS, {"q": "Sam Mor"}).json()["count"] == 0
    assert brs_client.get(STUDENTS, {"q": "Sam Mor", "include_archived": "true"}).json()["count"] == 1
    StudentRecord.objects.filter(pk=own.pk).update(deleted_at=timezone.now(), deleted_by=user)
    assert brs_client.get(STUDENTS, {"q": "Sam Mor", "include_archived": "true"}).json()["count"] == 0


def test_search_denies_foreign_and_revoked_school(school_data):
    brs, sra, user, _, _ = school_data
    client = APIClient()
    client.force_authenticate(user)
    assert client.get(STUDENTS, {"q": "Sam Mor"}, HTTP_X_ORGANISATION_CODE=sra.code).status_code == 403
    Membership.objects.filter(user=user, organisation=brs).update(active=False)
    assert client.get(STUDENTS, {"q": "Sam Mor"}, HTTP_X_ORGANISATION_CODE=brs.code).status_code == 403


def test_name_search_paginates_scoped_matches_and_never_combines_different_records(brs_client, school_data):
    brs, _, _, own, _ = school_data
    StudentRecord.objects.bulk_create([
        StudentRecord(organisation=brs, person_id=own.person_id, student_number=f"SEARCH-{n:03}",
                      legal_first_name="Morgan", legal_last_name="Sample", date_of_birth=own.date_of_birth)
        for n in range(26)
    ])
    first = brs_client.get(STUDENTS, {"q": "Sam Mor", "page": 1, "page_size": 25}).json()
    second = brs_client.get(STUDENTS, {"q": "Sam Mor", "page": 2, "page_size": 25}).json()
    assert first["count"] == second["count"] == 26
    assert len(first["results"]) == 25 and len(second["results"]) == 1
    assert set(row["id"] for row in first["results"]).isdisjoint(row["id"] for row in second["results"])
    assert brs_client.get(STUDENTS, {"q": "Avery Sample"}).json()["count"] == 0


@pytest.mark.parametrize("query", ["a " * 1000, "a" * 513, " ".join(["a"] * 33)])
def test_oversized_search_returns_safe_field_error(brs_client, query):
    brs_client.raise_request_exception = False
    response = brs_client.get(STUDENTS, {"q": query})
    assert response.status_code == 400
    assert response.json() == {"q": "Search is too long."}


@pytest.mark.parametrize("query", ["a" * 512, " ".join(["a"] * 32)])
def test_search_within_limit_is_accepted(brs_client, query):
    assert brs_client.get(STUDENTS, {"q": query}).status_code == 200
