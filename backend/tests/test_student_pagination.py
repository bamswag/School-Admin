from urllib.parse import parse_qs, urlsplit

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Membership
from apps.students.models import StudentRecord

STUDENTS = "/api/v1/students/"
ROW_FIELDS = {"id", "student_number", "legal_first_name", "legal_middle_names", "legal_last_name", "status"}


def test_default_and_selected_page_sizes_preserve_stable_order(brs_client, school_data):
    brs, _, _, own, _ = school_data
    records = StudentRecord.objects.bulk_create(
        StudentRecord(
            organisation=brs,
            person_id=own.person_id,
            student_number=f"DEMO-PAGE-{number:03}",
            legal_first_name=own.legal_first_name,
            legal_last_name=own.legal_last_name,
            date_of_birth=own.date_of_birth,
        )
        for number in range(51)
    )
    expected = sorted(str(record.pk) for record in [own, *records])
    ids = []
    for page_number, size in [(1, 25), (2, 25), (3, 2)]:
        response = brs_client.get(STUDENTS, {"page": page_number, "q": own.legal_first_name})
        assert response.status_code == 200
        page = response.json()
        assert set(page) == {"count", "next", "previous", "results"}
        assert page["count"] == len(expected)
        assert len(page["results"]) == size
        assert all(set(row) == ROW_FIELDS for row in page["results"])
        assert (page["next"] is None) == (page_number == 3)
        assert (page["previous"] is None) == (page_number == 1)
        if page_number == 2:
            assert parse_qs(urlsplit(page["previous"]).query) == {"page": ["1"], "q": [own.legal_first_name]}
        ids.extend(row["id"] for row in page["results"])
    assert ids == expected

    default = brs_client.get(STUDENTS).json()
    assert default["count"] == len(expected)
    assert [row["id"] for row in default["results"]] == expected[:25]
    selected = brs_client.get(STUDENTS, {"page_size": 50}).json()
    assert selected["count"] == len(expected)
    assert [row["id"] for row in selected["results"]] == expected[:50]


@pytest.mark.parametrize("value", ["1", "24", "26", "49", "51", "500"])
def test_unsupported_page_sizes_return_field_error(brs_client, value):
    response = brs_client.get(STUDENTS, {"page_size": value})
    assert response.status_code == 400
    assert set(response.json()) == {"page_size"}


@pytest.mark.parametrize("parameter", ["page", "page_size"])
@pytest.mark.parametrize("value", ["", "0", "-1", "1.5", "last"])
def test_invalid_pagination_parameter_returns_field_error(brs_client, parameter, value):
    response = brs_client.get(STUDENTS, {parameter: value})
    assert response.status_code == 400
    assert set(response.json()) == {parameter}


def test_empty_first_page_and_out_of_range_page(brs_client):
    query = {"q": "synthetic-no-match"}
    response = brs_client.get(STUDENTS, {**query, "page": 1})
    assert response.status_code == 200
    assert response.json() == {"count": 0, "next": None, "previous": None, "results": []}
    assert brs_client.get(STUDENTS, {**query, "page": 2}).status_code == 404


def test_pagination_applies_school_search_status_and_archive_filters(brs_client, school_data):
    brs, _, _, own, foreign = school_data
    rows = brs_client.get(STUDENTS).json()["results"]
    assert [row["id"] for row in rows] == [str(own.pk)]
    assert set(rows[0]) == ROW_FIELDS
    assert "emergency_contacts" in brs_client.get(f"{STUDENTS}{own.pk}/").json()

    StudentRecord.objects.filter(pk__in=(own.pk, foreign.pk)).update(email="shared-marker@example.invalid")
    archived = StudentRecord.objects.create(
        organisation=brs,
        person_id=own.person_id,
        student_number="DEMO-ARCHIVED",
        legal_first_name="Synthetic",
        legal_last_name="Archived",
        date_of_birth=own.date_of_birth,
        status=StudentRecord.Status.COMPLETED,
        archived_at=timezone.now(),
        email="shared-marker@example.invalid",
    )
    search = {"q": "SHARED-MARKER", "page": 1, "page_size": 25}
    page = brs_client.get(STUDENTS, search).json()
    assert page["count"] == 1
    assert page["next"] is None
    assert [row["id"] for row in page["results"]] == [str(own.pk)]

    filtered = brs_client.get(STUDENTS, {**search, "status": "completed", "include_archived": "true"}).json()
    assert filtered["count"] == 1
    assert [row["id"] for row in filtered["results"]] == [str(archived.pk)]
    missing = brs_client.get(f"{STUDENTS}{foreign.pk}/")
    assert missing.status_code == 404
    assert missing.json() == {"detail": "Not found."}


def test_paginated_totals_cannot_be_read_with_wrong_or_revoked_membership(school_data):
    brs, sra, user, own, foreign = school_data
    client = APIClient()
    client.force_authenticate(user)
    query = {"page": 1}
    assert client.get(STUDENTS, query, HTTP_X_ORGANISATION_CODE=sra.code).status_code == 403
    Membership.objects.create(user=user, organisation=sra, role=Membership.Role.READ_ONLY)

    for school, record in ((brs, own), (sra, foreign)):
        response = client.get(STUDENTS, query, HTTP_X_ORGANISATION_CODE=school.code)
        assert response.status_code == 200
        assert response.json()["count"] == 1
        assert [row["id"] for row in response.json()["results"]] == [str(record.pk)]

    user.memberships.filter(organisation=sra).update(active=False)
    denied = client.get(STUDENTS, query, HTTP_X_ORGANISATION_CODE=sra.code)
    assert denied.status_code == 403
    assert set(denied.json()) == {"detail"}


@pytest.mark.parametrize("role", ["institution_admin", "admin_staff", "read_only"])
def test_dashboard_candidate_counts_exclude_foreign_archived_and_deleted_records(brs_client, school_data, role):
    brs, sra, user, own, foreign = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role=role)
    for number, status, archived_at, deleted_at in [
        ("COMPLETED", "completed", None, None),
        ("WITHDRAWN", "withdrawn", None, None),
        ("ARCHIVED", "active", timezone.now(), None),
        ("DELETED", "active", None, timezone.now()),
    ]:
        StudentRecord.objects.create(
            organisation=brs, person_id=own.person_id, student_number=f"DEMO-{number}",
            legal_first_name="Synthetic", legal_last_name=number, date_of_birth=own.date_of_birth,
            status=status, archived_at=archived_at, deleted_at=deleted_at, deleted_by=user if deleted_at else None,
        )
    assert foreign.organisation_id == sra.id
    assert brs_client.get(STUDENTS, {"page": 1, "page_size": 25}).json()["count"] == 3
    assert brs_client.get(STUDENTS, {"page": 1, "page_size": 25, "status": "active"}).json()["count"] == 1
    foreign_client = APIClient()
    foreign_client.force_authenticate(user)
    assert foreign_client.get(STUDENTS, HTTP_X_ORGANISATION_CODE=sra.code).status_code == 403
