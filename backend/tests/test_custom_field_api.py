import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import Membership, User
from apps.identity.models import Person
from apps.organisations.models import Organisation
from apps.students.audit import AuditUnavailable, protected_settings_values, protected_values
from apps.students.models import (
    AuditEvent,
    CustomStudentAnswer,
    CustomStudentField,
    StudentFieldConfiguration,
    StudentFieldConfigurationSnapshot,
    StudentFieldSettingsAudit,
    StudentRecord,
)


@pytest.mark.parametrize("role", ["institution_admin", "admin_staff"])
def test_delete_custom_field_removes_answers_and_preserves_audit(brs_client, school_data, role):
    brs, sra, user, student, foreign_student = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role=role)
    field = CustomStudentField.objects.create(organisation=brs, name="To delete", field_type="short_text")
    other = CustomStudentField.objects.create(organisation=brs, name="Keep", field_type="short_text")
    foreign = CustomStudentField.objects.create(organisation=sra, name="Foreign", field_type="short_text")
    CustomStudentAnswer.objects.create(student=student, field=field, value="Synthetic answer")
    kept = CustomStudentAnswer.objects.create(student=student, field=other, value="Keep answer")
    foreign_answer = CustomStudentAnswer.objects.create(student=foreign_student, field=foreign, value="Foreign")
    response = brs_client.delete(f"/api/v1/students/custom-fields/{field.id}/", {"version": 1}, format="json")
    assert response.status_code == 200
    assert not CustomStudentField.objects.filter(pk=field.id).exists()
    assert not CustomStudentAnswer.objects.filter(field_id=field.id).exists()
    assert CustomStudentAnswer.objects.filter(pk=kept.pk, value="Keep answer").exists()
    assert CustomStudentAnswer.objects.filter(pk=foreign_answer.pk, value="Foreign").exists()
    student.refresh_from_db()
    assert student.version == 2
    event = AuditEvent.objects.get(student_record=student, event_type="student.updated")
    assert protected_values(event)["changes"][f"custom:{field.id}"] == {"before": "Synthetic answer", "after": None}
    history = brs_client.get(f"/api/v1/students/{student.id}/history/?include_values=true")
    assert history.status_code == 200
    assert history.json()["results"][0]["changes"][f"custom:{field.id}"] == {
        "before": "Synthetic answer", "after": None,
    }
    assert StudentFieldConfigurationSnapshot.objects.filter(organisation=brs).count() == 2
    settings_event = StudentFieldSettingsAudit.objects.get(organisation=brs)
    assert protected_settings_values(settings_event)["after"] == {"field": None}
    assert brs_client.patch(f"/api/v1/students/{student.id}/", {"version": 1, "email": "a@example.invalid"},
                            format="json").status_code == 409


def test_delete_custom_field_denies_reader_foreign_and_stale(brs_client, school_data):
    brs, sra, user, student, _ = school_data
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    foreign = CustomStudentField.objects.create(organisation=sra, name="Foreign", field_type="short_text")
    answer = CustomStudentAnswer.objects.create(student=student, field=field, value="Keep")
    url = f"/api/v1/students/custom-fields/{field.id}/"
    assert brs_client.delete(url, {"version": 1}, format="json").status_code == 403
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    assert brs_client.delete(url, {"version": 2}, format="json").status_code == 409
    foreign_url = f"/api/v1/students/custom-fields/{foreign.id}/"
    assert brs_client.delete(foreign_url, {"version": 1}, format="json").status_code == 404
    assert brs_client.delete(url, {}, format="json").status_code == 400
    Membership.objects.filter(user=user, organisation=brs).update(active=False)
    assert brs_client.delete(url, {"version": 1}, format="json").status_code == 403
    assert CustomStudentAnswer.objects.filter(pk=answer.pk, value="Keep").exists()


