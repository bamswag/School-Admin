import json

import pytest

from apps.students.models import StudentRecord

from .test_student_crud import make_client, student_payload

pytestmark = pytest.mark.django_db


def test_school_responses_do_not_expose_shared_person_identifier(school_data):
    school, other_school, _, student, other = school_data
    other.person = student.person
    other.save(update_fields=["person"])
    client, _ = make_client(school)
    other_client, _ = make_client(other_school)
    path = f"/api/v1/students/{student.pk}/"
    person_id = str(student.person_id)

    responses = [client.get(path), other_client.get(f"/api/v1/students/{other.pk}/")]
    responses.append(client.patch(path, {"version": 1, "legal_first_name": "Edited"}, format="json"))
    responses.append(client.post(path + "archive/", {"version": 2}, format="json"))
    responses.append(client.post(path + "restore-archive/", {"version": 3, "status": "active"}, format="json"))
    responses.append(client.post(path + "delete/", {"version": 4}, format="json"))
    responses.append(client.get("/api/v1/students/deleted/"))
    responses.append(client.post(path + "restore-deleted/", {"version": 5}, format="json"))
    responses.append(client.get("/api/v1/students/"))
    responses.append(client.get(path + "emergency-contacts/"))
    responses.append(client.get(path + "history/"))
    responses.append(client.get(path + "history/?include_values=true"))
    created = client.post("/api/v1/students/", student_payload(), format="json")
    responses.append(created)

    assert all(response.status_code in (200, 201) for response in responses)
    created_record = StudentRecord.objects.get(pk=created.json()["id"])
    for response in responses:
        encoded = json.dumps(response.json())
        assert "person_id" not in encoded
        assert person_id not in encoded
        assert str(created_record.person_id) not in encoded
    student.refresh_from_db()
    assert str(student.person_id) == person_id
    assert any(row["id"] == str(student.pk) for row in responses[-5].json()["results"])