def test_delete_custom_field_requires_authentication_and_csrf(school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    url = f"/api/v1/students/custom-fields/{field.id}/"
    client = APIClient(enforce_csrf_checks=True)
    assert client.delete(url, {"version": 1}, format="json", HTTP_X_ORGANISATION_CODE=brs.code).status_code == 403
    assert client.login(email=user.email, password="test-password")
    assert client.delete(url, {"version": 1}, format="json", HTTP_X_ORGANISATION_CODE=brs.code).status_code == 403
    assert CustomStudentField.objects.filter(pk=field.id).exists()


@pytest.mark.parametrize("role", ["bha", "platform"])
def test_delete_custom_field_denies_oversight_and_platform_only_users(school_data, role):
    brs, _, _, _, _ = school_data
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    user = User.objects.create_user(email=f"{role}@example.invalid", password="synthetic",
                                    is_platform_admin=role == "platform")
    if role == "bha":
        bha = Organisation.objects.create(code="BHA", name="Synthetic oversight", organisation_type="oversight")
        Membership.objects.create(user=user, organisation=bha, role=Membership.Role.BHA_USER)
    client = APIClient()
    client.force_authenticate(user)
    url = f"/api/v1/students/custom-fields/{field.id}/"
    assert client.delete(url, {"version": 1}, format="json", HTTP_X_ORGANISATION_CODE=brs.code).status_code == 403
    assert CustomStudentField.objects.filter(pk=field.id).exists()


@pytest.mark.parametrize("state", ["archived", "deleted"])
def test_delete_custom_field_clears_answers_on_archived_and_deleted_records(brs_client, school_data, state):
    brs, _, user, student, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    CustomStudentAnswer.objects.create(student=student, field=field, value="Synthetic")
    if state == "archived":
        StudentRecord.objects.filter(pk=student.pk).update(archived_at=timezone.now(), archived_by=user)
    else:
        StudentRecord.objects.filter(pk=student.pk).update(deleted_at=timezone.now(), deleted_by=user)
    url = f"/api/v1/students/custom-fields/{field.id}/"
    assert brs_client.delete(url, {"version": 1}, format="json").status_code == 200
    assert not CustomStudentAnswer.objects.filter(student=student, field_id=field.pk).exists()
    student.refresh_from_db()
    assert student.version == 2
    event = AuditEvent.objects.get(student_record=student)
    assert protected_values(event)["changes"][f"custom:{field.id}"]["before"] == "Synthetic"


def test_delete_custom_field_rolls_back_when_audit_fails(brs_client, school_data, monkeypatch):
    brs, _, user, student, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    answer = CustomStudentAnswer.objects.create(student=student, field=field, value="Keep")

    def fail(*args, **kwargs):
        raise AuditUnavailable

    monkeypatch.setattr("apps.students.field_settings.encrypt_event", fail)
    url = f"/api/v1/students/custom-fields/{field.id}/"
    assert brs_client.delete(url, {"version": 1}, format="json").status_code == 503
    assert CustomStudentField.objects.filter(pk=field.id).exists()
    assert CustomStudentAnswer.objects.filter(pk=answer.pk, value="Keep").exists()
    student.refresh_from_db()
    assert student.version == 1
    assert not StudentFieldConfigurationSnapshot.objects.filter(organisation=brs).exists()


def test_delete_custom_field_rolls_back_after_multiple_student_updates(brs_client, school_data, monkeypatch):
    brs, _, user, student, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    other = StudentRecord.objects.create(person=Person.objects.create(), organisation=brs,
                                         student_number="DEMO-BRS-002", legal_first_name="Synthetic",
                                         legal_last_name="Other", date_of_birth="2005-01-02")
    field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    for record in (student, other):
        CustomStudentAnswer.objects.create(student=record, field=field, value="Keep")

    def fail(*args, **kwargs):
        raise AuditUnavailable

    monkeypatch.setattr("apps.students.field_settings.encrypt_settings_event", fail)
    url = f"/api/v1/students/custom-fields/{field.id}/"
    assert brs_client.delete(url, {"version": 1}, format="json").status_code == 503
    assert CustomStudentField.objects.filter(pk=field.id).exists()
    assert CustomStudentAnswer.objects.filter(field=field, value="Keep").count() == 2
    assert StudentRecord.objects.filter(pk__in=[student.pk, other.pk], version=1).count() == 2
    assert not AuditEvent.objects.filter(student_record__in=[student, other]).exists()
    assert not StudentFieldConfigurationSnapshot.objects.filter(organisation=brs).exists()


def test_database_rejects_cross_school_answer_and_parent_reassignment(school_data):
    brs, sra, _, student, _ = school_data
    own_field = CustomStudentField.objects.create(organisation=brs, name="Own", field_type="short_text")
    foreign_field = CustomStudentField.objects.create(organisation=sra, name="Foreign", field_type="short_text")
    with pytest.raises(IntegrityError), transaction.atomic():
        CustomStudentAnswer.objects.bulk_create([
            CustomStudentAnswer(student=student, field=foreign_field, organisation=brs, value="Synthetic")
        ])
    answer = CustomStudentAnswer.objects.create(student=student, field=own_field, value="Synthetic")
    with pytest.raises(IntegrityError), transaction.atomic():
        CustomStudentAnswer.objects.filter(pk=answer.pk).update(field=foreign_field)
    with pytest.raises(IntegrityError), transaction.atomic():
        CustomStudentField.objects.filter(pk=own_field.pk).update(organisation=sra)
    with pytest.raises(IntegrityError), transaction.atomic():
        StudentRecord.objects.filter(pk=student.pk).update(organisation=sra)


def test_field_configuration_read_is_scoped_and_reader_sees_only_active(brs_client, school_data):
    brs, sra, user, _, _ = school_data
    StudentFieldConfiguration.objects.create(organisation=brs, required_standard_fields=["email"])
    active = CustomStudentField.objects.create(organisation=brs, name="Rider level", field_type="short_text")
    CustomStudentField.objects.create(organisation=brs, name="Former field", field_type="date", active=False)
    CustomStudentField.objects.create(organisation=sra, name="Foreign field", field_type="number")
    response = brs_client.get("/api/v1/students/field-configuration/")
    assert response.status_code == 200
    assert response.json()["required_standard_fields"] == ["email"]
    assert [field["id"] for field in response.json()["fields"]] == [str(active.id)]
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    response = brs_client.get("/api/v1/students/field-configuration/")
    assert {field["name"] for field in response.json()["fields"]} == {"Rider level", "Former field"}


def test_field_configuration_rejects_revoked_membership(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(active=False)
    assert brs_client.get("/api/v1/students/field-configuration/").status_code == 403


def test_field_settings_are_writer_only_and_require_current_version(brs_client, school_data):
    brs, _, user, _, _ = school_data
    url = "/api/v1/students/field-configuration/"
    data = {"version": 1, "required_standard_fields": ["email"]}
    assert brs_client.patch(url, data, format="json").status_code == 403
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    response = brs_client.patch(url, data, format="json")
    assert response.status_code == 200
    assert response.json()["version"] == 2
    assert response.json()["required_standard_fields"] == ["email"]
    assert brs_client.patch(url, data, format="json").status_code == 409
    assert StudentFieldSettingsAudit.objects.filter(organisation=brs).count() == 1
    event = StudentFieldSettingsAudit.objects.get(organisation=brs)
    assert protected_settings_values(event) == {
        "before": {"required_standard_fields": []}, "after": {"required_standard_fields": ["email"]},
    }
    event.configuration_version += 1
    with pytest.raises(AuditUnavailable):
        protected_settings_values(event)
    assert brs_client.patch(url, {**data, "version": 2}, format="json").status_code == 200
    assert StudentFieldSettingsAudit.objects.filter(organisation=brs).count() == 1


def test_settings_audit_failure_rolls_back(brs_client, school_data, monkeypatch):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="institution_admin")
    from apps.students.audit import AuditUnavailable

    def fail(*args, **kwargs):
        raise AuditUnavailable

    monkeypatch.setattr("apps.students.field_settings.encrypt_settings_event", fail)
    response = brs_client.patch("/api/v1/students/field-configuration/",
                                {"version": 1, "required_standard_fields": ["phone"]}, format="json")
    assert response.status_code == 503
    assert not StudentFieldConfiguration.objects.filter(organisation=brs).exists()
    assert not StudentFieldSettingsAudit.objects.filter(organisation=brs).exists()
    assert not StudentFieldConfigurationSnapshot.objects.filter(organisation=brs).exists()


def test_settings_snapshots_retain_baseline_and_each_version(brs_client, school_data):
    brs, _, user, old_student, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    legacy = CustomStudentField.objects.create(organisation=brs, name="Existing", field_type="dropdown",
                                               options=["A", "B"])
    url = "/api/v1/students/field-configuration/"
    assert old_student.field_configuration_version is None
    assert brs_client.patch(url, {"version": 1, "required_standard_fields": []}, format="json").status_code == 200
    assert not StudentFieldConfigurationSnapshot.objects.exists()
    body = {"legal_first_name": "Synthetic", "legal_last_name": "Student", "date_of_birth": "2005-01-02"}
    first = brs_client.post("/api/v1/students/", body, format="json")
    assert first.status_code == 201
    response = brs_client.patch(url, {"version": 1, "required_standard_fields": ["email"]}, format="json")
    assert response.status_code == 200
    second = brs_client.post("/api/v1/students/", {**body, "email": "student@example.invalid"}, format="json")
    assert second.status_code == 201
    field_url = f"/api/v1/students/custom-fields/{legacy.id}/"
    assert brs_client.patch(field_url, {"version": 2, "active": False, "options": ["B"]},
                            format="json").status_code == 200
    snapshots = {row.configuration_version: protected_settings_values(row)["after"]
                 for row in StudentFieldConfigurationSnapshot.objects.filter(organisation=brs)}
    assert sorted(snapshots) == [1, 2, 3]
    assert snapshots[1]["required_standard_fields"] == []
    assert snapshots[1]["fields"][0]["options"] == ["A", "B"]
    assert snapshots[2]["required_standard_fields"] == ["email"]
    assert snapshots[3]["fields"][0]["active"] is False
    assert snapshots[3]["fields"][0]["options"] == ["B"]
    student = brs_client.post("/api/v1/students/", {**body, "email": "student@example.invalid"}, format="json")
    assert student.status_code == 201
    assert StudentRecord.objects.get(pk=first.json()["id"]).field_configuration_version == 1
    assert StudentRecord.objects.get(pk=second.json()["id"]).field_configuration_version == 2
    assert StudentRecord.objects.get(pk=student.json()["id"]).field_configuration_version == 3
    old_student.refresh_from_db()
    assert old_student.field_configuration_version is None


def test_missing_snapshot_key_fails_closed_without_changing_settings(brs_client, school_data, settings):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    url = "/api/v1/students/field-configuration/"
    response = brs_client.patch(url, {"version": 1, "required_standard_fields": ["email"]}, format="json")
    assert response.status_code == 200
    settings.STUDENT_AUDIT_KEYRING = "{}"
    response = brs_client.patch(url, {"version": 2, "required_standard_fields": ["phone"]}, format="json")
    assert response.status_code == 503
    config = StudentFieldConfiguration.objects.get(organisation=brs)
    assert config.version == 2 and config.required_standard_fields == ["email"]


def test_corrupt_snapshot_payload_cannot_be_read(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    response = brs_client.patch("/api/v1/students/field-configuration/",
                                {"version": 1, "required_standard_fields": ["email"]}, format="json")
    assert response.status_code == 200
    snapshot = StudentFieldConfigurationSnapshot.objects.get(organisation=brs, configuration_version=2)
    snapshot.ciphertext = b"corrupt"
    with pytest.raises(AuditUnavailable):
        protected_settings_values(snapshot)


def test_partial_candidate_history_without_snapshot_fails_closed(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    StudentFieldConfiguration.objects.create(organisation=brs, version=2, required_standard_fields=[])
    StudentFieldSettingsAudit.objects.create(organisation=brs, actor=user, configuration_version=2,
                                             key_id="synthetic", ciphertext=b"synthetic")
    before_count = StudentRecord.objects.filter(organisation=brs).count()
    settings = brs_client.patch("/api/v1/students/field-configuration/",
                                {"version": 2, "required_standard_fields": ["email"]}, format="json")
    student = brs_client.post("/api/v1/students/", {"legal_first_name": "Synthetic", "legal_last_name": "Student",
        "date_of_birth": "2005-01-02"}, format="json")
    assert settings.status_code == 503 and student.status_code == 503
    assert StudentFieldConfiguration.objects.get(organisation=brs).version == 2
    assert not StudentFieldConfigurationSnapshot.objects.filter(organisation=brs).exists()
    assert StudentRecord.objects.filter(organisation=brs).count() == before_count


def test_new_standard_requirement_applies_to_new_records_only(brs_client, school_data):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    settings = {"version": 1, "required_standard_fields": ["email"]}
    assert brs_client.patch("/api/v1/students/field-configuration/", settings, format="json").status_code == 200
    body = {"legal_first_name": "Fictional", "legal_last_name": "Student", "date_of_birth": "2004-01-02"}
    missing = brs_client.post("/api/v1/students/", body, format="json")
    assert missing.status_code == 400
    assert "email" in missing.json()
    saved = brs_client.post("/api/v1/students/", {**body, "email": "fictional@example.invalid"}, format="json")
    assert saved.status_code == 201
    updated = brs_client.patch(f"/api/v1/students/{own.id}/", {"version": 1, "phone": "123"}, format="json")
    assert updated.status_code == 200


def test_settings_reject_unknown_and_core_fields(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="institution_admin")
    url = "/api/v1/students/field-configuration/"
    assert brs_client.patch(url, {"version": 1, "required_standard_fields": ["legal_first_name"]},
                            format="json").status_code == 400
    assert brs_client.patch(url, {"version": 1, "required_standard_fields": [], "unexpected": True},
                            format="json").status_code == 400
    assert not StudentFieldSettingsAudit.objects.filter(organisation=brs).exists()


def test_writer_can_add_and_update_field_with_version_and_audit(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    url = "/api/v1/students/custom-fields/"
    response = brs_client.post(url, {"version": 1, "name": "  Riding  Level  ", "type": "short_text",
                                     "required": True}, format="json")
    assert response.status_code == 201
    created = response.json()
    assert created["name"] == "Riding Level"
    assert brs_client.post(url, {"version": 1, "name": "Other", "type": "date"}, format="json").status_code == 409
    update = brs_client.patch(f"{url}{created['id']}/", {"version": 2, "active": False}, format="json")
    assert update.status_code == 200
    assert update.json()["active"] is False
    assert StudentFieldSettingsAudit.objects.filter(organisation=brs).count() == 2


def test_custom_field_write_cannot_access_foreign_definition(brs_client, school_data):
    brs, sra, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    foreign = CustomStudentField.objects.create(organisation=sra, name="Foreign", field_type="short_text")
    response = brs_client.patch(f"/api/v1/students/custom-fields/{foreign.id}/",
                                {"version": 1, "active": False}, format="json")
    assert response.status_code == 404
    foreign.refresh_from_db()
    assert foreign.active is True
    assert not StudentFieldSettingsAudit.objects.filter(organisation=brs).exists()


def test_custom_field_write_rejects_invalid_identifier_without_server_error(brs_client, school_data):
    brs, _, user, _, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    response = brs_client.patch("/api/v1/students/custom-fields/not-a-uuid/",
                                {"version": 1, "active": False}, format="json")
    assert response.status_code == 404


def test_required_custom_values_and_versioned_student_update(brs_client, school_data):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(
        organisation=brs, name="Synthetic number", field_type="number", required=True
    )
    body = {"legal_first_name": "Fictional", "legal_last_name": "Student", "date_of_birth": "2004-01-02"}
    assert brs_client.post("/api/v1/students/", body, format="json").status_code == 400
    created = brs_client.post("/api/v1/students/", {**body, "custom_values": {str(field.id): "-1.2345"}}, format="json")
    assert created.status_code == 201
    assert created.json()["custom_values"][str(field.id)] == "-1.2345"
    update = brs_client.patch(f"/api/v1/students/{own.id}/", {"version": 1,
        "custom_values": {str(field.id): "12.5"}}, format="json")
    assert update.status_code == 200
    assert update.json()["version"] == 2
    assert brs_client.patch(f"/api/v1/students/{own.id}/", {"version": 1,
        "custom_values": {str(field.id): "0"}}, format="json").status_code == 409


@pytest.mark.parametrize(("kind", "value", "options"), [
    ("short_text", "short", []), ("long_text", "long synthetic text", []),
    ("number", "-99999999999999.9999", []), ("date", "2024-02-29", []),
    ("dropdown", "Option A", ["Option A", "Option B"]), ("yes_no", False, []),
])
def test_each_custom_type_round_trips_through_student_api(brs_client, school_data, kind, value, options):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Synthetic", field_type=kind, options=options)
    url = f"/api/v1/students/{own.id}/"
    saved = brs_client.patch(url, {"version": 1, "custom_values": {str(field.id): value}}, format="json")
    assert saved.status_code == 200
    assert brs_client.get(url).json()["custom_values"][str(field.id)] == value


def test_reactivation_preserves_previous_answer(brs_client, school_data):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Synthetic", field_type="short_text")
    student_url = f"/api/v1/students/{own.id}/"
    settings_url = f"/api/v1/students/custom-fields/{field.id}/"
    assert brs_client.patch(student_url, {"version": 1, "custom_values": {str(field.id): "Retained"}},
                            format="json").status_code == 200
    assert brs_client.patch(settings_url, {"version": 1, "active": False}, format="json").status_code == 200
    assert brs_client.patch(settings_url, {"version": 2, "active": True, "required": True},
                            format="json").status_code == 200
    value = brs_client.get(student_url).json()["custom_field_values"][0]
    assert value["name"] == "Synthetic" and value["type"] == "short_text"
    assert value["active"] is True and value["value"] == "Retained"


def test_custom_values_reject_foreign_inactive_and_invalid_without_partial_update(brs_client, school_data):
    brs, sra, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    foreign = CustomStudentField.objects.create(organisation=sra, name="Foreign", field_type="short_text")
    inactive = CustomStudentField.objects.create(organisation=brs, name="Inactive", field_type="number", active=False)
    number = CustomStudentField.objects.create(organisation=brs, name="Number", field_type="number")
    for key, value in ((foreign.id, "x"), (inactive.id, "1"), (number.id, "1.23456")):
        response = brs_client.patch(f"/api/v1/students/{own.id}/", {"version": 1, "phone": "123",
            "custom_values": {str(key): value}}, format="json")
        assert response.status_code == 400
        if key == number.id:
            assert "14 digits before and four digits after" in response.json()["custom_values"]
        own.refresh_from_db()
        assert own.version == 1 and own.phone == ""
        assert not own.custom_answers.exists()


def test_profile_preserves_inactive_custom_answers_without_allowing_edits(brs_client, school_data):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Former level", field_type="short_text")
    url = f"/api/v1/students/{own.id}/"
    saved = brs_client.patch(url, {"version": 1, "custom_values": {str(field.id): "Historic"}}, format="json")
    assert saved.status_code == 200
    field.active = False
    field.save()
    profile = brs_client.get(url).json()
    assert profile["custom_field_values"] == [{"id": str(field.id), "name": "Former level", "type": "short_text",
                                               "active": False, "value": "Historic"}]
    denied = brs_client.patch(url, {"version": 2, "custom_values": {str(field.id): "Changed"}}, format="json")
    assert denied.status_code == 400
    assert brs_client.get(url).json()["custom_field_values"][0]["value"] == "Historic"


def test_custom_answer_audit_is_encrypted_and_failure_rolls_back(brs_client, school_data, monkeypatch):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(organisation=brs, name="Level", field_type="short_text")
    url = f"/api/v1/students/{own.id}/"
    response = brs_client.patch(url, {"version": 1, "custom_values": {str(field.id): "Synthetic"}}, format="json")
    assert response.status_code == 200
    event = AuditEvent.objects.get(student_record=own)
    change = protected_values(event)["changes"][f"custom:{field.id}"]
    assert change == {"before": None, "after": "Synthetic"}
    assert b"Synthetic" not in bytes(event.payload_ciphertext)

    def fail(*args, **kwargs):
        raise AuditUnavailable

    monkeypatch.setattr("apps.students.services.encrypt_event", fail)
    response = brs_client.patch(url, {"version": 2, "custom_values": {str(field.id): "Changed"}}, format="json")
    assert response.status_code == 503
    own.refresh_from_db()
    assert own.version == 2 and own.custom_answers.get(field=field).value == "Synthetic"
    assert AuditEvent.objects.filter(student_record=own).count() == 1


def test_retired_dropdown_value_is_preserved_and_optional_value_can_be_cleared(brs_client, school_data):
    brs, _, user, own, _ = school_data
    Membership.objects.filter(user=user, organisation=brs).update(role="admin_staff")
    field = CustomStudentField.objects.create(
        organisation=brs, name="Level", field_type="dropdown", options=["Old", "New"]
    )
    url = f"/api/v1/students/{own.id}/"
    saved = brs_client.patch(url, {"version": 1, "custom_values": {str(field.id): "Old"}}, format="json")
    assert saved.status_code == 200
    field.options = ["New"]
    field.save()
    unchanged = brs_client.patch(url, {"version": 2, "custom_values": {str(field.id): "Old"}}, format="json")
    assert unchanged.status_code == 200 and unchanged.json()["version"] == 2
    cleared = brs_client.patch(url, {"version": 2, "custom_values": {str(field.id): ""}}, format="json")
    assert cleared.status_code == 200 and cleared.json()["version"] == 3
    assert cleared.json()["custom_values"][str(field.id)] == ""
